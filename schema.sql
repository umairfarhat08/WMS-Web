-- Nabmaya.co WMS: database schema and security. Run once on a new Supabase project.
-- BEFORE RUNNING: replace owner@example.com (near the bottom) with the Super Admin's Google email.
begin;

create schema app;
create type app_role as enum ('super_admin','admin','sale_manager','factory_manager','employee');

-- Who may sign in
create table allowed_users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email)),
  role app_role not null,
  active boolean not null default true
);

-- Role of the signed-in Google user, or null (null = no access to anything)
create function app.role() returns app_role language sql stable security definer set search_path = '' as $$
  select role from public.allowed_users
  where active and email = lower(auth.jwt() ->> 'email')
    and coalesce(auth.jwt() -> 'app_metadata' -> 'providers', '[]'::jsonb) ? 'google'
$$;
create function app.has_role(variadic r app_role[]) returns boolean language sql stable as $$
  select coalesce(app.role() = any(r), false)
$$;

create table products (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  sku text unique,
  opening_factory int not null default 0 check (opening_factory >= 0),
  opening_store int not null default 0 check (opening_store >= 0),
  active boolean not null default true
);
create table sales (
  id uuid primary key default gen_random_uuid(),
  entry_date date not null,
  product_id uuid not null references products,
  cartons int not null check (cartons > 0),
  customer text not null,
  invoice_no text not null,
  payment text not null check (payment in ('Paid','Loan')),
  currency text not null check (currency in ('USD','AFN','IRR','PKR','EUR')),
  price numeric(16,2) not null check (price > 0),
  notes text,
  created_by uuid, created_by_email text, created_at timestamptz, updated_by_email text, updated_at timestamptz
);
create table production (
  id uuid primary key default gen_random_uuid(),
  entry_date date not null,
  product_id uuid not null references products,
  cartons int not null check (cartons > 0),
  khamira_kg numeric(12,2) not null default 0 check (khamira_kg >= 0),
  plastic_kg numeric(12,2) not null default 0 check (plastic_kg >= 0),
  rcarton_pcs int not null default 0 check (rcarton_pcs >= 0),
  notes text,
  created_by uuid, created_by_email text, created_at timestamptz, updated_by_email text, updated_at timestamptz
);
create table materials (
  id uuid primary key default gen_random_uuid(),
  entry_date date not null,
  khamira_kg numeric(12,2) not null default 0 check (khamira_kg >= 0),
  plastic_kg numeric(12,2) not null default 0 check (plastic_kg >= 0),
  rcarton_pcs int not null default 0 check (rcarton_pcs >= 0),
  notes text,
  created_by uuid, created_by_email text, created_at timestamptz, updated_by_email text, updated_at timestamptz,
  check (khamira_kg + plastic_kg + rcarton_pcs > 0)
);
create table movements (
  id uuid primary key default gen_random_uuid(),
  entry_date date not null,
  status text not null check (status in ('Delivery','Return')),
  product_id uuid not null references products,
  cartons int not null check (cartons > 0),
  reference text, reason text, notes text,
  created_by uuid, created_by_email text, created_at timestamptz, updated_by_email text, updated_at timestamptz
);
create table change_requests (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('edit','delete')),
  table_name text not null check (table_name in ('sales','production','movements')),
  row_id uuid not null,
  reason text not null check (length(trim(reason)) > 0),
  status text not null default 'pending' check (status in ('pending','approved','rejected','used')),
  requested_by uuid not null default auth.uid(),
  requested_by_email text default (auth.jwt() ->> 'email'),
  requested_at timestamptz not null default now(),
  decided_by_email text, decided_at timestamptz, used_at timestamptz
);
create unique index one_open_request on change_requests (table_name, row_id, kind, requested_by)
  where status in ('pending','approved');
create table audit_log (
  id bigint generated always as identity primary key,
  table_name text not null, row_id uuid not null, action text not null,
  old_data jsonb, new_data jsonb,
  actor_email text, request_id uuid, at timestamptz not null default now()
);

create function app.approved(t text, r uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.change_requests where table_name = t and row_id = r
    and kind = 'edit' and status = 'approved' and requested_by = auth.uid())
$$;

-- May the signed-in user file this request?
create function app.may_request(k text, t text, r uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select case
    when t = 'sales' then app.has_role('sale_manager') and exists (select 1 from public.sales where id = r)
    when t = 'production' then k = 'edit' and app.has_role('factory_manager') and exists (select 1 from public.production where id = r)
    when t = 'movements' then exists (select 1 from public.movements where id = r and (
      (status = 'Return' and app.has_role('sale_manager')) or
      (status = 'Delivery' and k = 'edit' and app.has_role('factory_manager'))))
    else false end
$$;

-- The database, not the app, decides who added or edited a row
create function app.stamp() returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    new.created_by := auth.uid(); new.created_by_email := auth.jwt() ->> 'email'; new.created_at := now();
    new.updated_by_email := null; new.updated_at := null;
  else
    new.id := old.id; new.created_by := old.created_by; new.created_by_email := old.created_by_email; new.created_at := old.created_at;
    new.updated_by_email := auth.jwt() ->> 'email'; new.updated_at := now();
  end if;
  return new;
end $$;

-- History, one-time use of edit approvals, and closing requests on delete
create function app.track() returns trigger language plpgsql security definer set search_path = '' as $$
declare req uuid; rid uuid;
begin
  rid := case when tg_op = 'DELETE' then old.id else new.id end;
  if tg_op = 'UPDATE' and auth.uid() is not null and not app.has_role('super_admin') then
    update public.change_requests set status = 'used', used_at = now()
    where table_name = tg_table_name and row_id = rid and kind = 'edit'
      and status = 'approved' and requested_by = auth.uid()
    returning id into req;
    if req is null then raise exception 'This edit has not been approved'; end if;
  end if;
  if tg_op = 'DELETE' then
    update public.change_requests set
      status = case when kind = 'delete' then 'approved' else 'rejected' end,
      decided_by_email = auth.jwt() ->> 'email', decided_at = now()
    where table_name = tg_table_name and row_id = rid and status in ('pending','approved');
  end if;
  insert into public.audit_log (table_name, row_id, action, old_data, new_data, actor_email, request_id)
  values (tg_table_name, rid, tg_op,
    case when tg_op <> 'INSERT' then to_jsonb(old) end,
    case when tg_op <> 'DELETE' then to_jsonb(new) end,
    auth.jwt() ->> 'email', req);
  return null;
end $$;

create function app.stamp_decision() returns trigger language plpgsql as $$
begin
  if new.status in ('approved','rejected') and old.status = 'pending' then
    new.decided_by_email := coalesce(auth.jwt() ->> 'email', new.decided_by_email); new.decided_at := now();
  end if;
  return new;
end $$;
create trigger stamp_decision before update on change_requests for each row execute function app.stamp_decision();

-- New entries may use only active products. Existing rows can keep a hidden product.
create function app.keep_active_product() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' or new.product_id is distinct from old.product_id then
    if not exists (select 1 from public.products where id = new.product_id and active) then
      raise exception 'This product is not available';
    end if;
  end if;
  return new;
end $$;
create trigger keep_active_product before insert or update on public.sales
  for each row execute function app.keep_active_product();
create trigger keep_active_product before insert or update on public.production
  for each row execute function app.keep_active_product();
create trigger keep_active_product before insert or update on public.movements
  for each row execute function app.keep_active_product();

-- Stock totals (internal)
create function app.stock() returns table (product_id uuid, name text, sku text, factory bigint, store bigint)
language sql volatile security definer set search_path = '' as $$
  select p.id, p.name, p.sku,
    p.opening_factory + coalesce(pr.n,0) - coalesce(m.d,0) + coalesce(m.r,0),
    p.opening_store + coalesce(m.d,0) - coalesce(m.r,0) - coalesce(s.n,0)
  from public.products p
  left join (select product_id, sum(cartons) n from public.production group by 1) pr on pr.product_id = p.id
  left join (select product_id, sum(cartons) n from public.sales group by 1) s on s.product_id = p.id
  left join (select product_id,
      sum(cartons) filter (where status = 'Delivery') d,
      sum(cartons) filter (where status = 'Return') r
    from public.movements group by 1) m on m.product_id = p.id
$$;
create function app.raw() returns table (khamira_kg numeric, plastic_kg numeric, rcarton_pcs numeric)
language sql volatile security definer set search_path = '' as $$
  select
    (select coalesce(sum(khamira_kg),0) from public.materials) - (select coalesce(sum(khamira_kg),0) from public.production),
    (select coalesce(sum(plastic_kg),0) from public.materials) - (select coalesce(sum(plastic_kg),0) from public.production),
    (select coalesce(sum(rcarton_pcs),0) from public.materials) - (select coalesce(sum(rcarton_pcs),0) from public.production)
$$;

-- Nothing may go below zero, even when two people save at the same moment
create function app.no_negative() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext('nabmaya_stock'));
  if exists (select 1 from app.stock() s where s.factory < 0 or s.store < 0) then
    raise exception 'Not enough stock for this change';
  end if;
  if exists (select 1 from app.raw() r where r.khamira_kg < 0 or r.plastic_kg < 0 or r.rcarton_pcs < 0) then
    raise exception 'Not enough raw material for this change';
  end if;
  return null;
end $$;

do $$ declare t text; begin
  foreach t in array array['sales','production','materials','movements'] loop
    execute format('create trigger stamp before insert or update on public.%I for each row execute function app.stamp()', t);
    execute format('create trigger track after insert or update or delete on public.%I for each row execute function app.track()', t);
  end loop;
  foreach t in array array['sales','production','materials','movements','products'] loop
    execute format('create trigger no_negative after insert or update or delete on public.%I for each statement execute function app.no_negative()', t);
  end loop;
  -- Lock every table: nothing is allowed unless a rule below allows it
  foreach t in array array['allowed_users','products','sales','production','materials','movements','change_requests','audit_log'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;

-- What the app can read
create function public.stock_summary() returns table (product_id uuid, name text, sku text, factory bigint, store bigint, total bigint)
language sql volatile security definer set search_path = '' as $$
  select product_id, name, sku, factory, store, factory + store from app.stock()
  where app.has_role('super_admin','admin','sale_manager')
$$;
create function public.raw_balance() returns table (khamira_kg numeric, plastic_kg numeric, rcarton_pcs numeric)
language sql volatile security definer set search_path = '' as $$
  select * from app.raw() where app.has_role('super_admin','admin','factory_manager')
$$;
create function public.my_role() returns app_role language sql stable security definer set search_path = '' as $$
  select app.role()
$$;

revoke execute on all functions in schema app from public;
revoke execute on function app.keep_active_product() from public, anon, authenticated;
revoke execute on function public.stock_summary(), public.raw_balance(), public.my_role() from public, anon;
grant usage on schema app to authenticated;
grant execute on function app.role(), app.has_role(app_role[]), app.approved(text,uuid), app.may_request(text,text,uuid) to authenticated;
grant execute on function public.stock_summary(), public.raw_balance(), public.my_role() to authenticated;
grant select, insert, update, delete on allowed_users, products, sales, production, materials, movements to authenticated;
grant select, insert, update on change_requests to authenticated;
grant select on audit_log to authenticated;

-- Rules
create policy users_super on allowed_users for all to authenticated using (app.has_role('super_admin')) with check (app.has_role('super_admin'));

create policy products_read on products for select to authenticated using (app.has_role('super_admin','admin','sale_manager','factory_manager'));
create policy products_super on products for all to authenticated using (app.has_role('super_admin')) with check (app.has_role('super_admin'));

create policy sales_read on sales for select to authenticated using (app.has_role('super_admin','admin','sale_manager'));
create policy sales_add on sales for insert to authenticated with check (app.has_role('super_admin','sale_manager'));
create policy sales_edit on sales for update to authenticated
  using (app.has_role('super_admin') or (app.has_role('sale_manager') and app.approved('sales', id)))
  with check (app.has_role('super_admin','sale_manager'));
create policy sales_delete on sales for delete to authenticated using (app.has_role('super_admin'));

create policy production_read on production for select to authenticated using (app.has_role('super_admin','admin','factory_manager'));
create policy production_add on production for insert to authenticated with check (app.has_role('super_admin','factory_manager'));
create policy production_edit on production for update to authenticated
  using (app.has_role('super_admin') or (app.has_role('factory_manager') and app.approved('production', id)))
  with check (app.has_role('super_admin','factory_manager'));
create policy production_delete on production for delete to authenticated using (app.has_role('super_admin'));

create policy materials_read on materials for select to authenticated using (app.has_role('super_admin','admin','factory_manager'));
create policy materials_add on materials for insert to authenticated with check (app.has_role('super_admin','employee'));
create policy materials_edit on materials for update to authenticated using (app.has_role('super_admin')) with check (app.has_role('super_admin'));
create policy materials_delete on materials for delete to authenticated using (app.has_role('super_admin'));

create policy movements_read on movements for select to authenticated using (app.has_role('super_admin','admin','sale_manager','factory_manager'));
create policy movements_add on movements for insert to authenticated with check (
  app.has_role('super_admin') or (status = 'Return' and app.has_role('sale_manager')) or (status = 'Delivery' and app.has_role('factory_manager')));
create policy movements_edit on movements for update to authenticated
  using (app.has_role('super_admin') or (app.approved('movements', id) and (
    (status = 'Return' and app.has_role('sale_manager')) or (status = 'Delivery' and app.has_role('factory_manager')))))
  with check (app.has_role('super_admin') or (status = 'Return' and app.has_role('sale_manager')) or (status = 'Delivery' and app.has_role('factory_manager')));
create policy movements_delete on movements for delete to authenticated using (app.has_role('super_admin'));

create policy requests_read on change_requests for select to authenticated
  using (app.has_role('super_admin') or (requested_by = auth.uid() and app.has_role('sale_manager','factory_manager')));
create policy requests_add on change_requests for insert to authenticated with check (
  requested_by = auth.uid() and requested_by_email = auth.jwt() ->> 'email' and status = 'pending'
  and decided_at is null and used_at is null and app.may_request(kind, table_name, row_id));
create policy requests_decide on change_requests for update to authenticated using (app.has_role('super_admin')) with check (app.has_role('super_admin'));

create policy audit_read on audit_log for select to authenticated using (app.has_role('super_admin'));

-- Refuse to create a login for anyone who is not on the list.
-- Turn on in Supabase: Authentication > Hooks > Before User Created.
create function public.hook_only_allowed_users(event jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if event -> 'user' -> 'app_metadata' ->> 'provider' = 'google' and exists (
    select 1 from public.allowed_users where active and email = lower(event -> 'user' ->> 'email')) then
    return '{}'::jsonb;
  end if;
  return jsonb_build_object('error', jsonb_build_object('http_code', 403, 'message', 'Access denied'));
end $$;
revoke execute on function public.hook_only_allowed_users(jsonb) from public, anon, authenticated;
grant execute on function public.hook_only_allowed_users(jsonb) to supabase_auth_admin;

-- First user and products
insert into allowed_users (email, role) values ('owner@example.com', 'super_admin');
insert into products (name) select unnest(array[
 'NABMAYA 250 GRAM RED','NABMAYA 300 GRAM GREEN','NABMAYA 60 GRAM RED','NABMAYA BLUE ROLL',
 'NABMAYA 400 GRAM GREEN','NABMAYA 250 GRAM GREEN','TAKMAYA 350 GRAM PINK','TAKMAYA 220 GRAM PINK',
 'TAKMAYA PINK ROLL','TAKMAYA 300 GRAM YELLOW','TAKMAYA 60 GRAM YELLOW','NABMAYA 85 GRAM GREEN',
 'NANMAYA 50 GRAM RED','NANMAYA 250 GRAM RED']);
commit;

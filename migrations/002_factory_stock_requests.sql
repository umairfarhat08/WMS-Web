-- Sale Manager can request cartons from factory stock.
-- If factory stock is enough, the cartons move to the store at once.
-- Factory Manager and Super Admin then acknowledge and mark the request sent.
-- Run this once in the Supabase SQL editor. Do not rerun schema.sql.

begin;

create table stock_requests (
  id uuid primary key default gen_random_uuid(),
  entry_date date not null,
  product_id uuid not null references products,
  cartons int not null check (cartons > 0),
  notes text,
  status text not null default 'requested' check (status in ('requested','acknowledged','sent')),
  movement_id uuid unique references movements,
  requested_by uuid not null default auth.uid(),
  requested_by_email text default (auth.jwt() ->> 'email'),
  requested_at timestamptz not null default now(),
  acknowledged_by_email text,
  acknowledged_at timestamptz,
  sent_by_email text,
  sent_at timestamptz
);

alter table stock_requests enable row level security;
revoke all on stock_requests from anon, authenticated;
grant select, insert, update, delete on stock_requests to authenticated;

create trigger keep_active_product before insert or update on public.stock_requests
  for each row execute function app.keep_active_product();

-- Move the cartons as soon as the request is saved.
create function app.open_stock_request() returns trigger
language plpgsql security definer set search_path = '' as $$
declare mid uuid; available bigint;
begin
  if not app.has_role('sale_manager') then
    raise exception 'Only Sale Manager can request factory stock';
  end if;
  perform pg_advisory_xact_lock(hashtext('nabmaya_stock'));
  select factory into available from app.stock() where product_id = new.product_id;
  if coalesce(available, 0) < new.cartons then
    raise exception 'Not enough stock for this change';
  end if;
  insert into public.movements (entry_date, status, product_id, cartons, notes)
  values (new.entry_date, 'Delivery', new.product_id, new.cartons, 'Factory stock request')
  returning id into mid;
  new.status := 'requested';
  new.movement_id := mid;
  new.requested_by := auth.uid();
  new.requested_by_email := auth.jwt() ->> 'email';
  new.requested_at := now();
  new.acknowledged_by_email := null;
  new.acknowledged_at := null;
  new.sent_by_email := null;
  new.sent_at := null;
  return new;
end $$;

-- Acknowledge, then mark sent. The request cannot be rejected or edited.
create function app.advance_stock_request() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not app.has_role('super_admin','factory_manager') then
    raise exception 'You cannot make that change';
  end if;
  new.id := old.id;
  new.entry_date := old.entry_date;
  new.product_id := old.product_id;
  new.cartons := old.cartons;
  new.notes := old.notes;
  new.movement_id := old.movement_id;
  new.requested_by := old.requested_by;
  new.requested_by_email := old.requested_by_email;
  new.requested_at := old.requested_at;
  if old.status = 'requested' and new.status = 'acknowledged' then
    new.acknowledged_by_email := auth.jwt() ->> 'email';
    new.acknowledged_at := now();
    new.sent_by_email := null;
    new.sent_at := null;
  elsif old.status = 'acknowledged' and new.status = 'sent' then
    new.acknowledged_by_email := old.acknowledged_by_email;
    new.acknowledged_at := old.acknowledged_at;
    new.sent_by_email := auth.jwt() ->> 'email';
    new.sent_at := now();
  else
    raise exception 'This stock request cannot be changed that way';
  end if;
  return new;
end $$;

-- The linked delivery stays locked. Super Admin deletes the request instead.
create function app.protect_stock_request_movement() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.stock_requests where movement_id = old.id)
     and current_setting('app.deleting_stock_request', true) is distinct from 'on' then
    raise exception 'This delivery belongs to a factory stock request';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;

create function app.remove_stock_request_movement() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not app.has_role('super_admin') then
    raise exception 'You cannot make that change';
  end if;
  if old.movement_id is not null then
    perform set_config('app.deleting_stock_request', 'on', true);
    delete from public.movements where id = old.movement_id;
  end if;
  return old;
end $$;

create trigger open_stock_request before insert on public.stock_requests
  for each row execute function app.open_stock_request();
create trigger advance_stock_request before update on public.stock_requests
  for each row execute function app.advance_stock_request();
create trigger remove_stock_request_movement after delete on public.stock_requests
  for each row execute function app.remove_stock_request_movement();
create trigger protect_stock_request_movement before update or delete on public.movements
  for each row execute function app.protect_stock_request_movement();

revoke execute on function app.open_stock_request() from public, anon, authenticated;
revoke execute on function app.advance_stock_request() from public, anon, authenticated;
revoke execute on function app.protect_stock_request_movement() from public, anon, authenticated;
revoke execute on function app.remove_stock_request_movement() from public, anon, authenticated;

create policy stock_requests_read on stock_requests for select to authenticated
  using (
    app.has_role('super_admin','factory_manager')
    or (requested_by = auth.uid() and app.has_role('sale_manager'))
  );
create policy stock_requests_add on stock_requests for insert to authenticated
  with check (
    app.has_role('sale_manager')
    and requested_by = auth.uid()
    and status = 'requested'
  );
create policy stock_requests_advance on stock_requests for update to authenticated
  using (app.has_role('super_admin','factory_manager'))
  with check (app.has_role('super_admin','factory_manager'));
create policy stock_requests_delete on stock_requests for delete to authenticated
  using (app.has_role('super_admin'));

commit;

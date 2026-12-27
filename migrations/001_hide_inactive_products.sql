-- Hide inactive products from new sales, production, and deliveries.
-- Existing rows can keep their current product. Run this once in the Supabase SQL editor.

begin;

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

revoke execute on function app.keep_active_product() from public, anon, authenticated;

create trigger keep_active_product before insert or update on public.sales
  for each row execute function app.keep_active_product();
create trigger keep_active_product before insert or update on public.production
  for each row execute function app.keep_active_product();
create trigger keep_active_product before insert or update on public.movements
  for each row execute function app.keep_active_product();

commit;

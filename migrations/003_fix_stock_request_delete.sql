-- Super Admin delete of a stock request must remove the linked delivery.
-- The old trigger deleted the delivery while the request still pointed at it,
-- so the database blocked the delete. Run this once in the Supabase SQL editor.

begin;

create or replace function app.remove_stock_request_movement() returns trigger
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

revoke execute on function app.remove_stock_request_movement() from public, anon, authenticated;

drop trigger if exists remove_stock_request_movement on public.stock_requests;
create trigger remove_stock_request_movement after delete on public.stock_requests
  for each row execute function app.remove_stock_request_movement();

commit;

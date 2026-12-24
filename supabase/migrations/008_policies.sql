create function kh.actor() returns text language sql stable as $$select current_setting('kh.actor',true)$$;
create function kh.site() returns text language sql stable security definer set search_path='' as
$$select development from kh.members where id=kh.actor() and active$$;
create function kh.manager() returns boolean language sql stable security definer set search_path='' as
$$select role in ('admin','coordinator','backup') from kh.members where id=kh.actor() and active$$;
alter table kh.members enable row level security;
create policy team on kh.members for select to kh_staff using (development=kh.site() and active);
grant select(id,name,role,development,org,active) on kh.members to kh_staff;
alter table kh.leads enable row level security;
create policy visible on kh.leads for select to kh_staff using
 (development=kh.site() and (kh.manager() or assigned=kh.actor() or representative=kh.actor()));
create policy writable on kh.leads for update to kh_staff using
 (development=kh.site() and (kh.manager() or assigned=kh.actor()));
grant select,update(stage,assigned,due,task,responded,version) on kh.leads to kh_staff;

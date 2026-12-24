alter table kh.outbox enable row level security;
create policy manage on kh.outbox to kh_staff using(kh.manager() and exists(select from kh.events where id=event))
with check(kh.manager() and exists(select from kh.events where id=event) and exists(select from kh.members where id=recipient));
grant select,insert,update on kh.outbox to kh_staff;
do $$ declare t text; begin
 foreach t in array array['leads','events','visits','members','outbox','decisions'] loop
 execute format('create policy jobs on kh.%I to kh_worker using(true)',t);
 end loop;
end $$;
grant select,insert,update on kh.outbox to kh_worker;
grant select,insert on kh.delivery to kh_worker;
grant select on kh.events,kh.visits,kh.members,kh.decisions to kh_worker;
grant select(id,ref,code,kind,created,development) on kh.leads to kh_worker;

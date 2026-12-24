do $$ declare t text; begin
 foreach t in array array['consents','events','decisions','visits','sales'] loop
 execute format('alter table kh.%I enable row level security',t);
 execute format('create policy read_scope on kh.%I for select to kh_staff using(exists(select from kh.leads where id=lead))',t);
 execute format('create policy write_scope on kh.%I for insert to kh_staff with check(exists(select from kh.leads where id=lead and (kh.manager() or (assigned=kh.actor() and %L=''events''))))',t,t);
 execute format('grant select,insert on kh.%I to kh_staff',t);
 end loop;
end $$;
grant update on kh.visits to kh_staff;
create policy manage on kh.visits for update to kh_staff using(kh.manager() and development=kh.site());
do $$ declare t text; begin
 foreach t in array array['plots','plot_history','reservations','exports'] loop
 execute format('alter table kh.%I enable row level security',t);
 execute format('create policy manage on kh.%I to kh_staff using(development=kh.site() and kh.manager())',t);
 end loop;
end $$;
grant select,update on kh.plots to kh_staff;
grant select,insert on kh.plot_history,kh.exports to kh_staff;
grant select,insert,update on kh.reservations to kh_staff;
grant usage on all sequences in schema kh to kh_staff;

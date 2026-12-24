create policy published on kh.plots for select to kh_intake using (published and development='vipingo');
grant select(code,status,expires,price,minimum,months,version,x,y,development) on kh.plots to kh_intake;
create policy routing on kh.members for select to kh_intake using(active and development='vipingo');
grant select(id,role,referral) on kh.members to kh_intake;
grant select,insert,update,delete on kh.limits to kh_intake;
create policy retries on kh.leads for select to kh_intake using(key::text=current_setting('kh.key',true));
grant select(key,ref,fingerprint,id,kind) on kh.leads to kh_intake;
create policy event_id on kh.events for select to kh_intake using(exists(select from kh.leads where id=lead));
grant select(id,lead) on kh.events to kh_intake;
do $$ declare t text; begin
 foreach t in array array['leads','events','consents','visits','outbox'] loop
 execute format('create policy intake on kh.%I for insert to kh_intake with check(true)',t);
 execute format('grant insert on kh.%I to kh_intake',t);
 end loop;
end $$;

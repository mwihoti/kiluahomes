insert into kh.organizations values ('other','Sandbox B') on conflict do nothing;
insert into kh.developments values ('other','other') on conflict do nothing;
insert into kh.members(id,org,development,name,role,referral) values
 ('daniel','kilua','vipingo','Daniel','rep','daniel'),
 ('owner','kilua','vipingo','Kilua coordinator','coordinator',null),
 ('backup','kilua','vipingo','Duty manager','backup',null),
 ('second','kilua','vipingo','Second representative','rep','second'),
 ('outsider','other','other','Other coordinator','coordinator',null),
 ('admin','kilua','vipingo','Test administrator','admin',null)
 on conflict do nothing;
update kh.plots set published=true,reviewer='sandbox',verified=now(),expires=now()+interval '30 days',
price=case when left(code,1)='S' then 7900000 else 13500000 end,minimum=10,months=18,
status=case when status='sold' then status else 'available' end
where development='vipingo' and reviewer is null and version=1;

-- Prices, sold plots and terms published on kiluahomes.co.ke on 27 December 2026.
-- Rows edited by staff keep their own reviewer and are left alone.
update kh.plots p set published=true,reviewer='sandbox',verified=now(),expires=now()+interval '30 days',
price=l.price,minimum=15,months=18,status=l.status
from (values
 ('S01',7900000,'sold'),
 ('S02',7900000,'sold'),
 ('S03',7900000,'sold'),
 ('S04',7900000,'sold'),
 ('S05',9500000,'available'),
 ('S06',9500000,'available'),
 ('S07',12500000,'available'),
 ('S08',12500000,'available'),
 ('S09',12500000,'available'),
 ('S10',12500000,'available'),
 ('S11',12500000,'available'),
 ('S12',12500000,'available'),
 ('S13',12500000,'available'),
 ('S14',12500000,'available'),
 ('S15',12500000,'available'),
 ('S16',12500000,'available'),
 ('S17',12500000,'available'),
 ('S18',12500000,'available'),
 ('S19',12500000,'available'),
 ('S20',12500000,'available'),
 ('L01',13500000,'sold'),
 ('L02',13500000,'sold'),
 ('L03',13500000,'available'),
 ('L04',16800000,'available'),
 ('L05',16800000,'available'),
 ('L06',18000000,'available'),
 ('L07',18000000,'available'),
 ('L08',18000000,'available'),
 ('L09',18000000,'available'),
 ('L10',18000000,'available'),
 ('L11',18000000,'available'),
 ('L12',18000000,'available'),
 ('L13',18000000,'available'),
 ('L14',18000000,'available')
) l(code,price,status)
where p.development='vipingo' and p.code=l.code
and (p.reviewer='sandbox' or (p.reviewer is null and p.version=1));

-- Fictional, local-only campaign cohorts. No delivery jobs or real contact numbers.
insert into kh.campaigns(development,editor,tag,name,channel,medium,state,budget,spent,representative,copy)
values
('vipingo','owner','vipingo-open-day','Vipingo open day','Instagram','paid-social','Active',60000,38500,'daniel','Explore the villa at your own pace, then request a time to visit us in Vipingo.'),
('vipingo','owner','coastal-living','Coastal living','Facebook','paid-social','Active',45000,22500,'second','Take a look at the garden and terrace in our virtual villa tour.'),
('vipingo','owner','villa-search','Villas in Vipingo','Google','cpc','Active',50000,31700,null,'Explore the estate plan and compare our villa options.'),
('vipingo','owner','villa-preview','Villa preview','WhatsApp','messaging','Paused',0,0,'daniel','Here is the Kilua Homes walkthrough you asked for.')
on conflict do nothing;

do $$
declare
 i integer; origin jsonb; received timestamptz; assigned_to text; phase text; unit text; person text; campaign text; lead_id uuid;
begin
 for i in 1..84 loop
  campaign:=(array['vipingo-open-day','coastal-living','villa-search','vipingo-open-day','villa-preview','coastal-living','vipingo-open-day',null,'villa-search','villa-preview','vipingo-open-day'])[1+i%11];
  select jsonb_build_object('utm_campaign',tag,'utm_source',lower(channel),'utm_medium',medium),representative into origin,assigned_to from kh.campaigns where development='vipingo' and tag=campaign;
  origin:=coalesce(origin,'{"utm_source":"referral"}'::jsonb);
  received:=now()-interval '1 hour'*(case when i<=6 then i*0.15 when i<=53 then 24*(1+((i*47+i*i*7)%29))+(i%12) else 24*(30+(i*7)%30) end);
  person:=(array['Amani','Zuri','David','Leila','Brian','Grace','Isaac','Wanjiku','Imran','Faith','James','Neema','Alex','Nia','Yusuf','Talia','Peter'])[1+i%17]||' '||
   (array['Mwangi','Otieno','Kariuki','Hassan','Kamau','Njoroge','Barasa','Omondi','Mutua','Wanjala','Ali','Juma','Shah','Mugo','Muriithi','Maina','Okello','Kiptoo','Sharma'])[1+i%19];
  phase:=case when i in (18,28,58) then 'won' when i%9=0 then 'lost' when i%3=0 then 'contacted' when i%4=0 or i%5=0 then 'qualified' else 'new' end;
  unit:=case i when 18 then 'S01' when 28 then 'L01' when 58 then 'S02' else (case when i%2=0 then 'S' else 'L' end)||lpad((3+i%12)::text,2,'0') end;
  insert into kh.leads(development,code,key,fingerprint,ref,name,phone,kind,message,source,representative,assigned,stage,task,due,created,test)
  values('vipingo',unit,gen_random_uuid(),'sandbox','KH-DEMO-'||lpad(i::text,3,'0'),person,'+00000000'||lpad(i::text,3,'0'),case when i%3=0 or i%4=0 then 'visit' else 'callback' end,
  'Synthetic enquiry for staff training.',jsonb_build_object('first',origin,'last',origin),assigned_to,coalesce(assigned_to,'owner'),phase,
  (array['Confirm site visit','Share payment schedule','Follow up on walkthrough','Discuss plot options','Return enquiry call'])[1+i%5],
  now()+(i-4)*interval '1 hour',received,true)
  on conflict do nothing returning id into lead_id;
  if lead_id is null then continue; end if;
  insert into kh.events(lead,action,created) values(lead_id,'Enquiry received',received);
  insert into kh.consents(lead,notice,created,marketing) values(lead_id,'sandbox',received,i%3<>0);
  if phase<>'new' then
   insert into kh.events(lead,actor,action,created) values(lead_id,'owner','Stage · '||phase,received+interval '5 minutes');
   insert into kh.decisions(lead,actor,decision,created) values(lead_id,'owner','accept',received+interval '3 minutes');
  end if;
  if phase='won' then insert into kh.sales values(lead_id,'owner','Training example',received+interval '1 hour');end if;
  if i%3=0 or i%4=0 then
   insert into kh.visits(lead,development,preferred,starts,status) values(lead_id,'vipingo',received::date+1,case when i>6 then received+interval '2 hours' end,case when i>6 then 'attended' else 'requested' end);
  end if;
 end loop;
end $$;

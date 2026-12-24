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

create table kh.campaigns(
  id uuid primary key default gen_random_uuid(),
  development text not null references kh.developments,
  name text not null check(length(trim(name)) between 2 and 80),
  tag text not null check(tag ~ '^[a-z0-9-]{1,80}$'),
  channel text not null,
  medium text not null,
  state text not null check(state in ('Draft','Active','Paused','Completed')),
  budget int not null check(budget >= 0),
  spent int not null check(spent >= 0),
  plot text,
  representative text,
  copy text not null default '',
  editor text not null,
  version int not null default 1,
  created timestamptz not null default now(),
  updated timestamptz not null default now(),
  unique(development,tag),
  foreign key(development,plot) references kh.plots,
  foreign key(development,representative) references kh.members(development,id),
  foreign key(development,editor) references kh.members(development,id)
);
alter table kh.campaigns enable row level security;
create policy campaigns_managers on kh.campaigns to kh_staff
 using (kh.manager() and development=kh.site())
 with check (kh.manager() and development=kh.site() and editor=kh.actor());
grant select,insert,update(name,state,budget,spent,copy,version,updated,editor) on kh.campaigns to kh_staff;
grant select(referral) on kh.members to kh_staff;
create index campaign_source on kh.leads(development,(source#>>'{first,utm_campaign}'));
create index event_action on kh.events(lead,action);

-- The caller's existing lead and child policies also govern every report.
create view kh.marketing_leads with (security_invoker=true) as
 select l.id,l.ref,l.code,l.name,l.phone,l.development,l.test,l.created,l.stage,l.assigned,
 l.representative,l.due,l.task,l.kind,l.version,l.responded,
 coalesce(nullif(l.source#>>'{first,utm_source}',''),'Direct') channel,
 coalesce(l.source#>>'{first,utm_campaign}','') campaign,
 d.decision,v.status,v.preferred::text preferred,v.starts,
 l.stage not in ('lost','won') as open,
 (l.created at time zone 'Africa/Nairobi')::date as day,
 coalesce((select c.marketing from kh.consents c where c.lead=l.id order by c.created desc limit 1),false) marketing,
 (l.stage in ('qualified','won') or exists(select from kh.events e where e.lead=l.id and e.action='Stage · qualified')) as qualified,
 exists(select from kh.sales s where s.lead=l.id) verified
 from kh.leads l left join kh.visits v on v.lead=l.id left join kh.decisions d on d.lead=l.id;
grant select on kh.marketing_leads to kh_staff;

-- Suppress older permissions for repeated numbers. Only managers see the whole development.
create view kh.audience with (security_invoker=true) as
 select id from (
   select distinct on(l.development,l.test,l.phone) l.id,c.marketing
   from kh.leads l join kh.consents c on c.lead=l.id
   where kh.manager()
   order by l.development,l.test,l.phone,c.created desc,l.id
 ) latest where marketing;
grant select on kh.audience to kh_staff;

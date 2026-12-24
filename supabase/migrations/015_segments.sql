-- Store filter rules, never a snapshot of phone numbers or matching leads.
create table kh.segments(
 id uuid primary key default gen_random_uuid(),
 development text not null references kh.developments,
 actor text not null,
 name text not null check(length(trim(name)) between 2 and 60),
 criteria jsonb not null check(jsonb_typeof(criteria)='object'
   and criteria - array['stage','villa','assigned','channel','campaign']::text[] = '{}'::jsonb),
 created timestamptz not null default now(),
 unique(development,actor,name),
 foreign key(development,actor) references kh.members(development,id)
);
alter table kh.segments enable row level security;
create policy personal_segments on kh.segments to kh_staff
 using(development=kh.site() and kh.manager() and actor=kh.actor());
grant select,insert,delete on kh.segments to kh_staff;

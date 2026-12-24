create table kh.consents(
 lead uuid references kh.leads, created timestamptz default clock_timestamp(),
 notice text not null, marketing boolean not null, primary key(lead,created)
);
create table kh.events(
 id uuid primary key default gen_random_uuid(), lead uuid not null references kh.leads,
 actor text, action text not null, note text, created timestamptz default clock_timestamp()
);
create index timeline on kh.events(lead,created);
create table kh.decisions(
 lead uuid primary key references kh.leads, actor text not null references kh.members,
 decision text not null check(decision in ('accept','known','dispute')), reason text,
 evidence text,created timestamptz not null default now(),
 check(decision='accept' or length(trim(coalesce(reason,'')))>0)
);

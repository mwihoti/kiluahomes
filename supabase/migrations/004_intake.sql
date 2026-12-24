create table kh.leads(
 id uuid primary key default gen_random_uuid(), development text not null, code text not null,
 foreign key(development,code) references kh.plots,
 key uuid not null unique, fingerprint text not null, ref text not null unique,
 name text not null, phone text not null, kind text not null check(kind in ('visit','callback','alternatives')),
 message text, source jsonb not null, representative text, assigned text not null,
 foreign key(development,representative) references kh.members(development,id),
 foreign key(development,assigned) references kh.members(development,id),
 stage text not null default 'new' check(stage in ('new','contacted','qualified','won','lost')),
 due timestamptz not null default now()+interval '24 hours', task text not null default 'Contact buyer',
 responded timestamptz, created timestamptz not null default now(), test boolean not null,
 version int not null default 1, unique(development,id)
);
create index queue on kh.leads(development,created desc);
create index duplicates on kh.leads(development,phone);
create table kh.limits(bucket text primary key, hits int not null, expires timestamptz not null);

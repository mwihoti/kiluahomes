create table kh.outbox(
 id uuid primary key default gen_random_uuid(), event uuid not null references kh.events,
 recipient text not null references kh.members, unique(event,recipient), kind text not null,
 state text not null default 'queued' check(state in ('queued','leased','accepted','delivered','bounced','failed','review','cancelled')),
 attempts int not null default 0, run_at timestamptz not null default now(),
 lease timestamptz, first_try timestamptz, provider text unique, failure text, visit uuid references kh.visits, revision int
);
create index dispatch on kh.outbox(state,run_at);
create table kh.delivery(id text primary key,provider text not null,state text not null, created timestamptz not null default now());
create table kh.exports(actor text not null,development text not null,total int not null,created timestamptz default now());

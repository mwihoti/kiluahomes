create table kh.visits(
 id uuid primary key default gen_random_uuid(),lead uuid unique not null, development text not null,
 foreign key(development,lead) references kh.leads(development,id), preferred date, starts timestamptz,
 status text not null default 'requested' check(status in ('requested','proposed','confirmed','cancelled','attended','no-show')),
 version int not null default 1, coordinator text references kh.members,
 check(status in ('requested','cancelled') or starts is not null)
);
create unique index capacity on kh.visits(development,starts) where status in ('confirmed','proposed');
create table kh.reservations(
 development text,code text, lead uuid references kh.leads, created timestamptz default now(), released timestamptz,
 foreign key(development,code) references kh.plots
);
create unique index active_hold on kh.reservations(development,code) where released is null;
create table kh.sales(lead uuid primary key references kh.leads,actor text not null,evidence text not null,created timestamptz default now());

create table kh.plots(
 development text references kh.developments, code text check(code ~ '^[SL][0-9]{2}$'),
 x int not null,y int not null,
 status text not null default 'unverified' check(status in ('unverified','available','reserved','sold')),
 price int check(price>0), minimum int check(minimum between 1 and 99),
 months int check(months between 1 and 120),
 published boolean not null default false, reviewer text, verified timestamptz, expires timestamptz,
 version int not null default 1, primary key (development,code),
 check(not published or (reviewer is not null and verified is not null and expires is not null and price is not null and minimum is not null and months is not null))
);
create table kh.plot_history(
 id bigint generated always as identity primary key,development text not null,code text not null,
 actor text not null, previous jsonb not null, reason text not null, created timestamptz default now()
);

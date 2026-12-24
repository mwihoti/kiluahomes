create table kh.organizations(id text primary key, name text not null);
create table kh.developments(id text primary key, org text not null references kh.organizations, unique(org,id));
create table kh.members(
 id text primary key, org text not null, development text not null,
 name text not null, role text not null check(role in ('admin','coordinator','rep','backup')),
 email text, referral text, active boolean not null default true,
 foreign key(org,development) references kh.developments(org,id),
 unique(development,referral), unique(development,id)
);

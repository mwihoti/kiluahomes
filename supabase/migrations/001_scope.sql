create schema kh;
revoke all on schema kh from public;
create role kh_staff nologin;
create role kh_intake nologin;
create role kh_worker nologin;
grant kh_staff,kh_intake,kh_worker to current_user;
grant usage on schema kh to kh_staff,kh_intake,kh_worker;
set local search_path=kh,public;

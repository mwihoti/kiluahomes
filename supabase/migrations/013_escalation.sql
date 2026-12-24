-- A backup may already be an intake recipient. Give the escalation its own event.
create unique index one_escalation on kh.events(lead) where action='Review overdue';
create policy overdue on kh.events for insert to kh_worker
 with check(action='Review overdue' and actor is null);
grant insert(lead,action) on kh.events to kh_worker;

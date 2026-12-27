-- Explicitly listed enquiry-only plots accept interest without advertising a price or availability.
alter table kh.plots add column enquiry_only boolean not null default false;
alter table kh.plots add constraint no_offer_for_interest_only check (
  not enquiry_only or (not published and status='unverified' and price is null
    and minimum is null and months is null and expires is null)
);
create policy interest on kh.plots for select to kh_intake using (enquiry_only and development='vipingo');
grant select(enquiry_only) on kh.plots to kh_intake;

# Kilua pilot operations

## Release boundary

This is a local review build. Keep previews behind access control. Restrict access to the entire origin, including static files. An indexing header does not provide authentication. The ZIP importer writes all 25 files under `public/assets`. Anyone with access to that server can request those files directly, including the source brochure. Never copy this directory to an open deployment.

| Area | Current behavior | Gate before live use |
| --- | --- | --- |
| Inventory | The migration places 20 standard and 14 large drafts. S01, S02 and L01 start sold. The training seed also marks S03, S04 and L02 sold. Two unreadable spaces have no pin. | Verify all codes against the owner's register. Record approval evidence, terms, final status and expiry in Inventory. The image itself may contain stale text. |
| Media | Local review files are identified by SHA-256 in `src/lib/media.json`. All start pending. The gallery omits the brochure. | Obtain written rights, worker releases, dates, model and brand approval. Remove identifying details. Publish an approved subset from controlled storage with enforced review dates. Verify contact details and QR destination separately. |
| Pricing | Fixtures use the [published price list](pricing.md) with a 15% minimum and 15 months. The calculator floors monthly instalments to cents and reconciles the last one. | Approve actual payment terms and fees. Resolve conflicting areas before displaying sizes. |
| Contact | Test receipts persist. Sandbox delivery simulates provider acceptance. Staff record buyer contact manually. | Approve recipients, hours, slot capacity, time zone, sender, transport and handling of cancellations. Verify a delivery and a buyer response. |
| Data | Sandbox identities and a shared test password are local only. Each report uses only the current environment’s lead cohort. | Agree responsibilities, contact points, hosting region, retention and deletion policy. Replace the preview notice. Implement and verify scheduled redaction and data requests. Review permissions, logging and referral terms. |
| Commercial | No payment collection, commission, automated payout or identity upload. | Obtain signed terms and any required business review before implementing compensation. |

## Local owner workspace

`npm run workspace` uses the separate Compose project `kilua-private` on loopback port 54783. It applies migrations without running the training seed. It creates one owner, a runtime login with staff and intake role access, and a dedicated session cookie. The private website and CRM share the same local origin on port 3001. Notifications stay off. Keep the host private and secure the local files, database volume and backups. Do not expose this workspace through a tunnel or proxy or reuse its configuration for hosting.

## Environment and identity

Use separate projects for test and live environments. Do not promote a database containing fixtures. The application uses standard PostgreSQL and a private `kh` schema. A hosted Supabase database and Supabase Auth are supported integration targets. Hosted configuration has not been verified. Keep `kh` outside exposed API schemas.

- Set `DATABASE_URL` for the CLI and app separately. The migration principal needs schema and role creation rights on a dedicated database. Apply once per version with `npm run db`. The runner checks migration hashes. Only enable `KH_SANDBOX=true` in the synthetic database.
- Give a dedicated runtime login membership in the three non-login roles `kh_intake`, `kh_staff`, `kh_worker`. Use NOINHERIT and no ownership or superuser rights. The server sets its role and actor locally for each transaction. Restrict database access to trusted services. Database role names are cluster-wide.
- Provision staff through administrator invitations and enroll a verified TOTP factor before enabling the account. Map each Supabase user UUID string to one `kh.members.id`. Set the organization, development, role, approved email and unique referral code for representatives. Configure a coordinator and a backup. Both have manager privileges. Revoke membership immediately by setting `active=false`. Membership administration is an operator task.
- With sandbox off, set `SUPABASE_URL`, `SUPABASE_ANON_KEY` and the exact HTTPS `APP_URL` without a trailing slash. The server requires an MFA session and checks active membership. Keep application secrets in the host secret store. Do not reuse the generated sandbox environment.
- Intake defaults to paused outside the sandbox. Set `INTAKE=on` only after approval. Set `TRUST_PROXY=true` only behind an ingress that replaces X-Real-IP and blocks direct origin requests. Otherwise the limiter applies a shared bucket. Validate the trusted client address and rate limits before promotion.
- Build flags include `NEXT_PUBLIC_MODEL=off` for a photo fallback and `NEXT_PUBLIC_LOCAL_MEDIA=true` for a restricted ZIP review. Rebuild after changing either flag. Use an approved digits-only WhatsApp destination in `NEXT_PUBLIC_WHATSAPP` only after sign-off. The optional link carries the plot code and receipt.
- Set `MAIL_FROM`, `RESEND_API_KEY`, `WEBHOOK_SECRET` and a random `CRON_SECRET` only on the server. Verify sender DNS and register the signed email webhook at `/api/webhooks/email`. Once approved, enable `NOTIFICATIONS=on` and schedule `GET /api/cron` with a Bearer secret every minute, or run `npm run worker` from a scheduler. Keep test and production recipients separate.

## Daily review

Check unreviewed, unattributed, overdue, duplicate and visit queues. Confirm who has the next action. Do not merge contacts just because a phone number matches. Record the reason for exceptions and evidence for decisions made outside the portal. The backup receives an escalation after one weekday, excluding weekends. Public holidays and coverage hours require owner input.

The calendar holds one slot per development for an hour from each proposed or confirmed time. Rescheduling or cancelling invalidates pending staff reminders. Confirm changes directly with the buyer through the agreed channel before updating the contact outcome. Recheck anything already in delivery. Review stale plot approvals and restrict disputed inventory.

The seven-day report follows leads created within the period, using the first campaign. Median time measures the first recorded staff action. Disputes are separate from qualified and sold outcomes. The separate lifetime cost per attendance uses cumulative campaign spend and lifetime attendance. Managers can download an audited, contact-free JSON extract. Review export recipients before transferring any file.

## Incident response and recovery

1. Set `INTAKE=off` if writes are unreliable. Preserve the receipt and the original request key on retry. Keep buyer data out of support logs.
2. Disable notification processing during an outage. Check queued alerts older than five minutes, bounces, failures and jobs in review. Retry delays are 1, 5, 15 and 60 minutes. Leases expire after two minutes. Verify uncertain sends with the provider before replay after 23 hours. A provider status never acknowledges an enquiry.
3. On a suspected exposure, restrict access, revoke the affected accounts and preserve evidence for the designated privacy lead. Assign external monitoring for intake errors, delivery backlog, stale listings, viewer failures and service health.
4. Keep encrypted database backups and original media in separate restricted stores. Agree recovery objectives and verify backup frequency and point-in-time coverage. Restore into an isolated cluster with matching roles and outbound delivery disabled. Compare receipt, decision, job, plot and timeline counts. Verify lead-to-plot links and media digests. Run synthetic checks on a test copy.
5. Deploy compatible migrations first. Retain the previous application artifact for rollback. Restore application code without overwriting committed leads. Verify the schema, intake, permissions, webhook deduplication and staff inbox before reopening.

## Release evidence still required

Record the build ID, domain, approved content, named coordinator and backup, privacy and commercial approvals, device results, recovery timings, monitored contacts and rollback result. Test on physical Android and iOS devices, Safari, WhatsApp and a slow link. Measure a ten-second drag, repeated switches, reduced data, motion preferences, keyboard and screen-reader paths. Record field performance separately from emulation. Verify a live signed-out request through acknowledgement and a confirmed appointment before the invited pilot. Reconcile the first ten authorized enquiries individually.

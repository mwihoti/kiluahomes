# Marketing CRM

Run `npm run workspace` to open the [private CRM](http://127.0.0.1:3001/staff) with an empty database on first use. Sign in with the password in `.env.workspace`. Use **Add lead** for a walk-in or enter an enquiry on the [local website](http://127.0.0.1:3001). The local owner handles incoming requests directly. Automated notifications are disabled. A plot marked **enquiries only** has no advertised terms. Saving its first inventory review replaces that designation with the listing or draft you choose.

Open [the training workspace](http://localhost:3000/staff). Local review uses the generated sandbox password in `.env.local`. Use the owner account to manage campaigns and the daniel account to check referral visibility. The application labels synthetic data and separates it from live campaign results.

![Kilua marketing dashboard showing fictional enquiries in the local sandbox](marketing-overview.jpg)

## Track a campaign

1. Go to **Campaigns** and choose **New campaign**. Choose the channel, medium, landing plot or property overview and optional representative. Use a campaign name suitable for public URLs. Never put buyer information in a campaign name.
2. Record the budget and cumulative spend in whole Kenyan shillings. Save a draft while preparing the message. Switch to **Active** to see a copyable link and message. Preview the plot before distributing anything.
3. Test the link in a fresh tab. It carries an immutable campaign tag, source, medium, optional referral code and villa fragment. The website keeps first and last campaign fields in the tab. The first observed campaign receives enquiry credit. A campaign measures submitted enquiries. It does not count clicks or verify ad platform conversions.
4. Choose **Manage campaign** to see lifetime leads, qualified leads, attended visits, verified sales, outreach count and unit costs. Use **View leads** or the opted-in count to inspect the matching records. Use **Edit campaign** to update cumulative spend, name, status or creative. Use a new campaign for a different destination, source, medium or referral.
5. **Paused** and **Completed** remove the copy tools and block new manual attribution and outreach for that campaign. Previously shared URLs still open the site and retain first-touch credit. The CRM does not change advertising accounts or distribute messages.

## Manage follow-ups

**Add lead** records an offline enquiry against an available villa. Confirm permission to respond and record separate marketing permission only when given. Campaign leads inherit that campaign's source and representative. Unattributed requests go to the coordinator. Website and manual submissions share normalization, unique receipts, duplicate handling and staff notifications.

Use **Leads** to search by name, normalized phone, plot code or reference. Filter by stage, villa type, source, assignee, campaign, duplicates or pending review. Search requests send buyer terms in the body. **Follow-ups** orders open work by due time. **Visits** shows pending and upcoming appointments. Open a record to review its timeline, capture a decision, assign the next task or record a visit. Record sale evidence and losses in the existing stage workflow.

**Audience** is restricted to managers. It keeps a single eligible record per normalized phone number in each development and environment. The most recent preference wins, even if a newer submission leaves marketing unchecked. Different enquiries remain separate. Confirm the intended person before any contact, especially for shared numbers. Choose a lead and an active campaign to copy a message draft and log the outcome of a manual interaction. **Record opt-out** appends a withdrawal and removes the number from this audience. The server rechecks permission and campaign state when recording outreach. Text already copied outside the CRM cannot be recalled. No automated buyer messaging is enabled.

Use **Filters** in Audience to save a personal segment by stage, villa, source, assignee or campaign. Free-text searches are excluded. Reopening a segment applies the rules to current permissions and lead records. Deleting it only removes the saved filter.

## Read the metrics

- The overview uses leads created within 7, 30 or 90 Nairobi calendar days including today. Comparisons use an equal preceding period. Where the previous count is zero, the display shows absolute growth.
- Qualified includes current and previous qualifications and wins. Site visits count confirmed or attended appointments. Verified sales require a sale record. Disputed leads remain in total volume and are excluded from those three outcomes.
- Campaign costs divide recorded lifetime spend by distinct enquiries or attended visits. Reports show seven Nairobi calendar days of enquiries for the current environment. The separately labelled lifetime costs use cumulative spending saved on the matching campaign.
- Recent leads, open tasks and directory filters operate across all dates. Representatives see their authorized assignments and referral outcomes. Managers have development-wide access. Select a **Sales pipeline** stage to open the matching leads. Visible dashboards and lists refresh every 15 seconds and when you return to the tab. Automatic updates pause for lead details, inventory and open dialogs to protect unfinished edits. The **Refresh** button reloads the current view.

## Upgrade an existing checkout

Run `npm run db` against the intended database before updating the application. Apply migrations 014 through 016. The CRM requires PostgreSQL 15 or newer for views that enforce the caller's policies. The sandbox seed creates four example campaigns and 84 fictional enquiries once, without notification jobs. Rebuild and restart the server. Keep preview data and credentials separate from any hosted deployment. See [the release checklist](operations.md).

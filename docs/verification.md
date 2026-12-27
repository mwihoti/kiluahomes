# Sandbox acceptance record

The review used local PostgreSQL 17, Node 26 and Chromium with software WebGL. All buyer and staff test records were synthetic. The original private explorer required a sign-in, so its implementation was unavailable. The model and interfaces were built from the supplied plan, villa artwork, master plan and photographs.

## Reproduce the main journey

1. Open `http://localhost:3000/?ref=daniel&utm_campaign=preview#L05`. Open the walkthrough, change mode, then close the dialog. Open the calculator and confirm L05 remains selected.
2. Select a visit, use fictional details and leave marketing unchecked. Record the unique receipt. The browser test drops the first response after commit and retries it. It checks the receipt is identical.
3. Open `/staff` as owner. Find the reference, review the source and record a decision. Sign in separately as Daniel to see it. The second representative and the other organization cannot retrieve this lead.
4. Propose a future time, record the test conversation and confirm. Reschedule, then cancel. The integration test checks overlapping slots and cancellation of the prior reminder.
5. Run `npm run worker` locally. The sandbox marks accepted jobs with test identifiers without contacting a provider. Verify job states separately from the decision timeline.

## Evidence from the local run

| Check | Outcome |
| --- | --- |
| TypeScript and optimized build | Passed |
| Database and unit suite | 9 passed, including five-way retries, decision conflict, scoped access, expired offers, duplicate interests, outage recovery, escalation and visit overlap |
| Chromium review build | 6 passed, including a 390 px touch journey, 340 to 1366 px viewport checks, five presets, wraparound, full screen and twenty plan/model cycles |
| Clean Git archive without the ZIP | Production build and all 6 Chromium journeys passed using the concept, model and plot list |
| Media import | 25 WebP digests matched the ZIP. The review gallery excludes the brochure. |
| Access boundaries | Unsigned webhooks, cross-origin submissions, unauthenticated staff reads and representative exports rejected |
| Isolated restore | A custom PostgreSQL dump restored to a separate database on the same sandbox cluster. Both snapshots had 20 leads, 4 decisions, 49 jobs, 34 plots, 20 valid lead-to-plot joins and 31 timeline events. The temporary database was dropped. |
| Runtime dependencies | Local npm production audit reported zero known vulnerabilities at build time |

A browser test verifies the canvas is removed each cycle. It does not measure GPU memory, device frame rate or field performance. Live services, device measurements, independent off-site recovery and owner sign-off remain open in [operations](operations.md).

## Marketing CRM extension

The production build and type check passed. A clean PostgreSQL 17 instance accepted all 15 migrations. The expanded suite passed 13 database and unit tests and 10 Chromium tests. The CRM journeys covered a campaign link to L05, opt-in, a recorded interaction, withdrawal, mobile lead capture, stage changes, representative access and saved segment removal. A second check of the local preview confirmed HTTP 401 for signed-out dashboard requests and no horizontal overflow at widths of 340, 390, 800, 1140 and 1440 pixels.

See the [marketing guide](marketing.md) for the sandbox workflow. These checks used synthetic records and sent no marketing messages.

## Door and rooftop walkthrough

On the 3D exterior, drag over the door and check that the camera orbits. Select **Reset** and tap the wooden front door. The gate opens, the camera approaches the porch and the door swings clear before the camera crosses the threshold. With motion enabled, follow the kitchen door into the covered laundry passage with three open bays. The camera turns to the washer and sink, returns inside, climbs one staircase, then visits the twin room, covered walkway, guest bedroom, main bedroom and balcony. Check the wardrobe and en suite in each bedroom. Each bathroom door should slide open as the camera approaches and close again on exit. Check that the camera only starts rising to the rooftop once outside.

To inspect a room, drag to pause and look around. With local media installed, choose **Site photo** at the laundry and balcony to check images 12 and 11 respectively. The bedrooms have no photo button. Select **Back to 3D** to return to the same camera position. Check that **Outside** resets the gate and door and restores exterior orbit controls. With reduced motion enabled, the initial tap goes directly to the lounge and room selection is manual.

The route tests check the camera's continuity and clearance against the main structure. Browser tests exercise the door and room selector with mouse and emulated touch input. The layout, furnishings and route between photographed views are illustrative.

# kiluahomes

Kilua Homes is a private review application for three-bedroom villas in Kuruwitu, Vipingo. The Next.js and TypeScript app combines a buyer explorer with a PostgreSQL enquiry inbox and a staff calendar.

![Illustrative villa and garden](public/villa.webp)

## Run the private CRM

Install Node.js 22.18 or later, npm and Docker Compose. After installing dependencies and building the project, run `npm run workspace`. It creates a dedicated PostgreSQL volume and starts the [private villa explorer](http://127.0.0.1:3001) and [owner CRM](http://127.0.0.1:3001/staff). Use the generated `STAFF_PASSWORD` in `.env.workspace`. On Linux with Wayland, copy it with the following command.

```sh
node --env-file=.env.workspace -p "process.env.STAFF_PASSWORD" | wl-copy --trim-newline
```

Keep both `.env.workspace` and `.local/workspace-db.env` private and backed up. Restart with `npm run workspace`. The initial workspace has no sample customers, campaigns or prices. The 31 unverified plot codes accept interest. Confirm stock and terms in **Inventory** before advertising prices or recording a sale. Enquiries submitted on port 3001 go to this workspace. Port 3000 uses a separate training database.

The single-owner workspace is for this computer only. Keep it on loopback. Campaign links work locally, and staff handle contact and reminders manually. The public pilot requires hosted authentication, approved media, verified inventory and delivery configuration. See [operations](docs/operations.md).

## Start a local review

Use Node.js 22.18 or later, npm and Docker Compose. The setup script generates local-only credentials and refuses to overwrite an existing environment file. The database uses loopback port 54782.

```sh
npm ci
node scripts/setup.mjs
npm run import -- "$HOME/Downloads/Kilua-Homes-Plan-and-Images.zip"
docker compose --env-file .env.local up -d --wait
npm run db
npm run build
npm start
```

Open [the overview](http://localhost:3000) or [the L05 demonstration](http://localhost:3000/?ref=daniel&utm_campaign=preview#L05). For development use `npm run dev` instead of building and starting. On a previously initialized workspace, keep the existing `.env.local` and reuse its database volume.

The public Git repository excludes the original review photos and brochure. The importer verifies all 25 files against [the media catalogue](src/lib/media.json). With no ZIP, run `node scripts/setup.mjs --without-media` in place of setup and skip the import. The concept, interactive exterior and list-based plot selection still work. To add the ZIP later, import it, set `NEXT_PUBLIC_LOCAL_MEDIA=true` in `.env.local` and rebuild. Restrict the entire review server to authorized viewers.

## Explore the property

![Illustrative model of the villa front with the timber entrance gate](docs/front-gate.png)

- Drag through a 12-stop photo circle from the timber gate to the terrace. Jump to a stop, play the sequence or switch to the gallery. These separate construction views cannot reconstruct a continuous photographic panorama. Seamless room views require overlapping captures from each viewpoint.
- Select **3D exterior** and tap the timber **front door on the house** or choose **Enter villa**. The gate and front door open automatically. The camera goes through the kitchen door into the covered laundry passage, turns to the wash station and returns inside to the stairs. Upstairs, each of the three bedrooms has a built-in wardrobe and a private en suite with a screened shower, basin and toilet. The bathroom doors slide open as you approach. The main bedroom leads out to the tiled balcony. The camera rises outdoors for a rooftop view. Room positions and finishes are illustrative.
- Drag or use the arrow keys to look around and pause the walk. Pinch or use plus and minus to zoom. Choose **Walk** to continue, select a room to jump there or use **Outside** to return to the gate. With reduced motion enabled, entering takes you straight to the living room. You can explore one stop at a time or explicitly play the walk.
- With local media installed, choose **Rear** and **Site photos** to see the rear elevation in image 16. Choose **Covered laundry** and **Site photo** to see the passage in image 12. At **Balcony**, **Site photo** shows the tiled terrace in image 11. Bedrooms have no corresponding construction photos. Choose **Back to 3D** to keep exploring.
- Choose a plot on the master plan or from the list. The calculator, enquiry, sharing and reload use the same code. Sold or stale offers require an explicit alternatives request. Sandbox prices follow the [published price list](docs/pricing.md) and are not live offers.
- Choose **All prices** to compare the price steps, remaining plots, deposits and instalments for both villa types.
- Use fictional details to request a visit or callback. The server records attribution, consent and jobs in one transaction before returning a receipt. A visit remains pending until staff confirm.

[Rear view](docs/rear-view.png) · [Living room](docs/living-room.png) · [Kitchen](docs/kitchen.png) · [Covered laundry](docs/laundry.png) · [Wash station](docs/wash-station.png) · [Staircase](docs/stairs.png) · [Upstairs](docs/walkway.png) · [Main bedroom](docs/main-bedroom.png) · [Wardrobe](docs/wardrobe.png) · [En suite](docs/en-suite.png) · [Balcony](docs/balcony.png) · [Rooftop](docs/rooftop.png) · [Villa finishes and garden credits](docs/coast.md)

## Update the prices

Prices, sold plots and payment terms come from the plot inventory. For live changes, use **Inventory** at [staff](http://localhost:3000/staff). To change the training data, edit the price list in `supabase/seed.sql` and run `npm run db`. The seed leaves plots that staff have edited unchanged.

## Marketing CRM

Open [Marketing overview](http://localhost:3000/staff) to compare lead sources, manage campaign budgets, create tracked villa links, save opt-in audience segments, capture walk-ins and schedule follow-ups. See the [marketing guide](docs/marketing.md) for the end-to-end workflow and reporting definitions.

For existing local installations, run `npm run db` to apply the new migrations, then rebuild and restart the server. The synthetic seed includes four campaigns and 84 training enquiries.

## Review the inbox

Sign in at [staff](http://localhost:3000/staff) with the generated `STAFF_PASSWORD` from the local `.env.local`. Use `owner` for coordinator actions, `daniel` for referral outcomes, `second` for an unrelated representative or `outsider` for the second organization. `admin` and `backup` are also available. Never use these synthetic accounts for live enquiries.

Run `npm run worker` to process local alerts. Sandbox delivery is simulated. Sandbox reports show only test receipts. The private workspace excludes them. Contacting a buyer, verifying evidence and authorizing inventory remain staff decisions.

## Verify

```sh
npm run typecheck
npm test
npx playwright install chromium
npm run e2e
```

The suites require the sandbox database and write synthetic records. Browser tests can start a previously built server. The pull-request workflow uses the media-free configuration.

See [verification and demo steps](docs/verification.md), [deployment gates and recovery](docs/operations.md), and the [hero artwork source and prompt](docs/artwork.md). Owner approvals, hosted integrations, delivery checks and physical device testing are pending.

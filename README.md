# kiluahomes

Kilua Homes is a private review application for three-bedroom villas in Kuruwitu, Vipingo. The Next.js and TypeScript app combines a buyer explorer with a PostgreSQL enquiry inbox and a staff calendar.

![Illustrative villa and garden](public/villa.webp)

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

- Drag through a 12-stop photo circle from the timber gate to the terrace. Jump to a stop, play the sequence or switch to the gallery. These separate construction views cannot reconstruct a continuous photographic panorama. Seamless room views require overlapping captures from each viewpoint.
- Orbit the shared Three.js exterior with pointer, touch or arrow keys. Pinch or use plus and minus to zoom. Home resets the camera. The five views, spin control and full-screen mode work independently of the gallery.
- Choose a plot on the master plan or from the list. The calculator, enquiry, sharing and reload use the same code. Sold or stale offers require an explicit alternatives request. All sandbox prices are examples.
- Use fictional details to request a visit or callback. The server records attribution, consent and jobs in one transaction before returning a receipt. A visit remains pending until staff confirm.

## Marketing CRM

Open [Marketing overview](http://localhost:3000/staff) to compare lead sources, manage campaign budgets, create tracked villa links, save opt-in audience segments, capture walk-ins and schedule follow-ups. See the [marketing guide](docs/marketing.md) for the end-to-end workflow and reporting definitions.

For existing local installations, run `npm run db` to apply the new migrations, then rebuild and restart the server. The synthetic seed includes four campaigns and 84 training enquiries.

## Review the inbox

Sign in at [staff](http://localhost:3000/staff) with the generated `STAFF_PASSWORD` from the local `.env.local`. Use `owner` for coordinator actions, `daniel` for referral outcomes, `second` for an unrelated representative or `outsider` for the second organization. `admin` and `backup` are also available. Never use these synthetic accounts for live enquiries.

Run `npm run worker` to process local alerts. Sandbox delivery is simulated. Reports exclude test receipts. Contacting a buyer, verifying evidence and authorizing inventory remain staff decisions.

## Verify

```sh
npm run typecheck
npm test
npx playwright install chromium
npm run e2e
```

The suites require the sandbox database and write synthetic records. Browser tests can start a previously built server. The pull-request workflow uses the media-free configuration.

See [verification and demo steps](docs/verification.md), [deployment gates and recovery](docs/operations.md), and the [hero artwork source and prompt](docs/artwork.md). Owner approvals, hosted integrations, delivery checks and physical device testing are pending.

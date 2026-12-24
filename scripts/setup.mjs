import { randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";
const key = () => randomBytes(24).toString("hex");
const pass = key();
writeFileSync(
  ".env.local",
  [
    "PGPASSWORD=" + pass,
    "DATABASE_URL=postgres://postgres:" + pass + "@127.0.0.1:54782/kilua",
    "KH_SANDBOX=true",
    "STAFF_PASSWORD=" + key(),
    "SESSION_SECRET=" + key(),
    "CRON_SECRET=" + key(),
    "APP_URL=http://localhost:3000",
    "NEXT_PUBLIC_LOCAL_MEDIA=" + !process.argv.includes("--without-media"),
    "",
  ].join("\n"),
  { mode: 0o600, flag: "wx" },
);

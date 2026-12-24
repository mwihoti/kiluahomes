import { database, sandbox } from "../src/lib/server/db";
import { drain } from "../src/lib/server/worker";
if (!process.env.DATABASE_URL) process.loadEnvFile(".env.local");
if (sandbox() || process.env.NOTIFICATIONS === "on")
  drain()
    .then(console.log)
    .finally(() => database().end());
else console.log("Notification processing is paused");

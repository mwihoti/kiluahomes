// A dedicated, loopback-only CRM. The sandbox volume and credentials are never reused.
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { parseEnv } from "node:util";
import postgres from "postgres";

const config = ".env.workspace";
const key = () => randomBytes(24).toString("hex");
const adminFile = ".local/workspace-db.env";
const project = "kilua-private";
const origin = "http://127.0.0.1:3001";
const pg = "127.0.0.1:54783/kilua";
const compose = ["compose", "-p", project, "--env-file", adminFile];
if (!existsSync(config) && !existsSync(adminFile)) {
  const { mkdirSync } = await import("node:fs");
  mkdirSync(".local", { recursive: true, mode: 0o700 });
  writeFileSync(adminFile, "POSTGRES_PORT=54783\nPGPASSWORD=" + key() + "\n", {
    mode: 0o600,
    flag: "wx",
  });
  writeFileSync(
    config,
    [
      "DATABASE_URL=postgres://kilua_app:" + key() + "@" + pg,
      "KH_SANDBOX=false",
      "KH_PRIVATE_WORKSPACE=true",
      "STAFF_PASSWORD=" + key(),
      "SESSION_SECRET=" + key(),
      "CRON_SECRET=" + key(),
      "NOTIFICATIONS=off",
      "INTAKE=on",
      "APP_URL=" + origin,
      "",
    ].join("\n"),
    { mode: 0o600, flag: "wx" },
  );
}
function read(path) {
  if (statSync(path).mode & 0o077)
    throw Error("Restrict " + path + " to the owner before starting.");
  return parseEnv(readFileSync(path, "utf8"));
}
const admin = read(adminFile),
  workspace = read(config);
const runtime = new URL(workspace.DATABASE_URL);
if (
  workspace.APP_URL !== origin ||
  workspace.KH_SANDBOX !== "false" ||
  workspace.KH_PRIVATE_WORKSPACE !== "true" ||
  runtime.host + runtime.pathname !== pg ||
  runtime.username !== "kilua_app" ||
  !/^[0-9a-f]{48}$/.test(runtime.password) ||
  admin.POSTGRES_PORT !== "54783"
)
  throw Error("Expected isolated local workspace settings.");
const adminURL = "postgres://postgres:" + admin.PGPASSWORD + "@" + pg;
const env = { ...process.env, ...workspace };
execFileSync("docker", [...compose, "up", "-d", "--wait"], {
  env: { ...env, ...admin },
  stdio: "inherit",
});
execFileSync(process.execPath, ["scripts/migrate.mjs"], {
  env: { ...env, DATABASE_URL: adminURL },
  stdio: "inherit",
});
const db = postgres(adminURL, { max: 1 });
try {
  await db.begin(async (sql) => {
    await sql`select pg_advisory_xact_lock(395182)`;
    if ((await sql`select from kh.leads where test limit 1`).length)
      throw Error("Unexpected test data in private database.");
    if (!(await sql`select from pg_roles where rolname='kilua_app'`).length) {
      await sql.unsafe(
        "create role kilua_app login noinherit password '" +
          runtime.password +
          "'",
      );
      await sql`grant kh_intake,kh_staff to kilua_app`;
    }
    if (!(await sql`select from kh.members limit 1`).length) {
      await sql`insert into kh.members(id,org,development,name,role) values ('owner','kilua','vipingo','Kilua Homes','coordinator')`;
      await sql`update kh.plots set enquiry_only=true where development='vipingo' and status='unverified' and version=1 and reviewer is null`;
    }
  });
} finally {
  await db.end();
}
if (!process.argv.includes("--setup")) {
  if (!existsSync(".next/BUILD_ID"))
    execFileSync("npm", ["run", "build"], { env, stdio: "inherit" });
  console.log("Private CRM at " + origin + "/staff · Password in " + config);
  Object.assign(process.env, workspace);
  process.argv = [
    process.execPath,
    "next",
    "start",
    "--hostname",
    "127.0.0.1",
    "--port",
    "3001",
  ];
  await import("next/dist/bin/next");
}

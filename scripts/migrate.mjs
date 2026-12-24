import { readFile, readdir } from "node:fs/promises";
import { createHash } from "node:crypto";
import postgres from "postgres";
if (!process.env.DATABASE_URL) process.loadEnvFile(".env.local");
const db = postgres(process.env.DATABASE_URL, { max: 1 });
const dir = "supabase/migrations/";
try {
  await db.begin(async (sql) => {
    await sql`select pg_advisory_xact_lock(395182)`;
    await sql`create table if not exists public.kilua_versions(file text primary key,digest text not null)`;
    for (const file of (await readdir(dir))
      .filter((f) => f.endsWith(".sql"))
      .sort()) {
      const source = await readFile(dir + file, "utf8");
      const digest = createHash("sha256").update(source).digest("hex");
      const [old] =
        await sql`select digest from public.kilua_versions where file=${file}`;
      if (old && old.digest !== digest)
        throw Error("Changed migration " + file);
      if (old) continue;
      await sql.unsafe(source);
      await sql`insert into public.kilua_versions values(${file},${digest})`;
      console.log(file);
    }
    if (process.env.KH_SANDBOX === "true")
      await sql.unsafe(await readFile("supabase/seed.sql", "utf8"));
  });
} finally {
  await db.end();
}

import postgres from "postgres";
export type SQL = postgres.TransactionSql;
const pool = globalThis as typeof globalThis & { kilua?: postgres.Sql };
export function database() {
  if (!process.env.DATABASE_URL) throw new Error("Database offline");
  return (pool.kilua ??= postgres(process.env.DATABASE_URL, {
    max: 6,
    prepare: false,
    idle_timeout: 10,
  }));
}
export const sandbox = () => process.env.KH_SANDBOX === "true";
// Only the dedicated loopback launcher uses the single-owner login.
export function privateWorkspace() {
  if (process.env.KH_PRIVATE_WORKSPACE !== "true") return false;
  const db = new URL(process.env.DATABASE_URL!);
  if (
    sandbox() ||
    db.host !== "127.0.0.1:54783" ||
    db.username !== "kilua_app" ||
    process.env.APP_URL !== "http://127.0.0.1:3001"
  )
    throw Error("Invalid private workspace configuration");
  return true;
}
export async function asRole<T>(
  role: "kh_intake" | "kh_staff" | "kh_worker",
  fn: (tx: SQL) => Promise<T>,
  actor = "",
): Promise<T> {
  return (await database().begin(async (sql) => {
    await sql.unsafe("set local role " + role);
    await sql`select set_config('kh.actor',${actor},true)`;
    return fn(sql);
  })) as T;
}

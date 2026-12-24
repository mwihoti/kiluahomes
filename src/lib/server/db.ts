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

import { sandbox, database } from "../src/lib/server/db";
import { notice } from "../src/lib/types";
if (!process.env.DATABASE_URL) process.loadEnvFile(".env.local");
if (!sandbox()) throw Error("Synthetic database required");
export const db = database();
export function buyer() {
  return {
    name: "Example Buyer",
    phone: "0712345678",
    code: "S05",
    kind: "visit",
    key: crypto.randomUUID(),
    notice,
    permission: true,
    first: { ref: "daniel" },
  };
}

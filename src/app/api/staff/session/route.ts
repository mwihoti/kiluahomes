import { cookies } from "next/headers";
import { api, body } from "@/lib/server/http";
import { limit } from "@/lib/server/limits";
import { login, sessionName } from "@/lib/server/session";
export function POST(req: Request) {
  return api(async () => {
    const value = await body(req);
    await limit(req, "login", 10);
    return login(value);
  });
}
export function DELETE(req: Request) {
  return api(async () => {
    await body(req);
    (await cookies()).delete(sessionName());
    return { ok: true };
  });
}

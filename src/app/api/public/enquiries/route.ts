import { register } from "@/lib/server/intake";
import { api, body, Failure } from "@/lib/server/http";
import { limit } from "@/lib/server/limits";
import { sandbox } from "@/lib/server/db";
export function POST(req: Request) {
  return api(async () => {
    if (
      process.env.INTAKE === "off" ||
      (!sandbox() && process.env.INTAKE !== "on")
    )
      throw new Failure(503, "Requests are paused.");
    const data = await body(req);
    await limit(req, "intake", 20);
    return register(data);
  }, 201);
}

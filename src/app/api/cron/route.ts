import { api, Failure } from "@/lib/server/http";
import { drain } from "@/lib/server/worker";
export const dynamic = "force-dynamic";
export function GET(req: Request) {
  return api(async () => {
    const secret = process.env.CRON_SECRET;
    if (!secret || req.headers.get("authorization") !== "Bearer " + secret)
      throw new Failure(401, "Unauthorized");
    if (process.env.NOTIFICATIONS !== "on") return { paused: true };
    return drain();
  });
}

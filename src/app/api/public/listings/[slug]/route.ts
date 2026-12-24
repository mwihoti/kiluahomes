import { api, Failure } from "@/lib/server/http";
import { listings } from "@/lib/server/listings";
import catalogue from "@/lib/media.json";
export async function GET(
  req: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  return api(async () => {
    if ((await params).slug !== "vipingo")
      throw new Failure(404, "Listing unavailable");
    const plots = await listings();
    return {
      plots,
      version: plots.reduce((a, p) => a + p.version, 0),
      media:
        process.env.NEXT_PUBLIC_LOCAL_MEDIA === "true"
          ? catalogue.map(({ id, title, version }) => ({ id, title, version }))
          : [],
      available: plots.some((p) => p.status === "available"),
    };
  });
}

import Explorer from "@/features/explorer/Explorer";
import { sandbox } from "@/lib/server/db";
import { listings } from "@/lib/server/listings";
export const dynamic = "force-dynamic";
export default async function Home() {
  const plots = await listings().catch(() => []);
  return (
    <Explorer plots={plots} demo={sandbox() || !process.env.DATABASE_URL} />
  );
}

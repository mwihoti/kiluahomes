import Inbox from "@/features/staff/Inbox";
import { sandbox } from "@/lib/server/db";
import "@/styles/staff.css";
import "@/styles/marketing.css";
export const metadata = { title: "Marketing CRM · Kilua Homes" };
export const dynamic = "force-dynamic";
export default function Staff() {
  return <Inbox demo={sandbox()} />;
}

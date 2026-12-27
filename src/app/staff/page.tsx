import Inbox from "@/features/staff/Inbox";
import { sandbox, privateWorkspace } from "@/lib/server/db";
import "@/styles/staff.css";
import "@/styles/marketing.css";
export const metadata = { title: "Marketing CRM · Kilua Homes" };
export const dynamic = "force-dynamic";
export default function Staff() {
  return (
    <Inbox
      demo={sandbox()}
      personal={privateWorkspace()}
      workspaceLink={sandbox() && process.env.KH_WORKSPACE_LINK === "true"}
    />
  );
}

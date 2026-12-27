import { notice } from "@/lib/types";
import { sandbox, privateWorkspace } from "@/lib/server/db";
export const dynamic = "force-dynamic";
export default function Privacy() {
  return (
    <main className="wrap prose">
      <a href="/">← Kilua Homes</a>
      <h2>Enquiry privacy notice</h2>
      <p>Version {notice}</p>
      {sandbox() && (
        <p>
          The private preview is for fictional buyers only. The test team can
          see submitted requests. Do not submit personal information or identity
          documents.
        </p>
      )}
      {privateWorkspace() && (
        <p>
          This private installation saves enquiries on this computer. The local
          owner can read them. No automated messages are sent.
        </p>
      )}
      <p>
        When you request a visit or a callback, Kilua Homes records your contact
        details, plot, request, preferences and referral information. The
        coordinator and authorized representative use them for follow-up,
        scheduling and resolving referral questions. We keep campaign fields in
        this browser tab for the session.
      </p>
      <p>
        Project updates are optional. Give your receipt to the coordinator to
        request access, corrections, removal or withdrawal of permission. A
        request does not confirm a time or reserve a plot.
      </p>
    </main>
  );
}

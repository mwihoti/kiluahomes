import { values, type Lead, type Save } from "./types";
export function Decision({ lead, save }: { lead: Lead; save: Save }) {
  return (
    <form
      className="form board"
      onSubmit={(e) => {
        const { decision, reason, evidence } = values(e);
        save("leads/" + lead.id + "/decision", {
          decision,
          reason,
          manual: !!evidence,
          evidence,
          version: lead.version,
        });
      }}
    >
      <h3>Owner review</h3>
      <label>
        Decision
        <select name="decision">
          <option value="accept">Accept</option>
          <option value="known">Already known</option>
          <option value="dispute">Dispute</option>
        </select>
      </label>
      <label>
        Reason for exception
        <input name="reason" />
      </label>
      <label>
        Evidence reference for a manual decision
        <input name="evidence" />
      </label>
      <button className="pill">Record decision</button>
    </form>
  );
}

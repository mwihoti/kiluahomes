import { local, utc, values, type Lead, type Save } from "./types";
export function Appointment({ lead, save }: { lead: Lead; save: Save }) {
  return (
    <form
      className="form board"
      onSubmit={(e) => {
        const b = values(e);
        save(
          lead.visit ? "visits/" + lead.visit : "leads/" + lead.id + "/visits",
          { ...b, starts: utc(b.starts), version: lead.version },
          lead.visit ? "PATCH" : "POST",
        );
      }}
    >
      <h3>Visit · {lead.status || "new"}</h3>
      <p>Preferred date · {lead.preferred || "Flexible"}</p>
      <label>
        Update
        <select name="status">
          {["proposed", "confirmed", "cancelled", "attended", "no-show"].map(
            (s) => (
              <option key={s}>{s}</option>
            ),
          )}
        </select>
      </label>
      <label>
        Time in Nairobi
        <input
          type="datetime-local"
          name="starts"
          defaultValue={lead.starts ? local(lead.starts) : ""}
        />
      </label>
      <label>
        Buyer contact or attendance outcome
        <textarea name="note" required />
      </label>
      <button className="pill">Save visit</button>
    </form>
  );
}

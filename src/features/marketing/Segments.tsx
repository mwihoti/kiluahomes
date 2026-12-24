import { useState } from "react";
import { Bookmark, Trash2 } from "lucide-react";
import { type Dashboard, type Search, initial } from "./types";
import { values, type Save } from "../staff/types";
export default function Segments({
  data,
  browse,
  change,
  save,
}: {
  data: Dashboard;
  browse: Search;
  change: (b: Search) => void;
  save: Save;
}) {
  const { stage, villa, channel, assigned, campaign } = browse;
  const criteria = { stage, villa, channel, assigned, campaign };
  const [name, setName] = useState(""),
    [confirm, setConfirm] = useState(false);
  const match = data.segments.find((s) =>
    (Object.keys(criteria) as (keyof typeof criteria)[]).every(
      (k) => s.criteria[k] === criteria[k],
    ),
  );
  const active = Object.values(criteria).some(Boolean);
  return (
    <div className="m-segments">
      <select
        aria-label="My saved segments"
        value={match?.id || ""}
        onChange={(e) => {
          const s = data.segments.find((s) => s.id === e.target.value);
          setConfirm(false);
          change({ ...initial, filter: "Audience", ...s?.criteria });
        }}
      >
        <option value="">
          {active && !match ? "Custom segment" : "All opted-in contacts"}
        </option>
        {data.segments.map((s) => (
          <option value={s.id} key={s.id}>
            {s.name}
          </option>
        ))}
      </select>
      {match ? (
        confirm ? (
          <>
            <button
              className="m-more late"
              onClick={() => {
                save("segments", { remove: match.id });
                setConfirm(false);
              }}
            >
              Delete filter only
            </button>
            <button className="m-more" onClick={() => setConfirm(false)}>
              Cancel
            </button>
          </>
        ) : (
          <button
            className="m-more"
            aria-label="Delete segment"
            onClick={() => setConfirm(true)}
          >
            <Trash2 size={16} />
          </button>
        )
      ) : (
        active && (
          <form
            onSubmit={(e) => {
              const { name } = values(e);
              save("segments", { criteria, name });
              setName("");
            }}
          >
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              aria-label="Segment name"
              name="name"
              placeholder="Segment name"
              minLength={2}
              maxLength={60}
              required
            />
            <button className="m-more">
              <Bookmark size={16} />
              Save filters
            </button>
          </form>
        )
      )}
    </div>
  );
}

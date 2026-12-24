import { useState } from "react";
import { Copy, Share2 } from "lucide-react";
export default function Share({ code }: { code?: string }) {
  const url = location.origin + "/" + (code ? "#" + code : "");
  const [label, set] = useState("Copy link");
  return (
    <div className="form">
      <label>
        {code ? "Link to plot " + code : "Property link"}
        <input readOnly value={url} onFocus={(e) => e.target.select()} />
      </label>
      <button
        className="pill"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            set("Copied");
          } catch {
            set("Select and copy the link above");
          }
        }}
      >
        <Copy size={18} />
        {label}
      </button>
      {navigator.share && (
        <button
          className="link"
          onClick={() =>
            navigator.share({ title: "Kilua Homes", url }).catch(() => {})
          }
        >
          <Share2 size={18} />
          Share via device
        </button>
      )}
    </div>
  );
}

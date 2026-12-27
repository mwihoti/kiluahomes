import { useRef, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { type Kind, type Receipt, localDay, notice } from "@/lib/types";
import { request, tracking } from "@/lib/client";
import SelectionField, { type Selection } from "./Selection";
export default function Visit(props: Selection & { demo: boolean }) {
  const [kind, change] = useState<Kind>("visit"),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [receipt, done] = useState<Receipt>();
  const retry = useRef({ json: "", key: "" });
  const code = props.plot?.code;
  const actual =
    code && !props.plot?.enquiry_only && props.plot?.status !== "available"
      ? "alternatives"
      : kind;
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!code || busy) return;
    const form = new FormData(e.currentTarget);
    const data = {
      name: form.get("name"),
      phone: form.get("phone"),
      kind: actual,
      code,
      date: form.get("date") || "",
      message: form.get("message"),
      permission: form.has("permission"),
      notice,
      marketing: form.has("marketing"),
      ...tracking(),
    };
    const json = JSON.stringify(data);
    if (retry.current.json !== json)
      retry.current = { json, key: crypto.randomUUID() };
    setBusy(true);
    setError("");
    try {
      done(
        await request<Receipt>("public/enquiries", {
          ...data,
          key: retry.current.key,
        }),
      );
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Connection interrupted. Retry to recover your receipt.",
      );
    } finally {
      setBusy(false);
    }
  }
  const wa = process.env.NEXT_PUBLIC_WHATSAPP;
  if (receipt)
    return (
      <div className="form success" role="status">
        <CheckCircle2 size={46} />
        <h3>
          {receipt.kind === "visit"
            ? "Request received. Your visit is awaiting confirmation."
            : "Enquiry received. Keep this reference for follow-up."}
        </h3>
        <div className="breakdown">
          Plot {code}
          <h3>{receipt.ref}</h3>
        </div>
        {props.demo ? (
          <small>Test receipt. No contact will be made.</small>
        ) : (
          wa &&
          /^\d{8,15}$/.test(wa) && (
            <a
              className="pill"
              href={
                "https://wa.me/" +
                wa +
                "?text=" +
                encodeURIComponent(code + " " + receipt.ref)
              }
            >
              WhatsApp the team
            </a>
          )
        )}
      </div>
    );
  return (
    <form onSubmit={submit} className="form">
      {props.demo && (
        <div className="notice">
          Private preview · Use fictional details only. No messages will be
          sent.
        </div>
      )}
      <fieldset disabled={busy}>
        <SelectionField {...props} />
        {props.plot?.enquiry_only && (
          <small>
            Enquiries welcome. The team will confirm price and availability.
          </small>
        )}
        {actual === "alternatives" ? (
          <p>Ask the coordinator about alternatives to {code}.</p>
        ) : (
          <div className="tabs">
            {(["visit", "callback"] as const).map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={actual === k}
                onClick={() => change(k)}
              >
                {k === "visit" ? "Site visit" : "Callback"}
              </button>
            ))}
          </div>
        )}
        <div className="cols">
          <label>
            Full name
            <input
              name="name"
              required
              minLength={2}
              maxLength={100}
              autoComplete={props.demo ? "off" : "name"}
            />
          </label>
          <label>
            Phone number
            <input
              name="phone"
              type="tel"
              required
              maxLength={26}
              placeholder="+254…"
              autoComplete={props.demo ? "off" : "tel"}
            />
          </label>
        </div>
        {actual === "visit" && (
          <label>
            Preferred date (optional)
            <input name="date" type="date" min={localDay()} />
          </label>
        )}
        <label>
          Message (optional)
          <textarea rows={2} name="message" maxLength={600} />
        </label>
        <label className="check">
          <input type="checkbox" name="permission" required />I agree to Kilua
          Homes and the assigned representative contacting me about this
          enquiry.
        </label>
        <label className="check">
          <input type="checkbox" name="marketing" />
          Send occasional project updates (optional).
        </label>
        <small>
          We store your details, campaign source and preferences to handle this
          request.{" "}
          <a target="_blank" rel="noreferrer" href="/privacy">
            Privacy notice
          </a>
        </small>
        {error && (
          <div role="alert">
            {error}{" "}
            {error.includes("alternatives") && (
              <button
                type="button"
                onClick={() => {
                  change("alternatives");
                  setError("");
                }}
              >
                Request alternatives
              </button>
            )}
          </div>
        )}
        <button className="pill">
          {busy
            ? "Saving…"
            : error
              ? "Retry request"
              : actual === "visit"
                ? "Request a visit"
                : actual === "callback"
                  ? "Request a callback"
                  : "Request alternatives"}
        </button>
      </fieldset>
    </form>
  );
}

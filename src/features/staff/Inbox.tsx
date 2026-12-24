"use client";
import { useState, useEffect } from "react";
import { request } from "@/lib/client";
import { Brand } from "../explorer/Nav";
import { Login } from "./Login";
import { LeadDetail } from "./LeadDetail";
import Inventory, { type Register } from "./Inventory";
import Report, { type Summary } from "./Report";
import { time, type Queue, type Lead, type Save } from "./types";
export default function Inbox({ demo }: { demo: boolean }) {
  const [team, load] = useState<Queue>(),
    [auth, sign] = useState(true),
    [error, warn] = useState(""),
    [message, say] = useState("");
  const [filter, choose] = useState("All"),
    [page, go] = useState(0),
    [target, select] = useState(""),
    [refresh, inc] = useState(0),
    [busy, lock] = useState(false);
  const [lead, show] = useState<Lead>(),
    [register, view] = useState<Register>(),
    [summary, report] = useState<Summary>();
  const reload = () => inc((n) => n + 1);
  useEffect(() => {
    let stale = false;
    warn("");
    async function read() {
      const data = await request<Queue>(
        "staff/leads?filter=" + filter + "&page=" + page,
      );
      if (stale) return;
      load(data);
      sign(true);
      if (!target) return;
      const result = await request<Lead | Register | Summary>(
        "staff/" + target,
      );
      if (stale) return;
      if ("plots" in result) view(result);
      else if ("campaigns" in result) report(result);
      else show(result);
    }
    read().catch((e) => {
      if (stale) return;
      if (e.message.startsWith("Sign in")) {
        sign(false);
        load(undefined);
        select("");
      } else warn(e.message);
    });
    return () => {
      stale = true;
    };
  }, [target, refresh, filter, page]);
  const save: Save = async (path, data, method = "POST") => {
    if (busy) return;
    lock(true);
    warn("");
    say("");
    try {
      await request("staff/" + path, data, method);
      reload();
      say("Saved");
    } catch (e) {
      warn((e as Error).message);
    } finally {
      lock(false);
    }
  };
  function route(t: string) {
    select(t);
    show(undefined);
    say("");
    warn("");
    view(undefined);
    report(undefined);
  }
  return (
    <main className="staff wrap">
      <div className="summary">
        <Brand />
        {team && (
          <button
            className="link"
            onClick={async () => {
              await request("staff/session", {}, "DELETE");
              location.replace("/staff");
            }}
          >
            Sign out
          </button>
        )}
      </div>
      {!auth && <Login demo={demo} refresh={reload} />}
      {team && (
        <>
          <div className="summary">
            <h2>
              {target === "plots"
                ? "Inventory"
                : target === "reports"
                  ? "Reports"
                  : target
                    ? "Enquiry"
                    : "Inbox"}
            </h2>
            <small>{team.me.name} · Nairobi</small>
          </div>
          <div className="row tools">
            <button
              className="link"
              onClick={() => {
                route("");
                reload();
              }}
            >
              Inbox
            </button>
            {team.me.manager && (
              <>
                <button className="link" onClick={() => route("plots")}>
                  Inventory
                </button>
                <button className="link" onClick={() => route("reports")}>
                  Reports
                </button>
              </>
            )}
            <button className="link" onClick={reload}>
              Refresh
            </button>
          </div>
        </>
      )}
      {error && <div role="alert">{error}</div>}
      {message && <div role="status">{message}</div>}
      {team && !target && (
        <>
          <div className="tabs">
            {[
              "All",
              "Review",
              "Overdue",
              "Visits",
              "Duplicates",
              "Unattributed",
            ].map((f) => (
              <button
                key={f}
                aria-pressed={filter === f}
                onClick={() => {
                  choose(f);
                  go(0);
                }}
              >
                {f}
              </button>
            ))}
          </div>
          <div className="queue">
            {!team.rows.length && <p>No enquiries in this queue.</p>}
            {team.rows.map((l) => (
              <button
                key={l.id}
                className="board"
                onClick={() => route("leads/" + l.id)}
              >
                <strong>
                  {l.name} · {l.code}
                </strong>
                <span>
                  {l.ref} {l.test ? "· Test" : ""}
                </span>
                <span>
                  {l.decision || "Unreviewed"} · {l.stage}
                  {l.duplicate ? " · Possible duplicate" : ""}
                </span>
                <small>
                  {l.status || l.kind} ·{" "}
                  {l.starts
                    ? time(l.starts)
                    : l.preferred || l.task + " by " + time(l.due)}
                </small>
              </button>
            ))}
          </div>
          <div className="row">
            <button
              className="link"
              disabled={!page}
              onClick={() => go(page - 1)}
            >
              Previous
            </button>{" "}
            {page + 1}{" "}
            <button
              className="link"
              disabled={team.rows.length < 25}
              onClick={() => go(page + 1)}
            >
              Next
            </button>
          </div>
        </>
      )}
      {team && target && (
        <fieldset disabled={busy}>
          {lead && <LeadDetail team={team} lead={lead} save={save} />}
          {register && (
            <Inventory register={register} save={save} demo={demo} />
          )}
          {summary && <Report summary={summary} />}
        </fieldset>
      )}
    </main>
  );
}

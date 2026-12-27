"use client";
import { useEffect, useState, useRef } from "react";
import {
  LayoutDashboard,
  UsersRound,
  Megaphone,
  ContactRound,
  ClipboardClock,
  CalendarDays,
  LandPlot,
  ChartNoAxesCombined,
  LogOut,
  ArrowUpRight,
  ChevronDown,
  Search as SearchIcon,
  Plus,
  RefreshCw,
  Menu,
  X,
  ArrowLeft,
  MapPin,
} from "lucide-react";
import { request } from "@/lib/client";
import { Brand } from "../explorer/Nav";
import Dialog from "../explorer/Dialog";
import { Login } from "./Login";
import { LeadDetail } from "./LeadDetail";
import Inventory, { type Register } from "./Inventory";
import Report, { type Summary } from "./Report";
import type { Lead, Save } from "./types";
import {
  initial,
  type Page,
  type Campaign,
  type Dashboard,
  type Section,
  type Search,
  type Go,
} from "../marketing/types";
import { Avatar } from "../marketing/common";
import Overview from "../marketing/Overview";
import { Directory, NewLead } from "../marketing/Directory";
import Campaigns, {
  CampaignDetails,
  CampaignForm,
} from "../marketing/Campaigns";
const navigation = [
  ["Overview", LayoutDashboard, false],
  ["Leads", UsersRound, false],
  ["Campaigns", Megaphone, true],
  ["Audience", ContactRound, true],
  ["Follow-ups", ClipboardClock, false],
  ["Visits", CalendarDays, false],
  ["Inventory", LandPlot, true],
  ["Reports", ChartNoAxesCombined, true],
] as const;
type Modal = "lead" | "campaign" | "detail" | "edit";
export default function Inbox({
  demo,
  personal,
  workspaceLink,
}: {
  demo: boolean;
  personal: boolean;
  workspaceLink: boolean;
}) {
  const [data, load] = useState<Dashboard>();
  const [login, sign] = useState(false),
    [error, warn] = useState(""),
    [message, notify] = useState("");
  const [section, select] = useState<Section>("Overview"),
    [menu, toggle] = useState(false);
  const [browse, change] = useState<Search>(initial),
    [page, show] = useState<Page>();
  const [id, choose] = useState(""),
    [lead, showLead] = useState<Lead>();
  const [register, inventory] = useState<Register>(),
    [summary, report] = useState<Summary>();
  const [modal, dialog] = useState<Modal>(),
    [campaignId, focus] = useState("");
  const [range, period] = useState(30),
    [refresh, inc] = useState(0),
    [busy, lock] = useState(false);
  const [updated, synced] = useState(""),
    [disconnected, offline] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const campaign = data?.campaigns.find((c) => c.id === campaignId);
  const reload = () => {
    inc((n) => n + 1);
    warn("");
  };
  const directory = ["Leads", "Follow-ups", "Audience", "Visits"].includes(
    section,
  );
  function fail(e: unknown) {
    const msg = (e as Error).message;
    if (msg.startsWith("Sign in")) {
      sign(true);
      load(undefined);
      choose("");
      showLead(undefined);
      dialog(undefined);
      select("Overview");
      show(undefined);
      change(initial);
      inventory(undefined);
      report(undefined);
      notify("");
    } else warn(msg);
  }
  const auto = !!data && !id && !modal && !busy && section !== "Inventory";
  useEffect(() => {
    if (!auto) return;
    const check = () => {
      if (!document.hidden) inc((n) => n + 1);
    };
    const timer = setInterval(check, 15000);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("online", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("online", check);
    };
  }, [auto]);
  useEffect(() => {
    let stale = false;
    request<Dashboard>("staff/marketing?days=" + range)
      .then((r) => {
        if (!stale) {
          synced(
            new Date().toLocaleTimeString("en-GB", {
              timeZone: "Africa/Nairobi",
            }),
          );
          offline(false);
          load(r);
          sign(false);
        }
      })
      .catch((e) => {
        if (stale) return;
        if (data && !(e as Error).message.startsWith("Sign in")) offline(true);
        else fail(e);
      });
    return () => {
      stale = true;
    };
  }, [range, refresh]);
  useEffect(() => {
    if (!data) return;
    let stale = false;
    async function read() {
      if (id) {
        const r = await request<Lead>("staff/leads/" + id);
        if (!stale) showLead(r);
      } else if (section === "Inventory") {
        const r = await request<Register>("staff/plots");
        if (!stale) inventory(r);
      } else if (section === "Reports") {
        const r = await request<Summary>("staff/reports");
        if (!stale) report(r);
      } else if (directory) {
        const r = await request<Page>("staff/search", browse);
        if (!stale) show(r);
      }
    }
    const delay = setTimeout(
      () =>
        read().catch((e) => {
          if (!stale) fail(e);
        }),
      browse.query && !id ? 200 : 0,
    );
    return () => {
      stale = true;
      clearTimeout(delay);
    };
  }, [data, id, section, directory, browse]);
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => notify(""), 3800);
    return () => clearTimeout(t);
  }, [message]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        e.key === "/" &&
        !modal &&
        !["INPUT", "SELECT", "TEXTAREA"].includes(
          document.activeElement?.tagName || "",
        )
      ) {
        e.preventDefault();
        input.current?.focus();
      }
      if (e.key === "Escape") toggle(false);
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [modal]);
  function close() {
    dialog(undefined);
    warn("");
  }
  function view(next: string) {
    choose(next);
    showLead(undefined);
    warn("");
    window.scrollTo(0, 0);
  }
  const go: Go = (s, extra) => {
    toggle(false);
    close();
    select(s);
    view("");
    show(undefined);
    notify("");
    change({
      ...initial,
      filter:
        s === "Follow-ups" || s === "Audience" || s === "Visits" ? s : "All",
      ...extra,
    });
  };
  function openCampaign(c: Campaign) {
    focus(c.id);
    dialog("detail");
  }
  async function mutate(run: () => Promise<void>) {
    if (busy) return;
    lock(true);
    warn("");
    notify("");
    try {
      await run();
      reload();
    } catch (e) {
      fail(e);
    } finally {
      lock(false);
    }
  }
  const save: Save = (path, b, method = "POST") =>
    mutate(async () => {
      await request("staff/" + path, b, method);
      notify("Saved");
    });
  function submit(b: object) {
    mutate(async () => {
      if (modal === "lead") {
        const r = await request<{ ref: string }>("staff/manual", b);
        go("Leads", { query: r.ref });
        notify("Lead saved · " + r.ref);
      } else {
        const edit = modal === "edit";
        const r = await request<{ id: string }>(
          "staff/campaigns" + (edit ? "/" + campaignId : ""),
          b,
          edit ? "PATCH" : "POST",
        );
        focus(r.id);
        dialog("detail");
        notify(edit ? "Campaign saved" : "Campaign created");
      }
    });
  }
  if (!data)
    return (
      <div className="m-auth">
        <div>
          <Brand />
          {login ? (
            <Login
              demo={demo}
              personal={personal}
              workspaceLink={workspaceLink}
              refresh={reload}
            />
          ) : error ? (
            <div role="alert">
              {error}
              <button onClick={reload}> Retry</button>
            </div>
          ) : (
            <p>Opening staff workspace…</p>
          )}
          <a href="/">← Return to villa explorer</a>
        </div>
        <div className="m-auth-photo">
          <span>Kuruwitu, Vipingo</span>
        </div>
      </div>
    );
  const manager = data.me.manager;
  const heading = id
    ? "Lead details"
    : section === "Overview"
      ? "Marketing overview"
      : section;
  return (
    <div className="crm">
      {menu && (
        <button
          className="m-shade"
          aria-label="Close navigation"
          onClick={() => toggle(false)}
        />
      )}
      <aside className={"m-side " + (menu ? "shown" : "")}>
        <div className="m-row">
          <Brand />
          <button
            className="m-toggle"
            aria-label="Close menu"
            onClick={() => toggle(false)}
          >
            <X />
          </button>
        </div>
        <div className="m-site">
          <MapPin size={15} />
          {data.me.development === "vipingo"
            ? "Kuruwitu, Vipingo"
            : data.me.development}
        </div>
        <div className="m-links" role="navigation" aria-label="CRM">
          {navigation.map(([s, Icon, restricted]) =>
            restricted && !manager ? null : (
              <div key={s}>
                {(s === "Overview" || s === "Follow-ups") && (
                  <small>{s === "Overview" ? "Marketing" : "Operations"}</small>
                )}
                <button
                  aria-current={section === s ? "page" : undefined}
                  onClick={() => go(s)}
                >
                  <Icon size={19} />
                  {s}
                  {s === "Follow-ups" && data.overdue > 0 && (
                    <span aria-label={data.overdue + " overdue"}>
                      {data.overdue}
                    </span>
                  )}
                </button>
              </div>
            ),
          )}
        </div>
        <div className="m-sidefoot">
          {workspaceLink && (
            <a href="http://127.0.0.1:3001/staff">
              Private CRM <ArrowUpRight size={17} />
            </a>
          )}
          <a href="/" target="_blank" rel="noreferrer">
            Villa explorer <ArrowUpRight size={17} />
          </a>
          <button
            onClick={async () => {
              try {
                await request("staff/session", {}, "DELETE");
                location.replace("/staff");
              } catch (e) {
                fail(e);
              }
            }}
          >
            <LogOut size={17} /> Sign out
          </button>
        </div>
      </aside>
      <div className="m-shell">
        <div className="m-top">
          <button
            className="m-toggle"
            aria-label="Open menu"
            aria-expanded={menu}
            onClick={() => toggle(true)}
          >
            <Menu />
          </button>
          <div className="m-find">
            <SearchIcon size={18} />
            <input
              aria-label="Search leads"
              type="search"
              autoComplete="off"
              ref={input}
              maxLength={100}
              placeholder="Search leads or plots"
              value={browse.query}
              onChange={(e) => {
                if (!directory || id) go("Leads", { query: e.target.value });
                else change({ ...browse, query: e.target.value, page: 0 });
              }}
            />
            <kbd>/</kbd>
          </div>
          <div className="m-account">
            <span
              className={"m-sync" + (disconnected ? " disconnected" : "")}
              title="Last dashboard update in Nairobi"
            >
              {disconnected
                ? "Reconnecting"
                : auto
                  ? "Updated " + updated
                  : "Auto-refresh paused"}
            </span>
            {personal && <span className="m-private">Private · Local</span>}
            {demo && <span className="m-sandbox">Sandbox</span>}
            <button title="Refresh" aria-label="Refresh" onClick={reload}>
              <RefreshCw size={17} />
            </button>
            <Avatar name={data.me.name} />
            <span>
              <b>{data.me.name}</b>
              <small>{data.me.role}</small>
            </span>
          </div>
        </div>
        <main className="m-main">
          {id && (
            <button className="m-more" onClick={() => view("")}>
              <ArrowLeft size={17} />
              Back to {section.toLowerCase()}
            </button>
          )}
          <div className="m-row m-head">
            <h1>{heading}</h1>
            <div className="row">
              {!id && section === "Overview" && (
                <div className="m-select">
                  <CalendarDays size={17} />
                  <select
                    aria-label="Reporting period"
                    value={range}
                    onChange={(e) => period(+e.target.value)}
                  >
                    {[7, 30, 90].map((d) => (
                      <option value={d} key={d}>
                        Last {d} days
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={15} />
                </div>
              )}
              {!id && manager && section === "Campaigns" && (
                <button
                  className="m-primary"
                  onClick={() => dialog("campaign")}
                >
                  <Plus size={17} />
                  New campaign
                </button>
              )}
              {!id &&
                manager &&
                data.me.development === "vipingo" &&
                ["Overview", "Leads", "Visits"].includes(section) && (
                  <button className="m-primary" onClick={() => dialog("lead")}>
                    <Plus size={17} />
                    Add lead
                  </button>
                )}
            </div>
          </div>
          {disconnected && (
            <div role="alert">
              Dashboard updates interrupted. Showing saved results from{" "}
              {updated}. <button onClick={reload}>Retry</button>
            </div>
          )}
          {message && !modal && (
            <div className="m-toast" role="status">
              {message}
            </div>
          )}
          {error && !modal && <div role="alert">{error}</div>}
          {id ? (
            <fieldset disabled={busy} className="staff">
              {lead ? (
                <LeadDetail
                  team={data}
                  lead={lead}
                  save={save}
                  campaigns={data.campaigns}
                />
              ) : (
                !error && "Loading lead…"
              )}
            </fieldset>
          ) : section === "Overview" ? (
            <Overview data={data} go={go} view={view} />
          ) : section === "Campaigns" ? (
            <Campaigns data={data} open={openCampaign} />
          ) : directory ? (
            <Directory
              save={save}
              section={section}
              data={data}
              page={page}
              browse={browse}
              change={change}
              view={view}
            />
          ) : (
            <fieldset className="staff" disabled={busy}>
              {section === "Inventory" && register && (
                <Inventory demo={demo} register={register} save={save} />
              )}
              {section === "Reports" && summary && (
                <Report
                  summary={summary}
                  demo={demo}
                  campaigns={data.campaigns}
                />
              )}
            </fieldset>
          )}
          <small className="m-foot">
            {demo
              ? "Synthetic data · "
              : personal
                ? "Private workspace · Local storage · "
                : ""}
            Times shown in Nairobi ·{" "}
            {section === "Overview"
              ? "Site visits include confirmed and attended bookings. Recent leads and follow-ups cover all dates."
              : "Kilua Homes CRM"}
          </small>
        </main>
      </div>
      {modal && (
        <Dialog
          wide={false}
          title={
            modal === "lead"
              ? "Add lead"
              : modal === "campaign"
                ? "New campaign"
                : modal === "edit"
                  ? "Edit campaign"
                  : campaign?.name || "Campaign"
          }
          close={() => {
            if (!busy) close();
          }}
        >
          <fieldset disabled={busy}>
            {error && <div role="alert">{error}</div>}
            {modal === "lead" ? (
              <NewLead demo={demo} data={data} submit={submit} />
            ) : modal === "detail" ? (
              campaign ? (
                <CampaignDetails
                  c={campaign}
                  go={go}
                  edit={() => dialog("edit")}
                />
              ) : (
                <p className="m-empty">Loading campaign…</p>
              )
            ) : (
              <CampaignForm
                campaign={modal === "edit" ? campaign : undefined}
                data={data}
                submit={submit}
              />
            )}
          </fieldset>
        </Dialog>
      )}
    </div>
  );
}

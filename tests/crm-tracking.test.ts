import test, { type TestContext } from "node:test";
import assert from "node:assert/strict";
import { trackingURL, type Campaign } from "../src/features/marketing/types";
import { tracking } from "../src/lib/client";

const campaign: Campaign = {
  id: crypto.randomUUID(),
  tag: "open-weekend",
  name: "Internal name",
  channel: "Instagram",
  medium: "paid-social",
  state: "Active",
  budget: 20000,
  spent: 4300,
  plot: "L05",
  representative: "internal-id",
  referral: "daniel",
  copy: "Internal copy",
  version: 1,
  leads: 0,
  qualified: 0,
  attended: 0,
  sales: 0,
  opted: 0,
  outreach: 0,
};
function link(fields: Partial<Campaign> = {}) {
  return new URL(
    trackingURL(
      { ...campaign, ...fields },
      "https://kilua.example/staff?session=private#old",
    ),
  );
}
function tab(t: TestContext) {
  const store = new Map<string, string>();
  const address = { search: "" };
  const storage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => store.set(k, v),
  };
  for (const [key, value] of Object.entries({
    location: address,
    sessionStorage: storage,
  })) {
    const before = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value });
    t.after(() => {
      if (before) Object.defineProperty(globalThis, key, before);
      else Reflect.deleteProperty(globalThis, key);
    });
  }
  return (query: string) => {
    address.search = query;
    return tracking();
  };
}

test("Send campaign visitors to the public explorer without staff query data", () => {
  const url = link();
  assert.equal(url.origin, "https://kilua.example");
  assert.equal(url.pathname, "/");
  assert.equal(url.searchParams.has("session"), false);
});

test("Limit public attribution fields to the campaign and referral contract", () => {
  assert.deepEqual(Object.fromEntries(link().searchParams), {
    utm_source: "instagram",
    utm_medium: "paid-social",
    utm_campaign: "open-weekend",
    ref: "daniel",
  });
});

test("Route overview campaigns without an inherited villa fragment", () => {
  assert.equal(link({ plot: null }).hash, "");
});

test("Keep uncredited links free of placeholder referral codes", () => {
  assert.equal(
    link({ referral: null, representative: null }).searchParams.has("ref"),
    false,
  );
});

test("Encode spaces in referral codes without changing their tracked value", (t) => {
  const visit = tab(t);
  const url = link({ referral: "coast team" });
  assert.equal(visit(url.search).first.ref, "coast team");
});

test("Start an untagged visit with empty first and last attribution", (t) => {
  const visit = tab(t);
  assert.deepEqual(visit(""), { first: {}, last: {} });
});

test("Let the first tagged visit follow an untracked page view", (t) => {
  const visit = tab(t);
  visit("?preview=true");
  const source = visit("?utm_source=google");
  assert.deepEqual(source, {
    first: { utm_source: "google" },
    last: { utm_source: "google" },
  });
});

test("Retain original credit when a second campaign reaches the same tab", (t) => {
  const visit = tab(t);
  visit("?ref=first&utm_campaign=arrival");
  assert.deepEqual(visit("?ref=second&utm_campaign=return"), {
    first: { ref: "first", utm_campaign: "arrival" },
    last: { ref: "second", utm_campaign: "return" },
  });
});

test("Preserve the last campaign across untagged villa navigation", (t) => {
  const visit = tab(t);
  visit("?utm_source=google");
  const prior = visit("?utm_source=instagram");
  assert.deepEqual(visit("?plot=L05"), prior);
});

test("Exclude unrelated personal fields from client attribution", (t) => {
  const visit = tab(t);
  const result = visit(
    "?name=Example&phone=000&message=note&utm_medium=offline",
  );
  assert.deepEqual(result.last, { utm_medium: "offline" });
});

test("Discard malformed campaign tags while keeping valid source fields", (t) => {
  const visit = tab(t);
  const query = new URLSearchParams({
    utm_campaign: "a".repeat(81),
    ref: "bad/code",
    utm_source: "paid-social",
  });
  assert.deepEqual(visit(query.toString()).first, {
    utm_source: "paid-social",
  });
});

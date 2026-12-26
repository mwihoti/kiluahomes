import assert from "node:assert/strict";
import { visit } from "../src/lib/server/visits";
import { scenario } from "./crm-fixture";

function booking(status: string, version = 1) {
  return {
    status,
    version,
    starts: new Date(Date.now() + 2 * 86400000).toISOString(),
    note: "Phone confirmation",
  };
}

scenario(
  "Require coordinator access to propose a tour",
  async ({ sql, actor, rep, a }) => {
    await assert.rejects(
      visit(sql, await actor(rep), a.id, booking("proposed"), false),
      { status: 403 },
    );
  },
);

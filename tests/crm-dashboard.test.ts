import assert from "node:assert/strict";
import { dashboard } from "../src/lib/server/marketing";
import { localDay } from "../src/lib/types";
import { scenario } from "./crm-fixture";

scenario(
  "Reject unsupported reporting windows before aggregation",
  async ({ sql, me }) => {
    await assert.rejects(dashboard(sql, me, 14), { status: 422 });
  },
);
scenario(
  "Separate the current week from the preceding seven days",
  async ({ sql, me }) => {
    const report = await dashboard(sql, me, 7);
    assert.deepEqual(report.current, {
      leads: 3,
      qualified: 1,
      visits: 1,
      sales: 0,
    });
    assert.deepEqual(report.previous, {
      leads: 1,
      qualified: 1,
      visits: 0,
      sales: 1,
    });
  },
);

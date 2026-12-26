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

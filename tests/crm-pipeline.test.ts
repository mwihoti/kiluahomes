import assert from "node:assert/strict";
import { scenario } from "./crm-fixture";
import { dashboard, prospects } from "../src/lib/server/marketing";
import { report } from "../src/lib/server/report";
import { initial } from "../src/features/marketing/types";

scenario(
  "Pipeline totals match each visible stage directory",
  async ({ sql, me, actor, rep }) => {
    for (const user of [me, await actor(rep)]) {
      await actor(user.id);
      const { pipeline } = await dashboard(sql, user, 7);
      assert.equal(
        pipeline.reduce((n, x) => n + x.count, 0),
        user.manager ? 4 : 1,
      );
      for (const item of pipeline) {
        const page = await prospects(sql, user, {
          ...initial,
          stage: item.stage,
        });
        assert.equal(item.count, page.total);
      }
    }
  },
);
scenario(
  "Weekly reports count only the active cohort and match the seven-day dashboard",
  async ({ sql, me }) => {
    const result = await report(sql, me, false);
    assert.ok(!(result instanceof Response));
    const { current } = await dashboard(sql, me, 7);
    assert.equal(
      result.campaigns.reduce((n, c) => n + c.receipts, 0),
      current.leads,
    );
    assert.equal(
      result.campaigns.find((c) => c.campaign === "open-day")?.receipts,
      2,
    );
  },
);

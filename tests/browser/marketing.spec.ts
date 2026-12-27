import { notice } from "../../src/lib/types";
import { test, expect, type Page } from "@playwright/test";
async function login(page: Page, user = "owner") {
  await page.goto("/staff");
  await page.getByLabel("Account").selectOption(user);
  await page.getByLabel("Password").fill(process.env.STAFF_PASSWORD!);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(
    page.getByRole("heading", { name: "Marketing overview" }),
  ).toBeVisible();
}
test("campaign → tracked villa → opt-in → outreach → suppression", async ({
  page,
}) => {
  test.setTimeout(90000);
  await login(page);
  const label = "Coast " + Date.now();
  const btn = (name: string) => page.getByRole("button", { name, exact: true });
  await page.getByLabel("Reporting period").selectOption("7");
  await page.getByLabel("Activity metric").selectOption("visits");
  await btn("Campaigns").click();
  await btn("New campaign").click();
  const form = page.getByRole("dialog");
  await form.getByLabel("Campaign name").fill(label);
  await form.getByLabel("Destination").selectOption("L05");
  await form.getByLabel("Referral credit").selectOption("daniel");
  await form.getByLabel("Status").selectOption("Active");
  await form.getByLabel("Budget").fill("27000");
  await form.getByLabel("Message draft").fill("Welcome to our open day.");
  await btn("Create campaign").click();
  const link = await form.getByLabel("Tracking link").inputValue();
  expect(new URL(link).hash).toBe("#L05");
  expect(new URL(link).searchParams.get("utm_source")).toBe("instagram");
  await page.goto(link);
  await btn("Enquire").click();
  await page.getByLabel("Full name").fill("Test Campaign");
  await page.getByLabel("Phone number").fill("0723123456");
  await page.getByLabel(/I agree/).check();
  await page.getByLabel(/Send occasional/).check();
  await btn("Request a visit").click();
  await expect(page.getByRole("status")).toContainText("awaiting confirmation");
  await page.goto("/staff");
  await btn("Campaigns").click();
  const card = page.getByRole("article").filter({ hasText: label });
  await card.getByRole("button", { name: "Manage campaign" }).click();
  await btn("Edit campaign").click();
  await form.getByLabel("Total spent").fill("1400");
  await btn("Save campaign").click();
  await expect(form.getByText("Cost per lead").first()).toContainText("1,400");
  await btn("1 opted in").click();
  await page
    .getByRole("button", { name: /Test Campaign/ })
    .first()
    .click();
  await page.getByLabel("Active campaign").selectOption({ label });
  await page
    .getByLabel("Outcome", { exact: true })
    .fill("Requested floor plan");
  await btn("Log outreach").click();
  await expect(page.getByText(/Requested floor plan/)).toBeVisible();
  await btn("Record opt-out").click();
  await btn("Confirm opt-out").click();
  await expect(page.getByText("Marketing withdrawn")).toBeVisible();
  await btn("Back to audience").click();
  await expect(page.getByText("No matching leads.")).toBeVisible();
});
test("manual lead capture and responsive directory", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page);
  await page.getByRole("button", { name: "Add lead" }).click();
  const form = page.getByRole("dialog");
  await form.getByLabel("Full name").fill("Example Walkin");
  await form.getByLabel("Phone number").fill("0722123456");
  await form.getByLabel("Villa & plot").selectOption("S05");
  await form.getByLabel(/received the notice/).check();
  await form.getByRole("button", { name: "Save lead" }).click();
  await expect(page.getByText("Example Walkin")).toBeVisible();
  await page.getByRole("button", { name: /Example Walkin/ }).click();
  await expect(page.getByText("Manual lead added")).toBeVisible();
  await page
    .getByRole("combobox", { name: "Stage", exact: true })
    .selectOption("qualified");
  await page.getByRole("button", { name: "Save follow-up" }).click();
  await expect(page.getByText("Stage · qualified")).toBeVisible();
  await page.getByRole("button", { name: "Back to leads" }).click();
  await expect(page.getByText("Qualified", { exact: true })).toBeVisible();
  for (const width of [340, 390, 520, 768, 1140]) {
    await page.setViewportSize({ width, height: 844 });
    expect(
      await page.evaluate(() => document.body.scrollWidth),
    ).toBeLessThanOrEqual(width);
  }
});
test("representatives only see a scoped directory", async ({ page }) => {
  await login(page, "daniel");
  await expect(page.getByRole("button", { name: "Campaigns" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Add lead" })).toHaveCount(0);
  await page.getByRole("button", { name: "Leads", exact: true }).click();
  await page.getByLabel("Search leads").fill("KH-DEMO-001");
  await expect(page.getByText("No matching leads.")).toBeVisible();
});
test("reload a saved audience segment and remove the filter", async ({
  page,
}) => {
  await login(page);
  const name = "Large pool " + Date.now();
  await page.getByRole("button", { name: "Audience", exact: true }).click();
  await page.getByRole("button", { name: "Filters" }).click();
  await page.getByLabel("Villa type").selectOption("L");
  await page.getByLabel("Segment name").fill(name);
  await page.getByRole("button", { name: "Save filters" }).click();
  await expect(page.getByLabel("My saved segments")).toContainText(name);
  await page.reload();
  await page.getByRole("button", { name: "Audience", exact: true }).click();
  await page.getByLabel("My saved segments").selectOption({ label: name });
  await expect(page.getByLabel("Villa type")).toHaveValue("L");
  await page.getByLabel("Delete segment").click();
  await page.getByRole("button", { name: "Delete filter only" }).click();
  await expect(page.getByLabel("My saved segments")).not.toContainText(name);
});
test("An incoming enquiry updates the open pipeline and stage directory", async ({
  page,
  request,
}) => {
  await login(page);
  const label = "Arrival " + Date.now();
  const result = await request.post("/api/public/enquiries", {
    headers: { origin: process.env.APP_URL! },
    data: {
      name: label,
      phone: "0712345678",
      notice,
      kind: "callback",
      code: "S05",
      key: crypto.randomUUID(),
      permission: true,
    },
  });
  expect(result.status()).toBe(201);
  await expect(
    page.getByRole("button", { name: new RegExp(label) }).first(),
  ).toBeVisible({ timeout: 30000 });
  await page.getByRole("button", { name: /Show \d+ new leads/ }).click();
  await expect(
    page.getByRole("heading", { name: "Leads", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: new RegExp(label) }).first(),
  ).toBeVisible();
  await expect(page.getByLabel("All stages")).toHaveValue("new");
});

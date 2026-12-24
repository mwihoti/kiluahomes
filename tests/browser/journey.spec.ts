import { test, expect } from "@playwright/test";
test.use({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
});
test("L05 through receipt and acknowledgement", async ({ page }) => {
  await page.goto("/?ref=daniel#L05");
  await expect(page.getByRole("dialog")).toContainText("Large Villa · L05");
  await page.getByRole("button", { name: "Enquire" }).click();
  await page.getByLabel("Full name").fill("Pilot Example");
  await page.getByLabel("Phone number").fill("0712345678");
  await page.getByLabel(/I agree/).check();
  let ref = "";
  await page.route(
    "**/api/public/enquiries",
    async (route) => {
      const saved = await route.fetch();
      ref = (await saved.json()).ref;
      await route.abort();
    },
    { times: 1 },
  );
  await page.getByRole("button", { name: "Request a visit" }).click();
  await page.getByRole("button", { name: "Retry request" }).click();
  await expect(page.getByRole("status")).toContainText("awaiting confirmation");
  expect(ref).toMatch(/^KH-/);
  await expect(page.getByRole("status")).toContainText(ref);
  await page.goto("/staff");
  await page.getByLabel("Password").fill(process.env.STAFF_PASSWORD!);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.getByText(ref, { exact: false }).first().click();
  await page.getByRole("button", { name: "Record decision" }).click();
  await expect(page.getByText("Owner · accept")).toBeVisible();
  await page.getByRole("button", { name: "Open menu" }).click();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
});

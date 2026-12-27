import { test, expect } from "@playwright/test";
test("overview and invalid links", async ({ page }) => {
  await page.goto("/#S99");
  await expect(
    page.getByText("That plot link is unavailable.", { exact: false }),
  ).toBeVisible();
  for (const [width, height] of [
    [340, 680],
    [390, 844],
    [520, 920],
    [844, 390],
    [1366, 768],
  ]) {
    await page.setViewportSize({ width, height });
    expect(
      await page.evaluate(() => document.body.scrollWidth),
    ).toBeLessThanOrEqual(width);
  }
  await page.goto("/#S01");
  await page.reload();
  await page.getByRole("button", { name: "Enquire" }).click();
  await expect(
    page.getByText("Request alternatives", { exact: true }),
  ).toBeVisible();
});
test("plot belongs to list, calculator and share URL", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Explore estate plan" }).click();
  await page.getByRole("button", { name: "List", exact: true }).click();
  await page.getByRole("button", { name: /L05/ }).first().click();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Payment calculator" }).click();
  await expect(page.getByRole("dialog")).toContainText("KSh 13,500,000");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Share", exact: true }).click();
  await expect(page.getByRole("textbox")).toHaveValue(/#L05$/);
});
test("walkthrough and all exterior cameras", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "360° walkthrough" }).click();
  if (process.env.NEXT_PUBLIC_LOCAL_MEDIA === "true") {
    await page.getByLabel("Previous stop").click();
    await expect(page.getByRole("dialog")).toContainText("12 / 12");
    await page.getByLabel("Next stop").click();
    await expect(page.getByRole("dialog")).toContainText("1 / 12");
    await page.getByText("3D exterior").click();
  }
  await expect(page.locator("canvas")).toBeVisible();
  await expect(page.locator(".fallback")).toHaveCount(0, { timeout: 12000 });
  await expect(page.getByLabel("Camera view")).toHaveValue("Front");
  await page.getByRole("button", { name: "Open gate" }).click();
  await expect(page.getByRole("button", { name: "Close gate" })).toBeVisible();
  if (process.env.NEXT_PUBLIC_LOCAL_MEDIA === "true") {
    await page.getByRole("button", { name: "Site photos" }).click();
    await expect(page.locator(".site-reference")).toHaveAttribute(
      "src",
      "/assets/14.webp",
    );
    await page.getByRole("button", { name: "House front" }).click();
    await expect(page.locator(".site-reference")).toHaveAttribute(
      "src",
      "/assets/9.webp",
    );
    await page.getByRole("button", { name: "Back to 3D" }).click();
  }
  await page.getByLabel("Full screen").click();
  for (const value of [
    "Entrance",
    "Front",
    "Garden",
    "Rear",
    "Above",
    "Poolside",
  ])
    await page.getByLabel("Camera view").selectOption(value);
  await page.getByRole("button", { name: "Spin" }).click();
  await page.getByRole("button", { name: "Reset" }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByLabel("Full screen")).toBeFocused();
});
test("anonymous and cross-origin requests fail closed", async ({ request }) => {
  expect((await request.get("/api/staff/leads")).status()).toBe(401);
  expect(
    (
      await request.post("/api/public/enquiries", {
        data: {},
        headers: { origin: "https://example.invalid" },
      })
    ).status(),
  ).toBe(403);
  expect(
    (await request.post("/api/webhooks/email", { data: {} })).status(),
  ).toBe(401);
});
test("twenty viewer switches release the canvas", async ({ page }) => {
  test.setTimeout(120000);
  await page.goto("/");
  for (let i = 0; i < 20; i++) {
    await page.getByRole("button", { name: "360° walkthrough" }).click();
    await page.getByText("3D exterior").click();
    await expect(page.locator("canvas")).toBeVisible();
    await expect(page.locator(".fallback")).toHaveCount(0, { timeout: 12000 });
    await page.getByLabel("Close", { exact: true }).click();
    await page.getByRole("button", { name: "Explore estate plan" }).click();
    await expect(page.locator("canvas")).toHaveCount(0);
    await page.getByLabel("Close", { exact: true }).click();
  }
});

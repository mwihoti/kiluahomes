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
  await expect(page.getByRole("dialog")).toContainText("KSh 16,800,000");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Share", exact: true }).click();
  await expect(page.getByRole("textbox")).toHaveValue(/#L05$/);
});
test("walkthrough and all exterior cameras", async ({ page }) => {
  const textures = new Set<string>();
  page.on("response", (response) => {
    const path = new URL(response.url()).pathname;
    if (
      path.startsWith("/coast/") &&
      response.ok() &&
      response.headers()["content-type"]?.includes("image/webp")
    )
      textures.add(path);
  });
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
  await expect
    .poll(() => Array.from(textures).sort(), { timeout: 12000 })
    .toEqual(
      ["garden-sky", "grass", "lime", "palm", "sand", "shrub", "teak"].map(
        (name) => "/coast/" + name + ".webp",
      ),
    );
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
  for (const value of ["Entrance", "Front", "Garden", "Rear", "Above"])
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

for (const touch of [false, true]) {
  test(
    (touch ? "Tap" : "Click") +
      " the front door and explore each room to the rooftop",
    async ({ browser }) => {
      test.setTimeout(100000);
      const page = await browser.newPage({
        baseURL: process.env.APP_URL,
        reducedMotion: "reduce",
        hasTouch: touch,
        viewport: touch
          ? { width: 390, height: 844 }
          : { width: 1280, height: 860 },
      });
      try {
        await page.goto("/");
        await page.getByRole("button", { name: "360° walkthrough" }).click();
        await page.getByText("3D exterior").click();
        const canvas = page.locator("canvas");
        const button = (name: string) =>
          page.getByRole("button", { name, exact: true });
        await expect(button("Enter villa")).toBeEnabled({ timeout: 15000 });
        await canvas.scrollIntoViewIfNeeded();
        const rect = (await canvas.boundingBox())!;
        const x = rect.x + rect.width / 2,
          y = rect.y + rect.height * 0.535;
        if (touch) await page.touchscreen.tap(x, y);
        else await page.mouse.click(x, y);
        await expect(canvas).toHaveAttribute("data-room", "Living room", {
          timeout: 15000,
        });
        if (process.env.NEXT_PUBLIC_LOCAL_MEDIA === "true") {
          await button("Site photo").click();
          await expect(page.locator(".site-reference")).toHaveAttribute(
            "src",
            "/assets/10.webp",
          );
          await button("Back to 3D").click();
        }
        for (const room of [
          "Kitchen",
          "Covered laundry",
          "Wash station",
          "Staircase",
          "Twin bedroom",
          "Twin wardrobe",
          "Twin en suite",
          "Upper walkway",
          "Guest bedroom",
          "Guest wardrobe",
          "Guest en suite",
          "Main bedroom",
          "Main en suite",
          "Main wardrobe",
          "Balcony",
          "Rooftop",
        ]) {
          await button("Next room").click();
          await expect(canvas).toHaveAttribute("data-room", room);
          if (
            process.env.NEXT_PUBLIC_LOCAL_MEDIA === "true" &&
            (room === "Covered laundry" || room === "Balcony")
          ) {
            await button("Site photo").click();
            await expect(page.locator(".site-reference")).toHaveAttribute(
              "src",
              room === "Balcony" ? "/assets/11.webp" : "/assets/12.webp",
            );
            await button("Back to 3D").click();
          }
          if (room.endsWith("bedroom"))
            await expect(button("Site photo")).toHaveCount(0);
        }
        await expect(button("Next room")).toBeDisabled();
        await button("Outside").click();
        await expect(page.getByLabel("Camera view")).toHaveValue("Front");
        await button("Enter villa").click();
        await expect(canvas).toHaveAttribute("data-room", "Living room");
      } finally {
        await page.close();
      }
    },
  );
}

test("both villa options and the site have a 3D view", async ({ page }) => {
  // The original clip is remote and loads only on request.
  let clips = 0;
  await page.route("**/*.mp4", (route) => {
    clips++;
    return route.abort();
  });
  await page.goto("/");
  for (const [option, name, pool] of [
    ["Option 1 in 3D", "Vipingo 3 Bedroom Home", 0],
    ["Option 2 in 3D", "Large Villa in Kuruwitu", 1],
  ] as const) {
    await page.getByRole("button", { name: option }).click();
    await expect(page.locator(".fallback")).toHaveCount(0, { timeout: 12000 });
    await expect(page.locator(".model .caption")).toContainText(name);
    await expect(
      page.getByLabel("Camera view").getByRole("option", { name: "Poolside" }),
    ).toHaveCount(pool);
    if (pool) await page.getByLabel("Camera view").selectOption("Poolside");
    else await page.getByLabel("Close", { exact: true }).click();
  }
  await page.getByRole("button", { name: "Site in 3D" }).click();
  await expect(page.locator(".fallback")).toHaveCount(0, { timeout: 12000 });
  const canvas = page.getByLabel("3D model of the villa under construction");
  await page.getByRole("button", { name: "Play route" }).click();
  await expect
    .poll(async () => Number(await canvas.getAttribute("data-time")), {
      timeout: 12000,
    })
    .toBeGreaterThan(0.4);
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await expect(canvas).toHaveAttribute("data-playing", "false");
  await page.getByRole("button", { name: "Orbit site" }).click();
  await expect(
    page.getByRole("button", { name: "Orbit site" }),
  ).toHaveAttribute("aria-pressed", "true");
  expect(clips).toBe(0);
  await page.getByLabel("Position in the video").fill("9.5");
  await expect(canvas).toHaveAttribute("data-time", "9.5");
  await page.getByRole("button", { name: "Compare with video" }).click();
  await expect(
    page.getByRole("link", { name: "Watch the original video" }),
  ).toBeVisible();
  await expect(canvas).toBeVisible();
});

test("price steps lead to the chosen plot and its terms", async ({ page }) => {
  await page.goto("/");
  const cards = page.locator(".villaCard");
  await expect(cards.nth(0)).toContainText("KSh 9.5M");
  await expect(cards.nth(0)).toContainText("16 left · 4 sold");
  await expect(cards.nth(1)).toContainText("KSh 13.5M");
  await expect(cards.nth(1)).toContainText("12 left · 2 sold");
  await page.getByRole("button", { name: "All prices" }).click();
  const standard = page.getByRole("region", { name: "Standard Villa prices" });
  await expect(standard.locator(".step")).toHaveCount(3);
  await expect(standard.locator(".step.current")).toContainText("KSh 9.5M");
  await expect(standard.getByRole("table")).toContainText("KSh 1,425,000");
  await expect(
    standard.getByRole("button", { name: "S04 Sold" }),
  ).toBeDisabled();
  await page.setViewportSize({ width: 340, height: 680 });
  expect(
    await page
      .getByRole("dialog")
      .evaluate((el) => el.scrollWidth - el.clientWidth),
  ).toBeLessThanOrEqual(0);
  await page.getByRole("button", { name: "L03 Available" }).click();
  await expect(page.getByRole("dialog")).toContainText("KSh 13,500,000");
});

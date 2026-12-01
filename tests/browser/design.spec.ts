import { test, expect } from "@playwright/test";

test("removing one filter preserves the others and resets pagination", async ({ page }) => {
  await page.goto("/search?q=corgi&difficulty=Easy&style=Portrait&page=2");
  await page.getByRole("link", { name: "Remove difficulty filter: Easy" }).click();
  await expect(page).toHaveURL(/\/search\?q=corgi&style=Portrait$/);
  const url = new URL(page.url());
  expect(url.searchParams.get("q")).toBe("corgi");
  expect(url.searchParams.get("style")).toBe("Portrait");
  expect(url.searchParams.has("difficulty")).toBe(false);
  expect(url.searchParams.has("page")).toBe(false);
  await expect(page.locator(".art-card")).toHaveCount(1);
  await expect(page.getByRole("searchbox")).toHaveValue("corgi");
  await expect(page.getByRole("combobox", { name: "Difficulty", exact: true })).toHaveValue("");
  await expect(page.getByRole("combobox", { name: "Style", exact: true })).toHaveValue("Portrait");
});

test("download failures can be retried and size changes clear old feedback", async ({ page }) => {
  await page.goto("/search?difficulty=Easy");
  await page.locator(".art-link").first().click();
  await page.route("**/api/downloads/**", (route) =>
    route.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({ error: "Please try again later." }),
    }),
  );
  await page.getByRole("button", { name: "Download coloring page PDF" }).click();
  await expect(page.locator(".download-actions").getByRole("alert")).toContainText(
    "Please try again later",
  );
  await expect(page.getByRole("button", { name: "Download coloring page PDF" })).toBeEnabled();
  await page.unroute("**/api/downloads/**");
  await page.getByRole("radio", { name: /A4/ }).check();
  await expect(page.locator(".download-actions").getByRole("alert")).toHaveCount(0);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download coloring page PDF" }).click();
  expect((await download).suggestedFilename()).toContain("a4-colormyidol.pdf");
  await expect(page.getByRole("status")).toContainText("Your A4 PDF is ready");
  await page.getByRole("radio", { name: /US Letter/ }).check();
  await expect(page.getByRole("status")).toBeEmpty();
});

test("mobile menu closes on Escape and navigation, with no narrow-screen overflow", async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "Mobile navigation only");
  await page.goto("/");
  const menu = page.locator(".mobile-menu");
  await menu.locator("summary").click();
  await expect(menu).toHaveAttribute("open", "");
  await page.keyboard.press("Escape");
  await expect(menu).not.toHaveAttribute("open", "");
  await expect(menu.locator("summary")).toBeFocused();
  await menu.locator("summary").click();
  await page
    .getByRole("navigation", { name: "Mobile navigation" })
    .getByRole("link", { name: "Coloring pages" })
    .click();
  await expect(page).toHaveURL(/\/search$/);
  await expect(menu).not.toHaveAttribute("open", "");
  for (const route of ["/", "/search?difficulty=Easy&style=Portrait", "/collections/pets"]) {
    expect((await page.goto(route))?.status()).toBe(200);
    await page.setViewportSize({ width: 320, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  }
});

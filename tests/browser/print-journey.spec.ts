import { expect, test } from "@playwright/test";
import { readFile, writeFile } from "node:fs/promises";

test("empty gallery leads to the photo workspace and never offers a filter reset", async ({
  page,
}) => {
  const path = ".data/studio/catalog.json";
  const original = await readFile(path, "utf8");
  try {
    await writeFile(path, JSON.stringify({ pages: [], collections: [] }));
    for (const route of ["/", "/search", "/search?q=corgi"]) {
      await page.goto(route);
      await expect(page.getByRole("heading", { name: /waiting for its first page/ })).toBeVisible();
      const empty = page.locator(".empty-state");
      await expect(empty.getByRole("link")).toHaveCount(1);
      await empty.getByRole("link").click();
      await expect(page).toHaveURL(/\/#upload$/);
      await expect(page.getByRole("heading", { name: /Turn a photo/ })).toBeInViewport();
    }
  } finally {
    await writeFile(path, original);
  }
});

test("a card carries its version into the PDF and print view", async ({ page }) => {
  await page.goto("/search?q=corgi");
  const card = page.locator(".art-card").first();
  await card.getByRole("button", { name: "Original image" }).focus();
  await page.keyboard.press("Space");
  await card.locator(".card-copy").click();
  await expect(
    page.locator(".detail-preview").getByRole("button", { name: "Original image", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  const preview = page.locator(".detail-preview");
  await preview.getByRole("radio", { name: /A4/ }).check();
  const file = page.waitForEvent("download");
  await preview.getByRole("button", { name: "Download original image PDF" }).click();
  expect((await file).suggestedFilename()).toMatch(/original-a4/);
  await expect(preview.getByRole("status")).toContainText("original image");
  await preview.getByRole("button", { name: "Colored version", exact: true }).click();
  await expect(preview.getByRole("status")).toBeEmpty();
  const print = await preview.getByRole("link", { name: /Print/ }).getAttribute("href");
  await page.route("**/api/downloads/**", (r) => r.fulfill({ status: 503 }));
  await page.goto(print!);
  await expect(page.getByText(/Colored version · A4/)).toBeVisible();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("could not be loaded");
  await page.unroute("**/api/downloads/**");
  await page.getByRole("button", { name: "Retry PDF" }).click();
  await expect(page.locator("iframe")).toHaveAttribute("title", "Colored version PDF preview");
});

test("collection breadcrumbs, account and operator entrance reflow at key widths", async ({
  page,
}) => {
  test.slow();
  for (const width of [320, 375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    for (const route of [
      "/",
      "/collections/babies",
      "/collections/pets",
      "/coloring-pages/bandana-corgi",
      "/account",
      "/admin",
    ]) {
      expect((await page.goto(route))?.status()).toBe(200);
      if (route.startsWith("/collections")) {
        const category = route.endsWith("pets") ? "Pets" : "Babies";
        await expect(
          page
            .getByRole("navigation", { name: "Breadcrumb" })
            .getByRole("link", { name: category, exact: true }),
        ).toHaveAttribute("href", "/search?category=" + category.toLowerCase());
      }
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        route + " at " + width,
      ).toBe(true);
    }
  }
});

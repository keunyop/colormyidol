import { test, expect } from "@playwright/test";
test("dots select each visible version and its download", async ({ page }) => {
  await page.goto("/coloring-pages/lilac-encore");
  const preview = page.locator(".detail-preview");
  for (const [name, kind] of [
    ["Colored version", "colored"],
    ["Original image", "original"],
    ["Coloring page", "line"],
  ]) {
    await preview.getByRole("button", { name, exact: true }).click();
    await expect(preview.getByRole("button", { name, exact: true })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download " + name.toLowerCase() + " PDF" }).click();
    expect((await download).suggestedFilename()).toContain(kind + "-letter");
  }
});
test("a failed colored image restores the coloring page and can be retried", async ({
  page,
  request,
}) => {
  await page.goto("/");
  const card = page.locator(".art-card").first();
  const original = await card.locator("img").getAttribute("src");
  await page.route("**/api/previews/**", (route) =>
    new URL(route.request().url()).searchParams.get("format") === "colored"
      ? route.fulfill({ status: 503 })
      : route.continue(),
  );
  await card.getByRole("button", { name: "Colored version" }).click();
  await expect(card.getByRole("alert")).toContainText("unavailable");
  await expect(card.locator("img")).toHaveAttribute("src", original!);
  await expect(card.getByRole("button", { name: "Colored version" })).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  await page.unroute("**/api/previews/**");
  await card.getByRole("button", { name: "Colored version" }).click();
  await expect(card.getByRole("alert")).toHaveCount(0);
  await expect(card.locator("img")).toHaveAttribute("src", /format=colored/);
  await expect(card.locator("img")).toHaveJSProperty("complete", true);
  const response = await request.get(original + "&format=colored");
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toBe("image/webp");
  expect((await request.get(original + "&format=master")).status()).toBe(400);
  expect(
    (await request.get(original!.replace(/v=[^&]+/, "v=stale") + "&format=colored")).status(),
  ).toBe(404);
});

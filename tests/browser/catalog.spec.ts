import { test, expect } from "@playwright/test";
import { PDFDocument } from "pdf-lib";
import { readFile, writeFile } from "node:fs/promises";
test("browse, filter, choose size, download and reach the same printable in print view", async ({
  page,
  context,
}, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Your favorite kind/ })).toBeVisible();
  await expect(page.locator(".art-frame img").first()).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
  ).toBeTruthy();
  await page.screenshot({ path: `test-results/home-${testInfo.project.name}.png`, fullPage: true });
  await page.getByRole("link", { name: "Easy designs", exact: true }).click();
  await expect(page).toHaveURL(/difficulty=Easy/);
  await page.getByRole("combobox", { name: "Style", exact: true }).selectOption("Chibi");
  await page.getByRole("button", { name: "Apply filters" }).click();
  await expect(page).toHaveURL(/style=Chibi/);
  await expect(page.locator(".art-card")).toHaveCount(1);
  await page.locator(".art-link").first().click();
  await expect(page.getByRole("button", { name: "Download Free PDF" })).toBeVisible();
  await page.getByRole("radio", { name: /A4/ }).check();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download Free PDF" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toContain("a4-colormyidol.pdf");
  const responsePromise = page.waitForEvent("popup");
  await page.getByRole("link", { name: "Print", exact: true }).click();
  const printPage = await responsePromise;
  await printPage.waitForLoadState("domcontentloaded");
  await expect(printPage.getByRole("heading", { name: /Print:/ })).toBeVisible();
  await expect(printPage.getByRole("link", { name: "Open PDF" })).toHaveAttribute(
    "href",
    /size=a4&inline=1/,
  );
  const href = await printPage.getByRole("link", { name: "Open PDF" }).getAttribute("href");
  const pdfResponse = await context.request.get(href!);
  expect(pdfResponse.status()).toBe(200);
  expect(pdfResponse.headers()["x-robots-tag"]).toContain("noindex");
  const doc = await PDFDocument.load(await pdfResponse.body());
  expect(doc.getPage(0).getWidth()).toBe(595.28);
  expect(doc.getPage(0).getHeight()).toBe(841.89);
  // Exercise print call and fallback messaging without opening an OS printer dialog.
  await printPage.locator("iframe").evaluate((frame: HTMLIFrameElement) => {
    frame.dispatchEvent(new Event("load"));
    Object.defineProperty(frame.contentWindow!, "print", {
      value: () => {
        throw new Error("PDF print unavailable");
      },
      configurable: true,
    });
  });
  await printPage.getByRole("button", { name: "Print this PDF" }).click();
  await expect(printPage.getByRole("status")).toContainText("Open the PDF");
  expect(errors).toEqual([]);
  await page.screenshot({
    path: `test-results/detail-${testInfo.project.name}.png`,
    fullPage: true,
  });
});
test("search aliases, pagination, empty results, keyboard access and missing pages", async ({
  page,
}) => {
  await page.goto("/search?q=Moonlight");
  await expect(page.locator(".art-card")).toHaveCount(3);
  await page.goto("/search");
  await page.getByRole("link", { name: "2", exact: true }).click();
  await expect(page).toHaveURL(/page=2/);
  await expect(page.locator(".art-card")).toHaveCount(4);
  await page.goto("/search?q=absent-giraffe");
  await expect(page.getByRole("heading", { name: "No pages found just yet" })).toBeVisible();
  const result = await page.goto("/coloring-pages/does-not-exist");
  expect(result?.status()).toBe(404);
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
});
test("anonymous requests cannot enter admin or request private paths", async ({
  request,
  page,
}) => {
  await page.goto("/admin");
  await expect(
    page.getByText("Admin authentication is not configured", { exact: true }),
  ).toBeVisible();
  const id = "10000000-0000-4000-8000-000000000001";
  expect(
    (
      await request.post("/api/admin/mutate", { form: { action: "publish", page_id: id } })
    ).status(),
  ).toBe(403);
  expect((await request.get(`/api/admin/previews/${id}?asset=clean-letter`)).status()).toBe(403);
  expect((await request.get(`/api/downloads/${id}?size=../../master`)).status()).toBe(400);
  expect((await request.get(`/api/downloads/${id}?size=letter&premium=true`)).status()).toBe(400);
  expect(
    (await request.get("/api/downloads/10000000-0000-4000-8000-999999999999?size=letter")).status(),
  ).toBe(404);
  expect((await request.get("/.data/demo/catalog.json")).status()).toBe(404);
  expect((await request.get("/content/demo-originals/nova-moon-microphone.svg")).status()).toBe(
    404,
  );
  expect(await (await request.get("/sitemap.xml")).text()).not.toContain("<url>");
});
test("unpublishing removes a previously viewed demo from fresh catalog and asset requests", async ({
  request,
  page,
}) => {
  const file = ".data/demo/catalog.json";
  const original = await readFile(file, "utf8");
  const catalog = JSON.parse(original);
  const artwork = catalog.pages[0];
  await page.goto(`/coloring-pages/${artwork.slug}`);
  await expect(page.getByRole("heading", { name: artwork.title, exact: true })).toBeVisible();
  try {
    catalog.pages[0].status = "draft";
    await writeFile(file, JSON.stringify(catalog));
    expect((await request.get(`/api/downloads/${artwork.id}?size=letter`)).status()).toBe(404);
    expect(
      (await request.get(`/api/previews/${artwork.id}?v=${artwork.asset_version}`)).status(),
    ).toBe(404);
    expect((await page.goto(`/coloring-pages/${artwork.slug}`))?.status()).toBe(404);
    await page.goto(`/search?q=${encodeURIComponent(artwork.title)}`);
    await expect(page.locator(".art-card")).toHaveCount(0);
  } finally {
    await writeFile(file, original);
  }
});

import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
test("guest can preview and remove a local file and must sign in to convert", async ({ page }) => {
  await page.goto("/");
  const input = page.getByLabel("Choose a photo");
  await input.setInputFiles({
    name: "bad.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("bad"),
  });
  await expect(page.locator(".creator-form").getByRole("alert")).toContainText("JPG");
  await input.setInputFiles("content/studio/little-star-original.png");
  await expect(page.getByAltText("Your selected photo")).toHaveAttribute("src", /^blob:/);
  await page.getByRole("button", { name: "Remove photo" }).click();
  await expect(page.getByAltText("Your selected photo")).toHaveCount(0);
  await page.getByRole("link", { name: "Sign in to create" }).click();
  await expect(page).toHaveURL(/account$/);
});
test("drag and drop previews a photo and gallery search preserves its category", async ({
  page,
}) => {
  await page.goto("/");
  const buffer = await readFile("content/studio/bandana-corgi-original.png");
  const data = await page.evaluateHandle(
    (bytes) => {
      const dt = new DataTransfer();
      dt.items.add(new File([Uint8Array.from(bytes)], "dropped.png", { type: "image/png" }));
      return dt;
    },
    [...buffer],
  );
  await page.locator(".upload-choice").dispatchEvent("drop", { dataTransfer: data });
  await expect(page.getByAltText("Your selected photo")).toBeVisible();
  await data.dispose();
  await page
    .getByRole("navigation", { name: "Coloring page categories" })
    .getByRole("link", { name: "Sports" })
    .click();
  await expect(page.locator(".art-card")).toHaveCount(1);
  await page.getByRole("searchbox", { name: "Search coloring pages" }).fill("footballer");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page.locator(".art-card")).toHaveCount(1);
  await expect(page.locator(".art-card").first()).toContainText("Match Day");
  expect(new URL(page.url()).searchParams.get("category")).toBe("sports");
  await expect(page.getByRole("complementary", { name: "Advertisement" })).toHaveCount(0);
});

import { expect, test } from "@playwright/test";

test("landing page fits a phone screen and its menu works", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  await page.getByLabel("Open menu").click();
  await page.getByRole("link", { name: "About" }).last().click();
  await expect(page.getByRole("heading", { name: "About NEXORA" })).toBeVisible();
});

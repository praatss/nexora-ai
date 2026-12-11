import { expect, test } from "@playwright/test";

test("is usable on a phone-sized screen", async ({ page }) => {
  await page.goto("/chat");
  await expect(page.getByRole("heading", { name: "What will we discover today?" })).toBeVisible();
  // Sidebar starts hidden on mobile and opens as a drawer.
  await expect(page.getByRole("navigation", { name: "Conversations" })).not.toBeInViewport();
  await page.getByRole("button", { name: "Show sidebar" }).click();
  await expect(page.getByRole("navigation", { name: "Conversations" })).toBeInViewport();
  await page.getByRole("button", { name: "Hide sidebar" }).click();

  const composer = page.getByLabel("Message General Assistant");
  await composer.fill("Hello from a phone");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByTestId("assistant-message")).toContainText("Hello from a phone");

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

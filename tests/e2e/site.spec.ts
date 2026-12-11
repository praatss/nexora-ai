import { expect, test } from "@playwright/test";

const REPO = "https://github.com/praatss/nexora-ai";

test("landing page introduces NEXORA and links to chat and GitHub", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("NEXORA AI — Intelligence, reimagined.");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Meet the next dimension of");
  await expect(page.getByRole("link", { name: "Explore on GitHub" })).toHaveAttribute("href", REPO);
  await expect(page.getByText("Illustrative example")).toBeVisible();

  await page.getByRole("main").getByRole("link", { name: "Start chatting" }).first().click();
  await expect(page).toHaveURL(/\/chat$/);
  await expect(page.getByRole("heading", { name: "What will we discover today?" })).toBeVisible();
});

test("main navigation destinations all work", async ({ page }) => {
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Main" });
  await nav.getByRole("link", { name: "Features" }).click();
  await expect(page.getByRole("heading", { name: "Everything you need for a great conversation." })).toBeInViewport();
  await nav.getByRole("link", { name: "About" }).click();
  await expect(page.getByRole("heading", { name: "About NEXORA" })).toBeVisible();
  await expect(nav.getByRole("link", { name: "GitHub" })).toHaveAttribute("href", REPO);
  for (const [path, heading] of [["/privacy", "Privacy"], ["/terms", "Usage terms"]] as const) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
  }
});

test("theme toggle switches and persists across pages", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.getByRole("button", { name: "Switch to light theme" }).click();
  await expect(page.locator("html")).toHaveClass(/light/);
  await page.goto("/chat");
  await expect(page.locator("html")).toHaveClass(/light/);
  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
});

test("keyboard users can reach and activate Start chatting", async ({ page }) => {
  await page.goto("/");
  const target = page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Start chatting" });
  for (let i = 0; i < 15; i++) {
    await page.keyboard.press("Tab");
    if (await target.evaluate((el) => el === document.activeElement)) break;
  }
  await expect(target).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/chat$/);
});

test("a suggestion card starts a conversation", async ({ page }) => {
  await page.goto("/chat");
  await page.getByRole("button", { name: /Brainstorm an idea/ }).click();
  await expect(page.getByTestId("user-message")).toContainText("community gardening app");
  await expect(page.getByTestId("assistant-message")).toContainText("Mock provider");
});

test("settings dialog opens, reports the model and closes with Escape", async ({ page }) => {
  await page.goto("/chat");
  await page.getByRole("button", { name: "Settings" }).click();
  const dialog = page.getByRole("dialog", { name: "Settings" });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("Mock provider");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("conversation search filters history", async ({ page }) => {
  await page.goto("/chat");
  const composer = page.getByLabel("Message General Assistant");
  for (const text of ["Apples are great", "Bananas are better"]) {
    await page.getByRole("button", { name: "New conversation" }).first().click();
    await composer.fill(text);
    await composer.press("Enter");
    await expect(page.getByRole("button", { name: "Regenerate response" })).toBeVisible();
  }
  const nav = page.getByRole("navigation", { name: "Conversations" });
  await nav.getByLabel("Search conversations").fill("banana");
  await expect(nav.getByRole("button", { name: "Bananas are better", exact: true })).toBeVisible();
  await expect(nav.getByRole("button", { name: "Apples are great", exact: true })).toHaveCount(0);
});

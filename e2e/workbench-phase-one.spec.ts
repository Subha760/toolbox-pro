import { test, expect } from "@playwright/test";
test("light theme and category workspace are applied to real tools", async ({ page }) => {
  await page.goto("tools/merge-pdf/");
  await expect(page.locator('[data-tool-category="pdf"]')).toBeVisible();
  await expect(page.locator("html")).toHaveCSS("--accent", "#16634e");
});
test("unexpected extra path segments do not open a real tool", async ({ page }) => {
  await page.goto("./");
  await page.evaluate(() => {
    history.pushState({}, "", new URL("tools/merge-pdf/extra/", location.href));
    window.dispatchEvent(new PopStateEvent("popstate"));
  });
  await expect(page.getByRole("heading", { name: "This page is missing." })).toBeVisible();
});
test("regex is bounded and invalid patterns are reported", async ({ page }) => {
  await page.goto("tools/regex-tester/");
  await page.getByRole("button", {name:"Test Regex"}).click();
  await expect(page.getByLabel("Result")).toHaveValue(/tool/i);
  await page.getByLabel("Pattern").fill("[");
  await page.getByRole("button", {name:"Test Regex"}).click();
  await expect(page.getByText("Invalid regex pattern or flags.")).toBeVisible();
  await page.getByLabel("Pattern").fill("^(a+)+$");
  await page.getByLabel("Input text").fill("a".repeat(4000)+"!");
  await page.getByRole("button", {name:"Test Regex"}).click();
  // Engines can optimize this pattern; either a correct no-match result or the enforced timeout is valid.
  await expect(page.getByRole("button", {name:"Test Regex"})).toBeEnabled({timeout:5000});
  const output=await page.getByLabel("Result").inputValue();
  const timedOut=await page.getByText("Regex took too long. Try a simpler pattern.").isVisible();
  expect(timedOut||output==="No match found.").toBeTruthy();
});

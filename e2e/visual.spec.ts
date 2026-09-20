import { test, expect } from "@playwright/test";
test("visual reference screenshots", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium");
  await page.setViewportSize({ width: 1440, height: 1100 });
  await page.goto("/");
  await expect(page.getByText("SVG válido", { exact: true })).toBeVisible();
  await page.screenshot({
    path: "test-results/svg-lab-desktop.png",
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "Alternar tema claro e escuro" })
    .click();
  await page.screenshot({
    path: "test-results/svg-lab-light.png",
    fullPage: true,
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: "test-results/svg-lab-mobile.png",
    fullPage: true,
  });
});

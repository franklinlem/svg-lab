import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
const SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100"><!-- test metadata --><circle cx="50" cy="50" r="25" fill="#c1ef87"/></svg>';
async function ready(page: Page) {
  await expect(page.getByText("SVG válido", { exact: true })).toBeVisible();
}
async function importSvg(page: Page, code = SVG) {
  await page
    .locator("input[type=file]")
    .setInputFiles({
      name: "teste.svg",
      mimeType: "image/svg+xml",
      buffer: Buffer.from(code),
    });
  await ready(page);
}
test.beforeEach(async ({ page }) => {
  await page.goto("/editor-svg/");
  await ready(page);
});
test("imports, edits attributes, undoes, optimizes, compares and downloads safe SVG", async ({
  page,
}) => {
  await importSvg(page);
  await page.getByLabel("Selecionar elemento").selectOption("0.0");
  await page.getByLabel("Atributo r", { exact: true }).fill("30");
  await page.getByLabel("Atributo r", { exact: true }).press("Enter");
  await ready(page);
  await expect(page.getByLabel("Atributo r", { exact: true })).toHaveValue(
    "30",
  );
  await page.getByRole("button", { name: "Desfazer", exact: true }).click();
  await ready(page);
  await expect(page.getByLabel("Atributo r", { exact: true })).toHaveValue(
    "25",
  );
  await page.getByRole("button", { name: "Refazer", exact: true }).click();
  await ready(page);
  await page.getByRole("button", { name: "Otimizar SVG", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Aplicar", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByTitle("Original sanitizado", { exact: true }),
  ).toBeVisible();
  await expect(page.getByTitle("Resultado SVG", { exact: true })).toBeVisible();
  const downloadEvent = page.waitForEvent("download");
  await page.getByRole("button", { name: "Exportar SVG", exact: true }).click();
  const download = await downloadEvent;
  expect(download.suggestedFilename()).toBe("teste-otimizado.svg");
  await page.getByRole("button", { name: "Aplicar", exact: true }).click();
  await ready(page);
  await expect(page.getByLabel("Código SVG")).toContainText('r="30"');
});
test("preserves the last valid preview and recovers after malformed input", async ({
  page,
}) => {
  const editor = page.getByLabel("Código SVG");
  await editor.fill("<svg><g></svg>");
  await expect(page.getByRole("alert")).toContainText("XML inválido");
  await expect(
    page.getByRole("button", { name: "Exportar SVG", exact: true }),
  ).toBeDisabled();
  await expect(page.getByTitle("Visualização SVG segura")).toBeVisible();
  await editor.fill(SVG);
  await ready(page);
  await expect(
    page.getByRole("button", { name: "Exportar SVG", exact: true }),
  ).toBeEnabled();
});
test("removes hostile content without network requests", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("evil.test")) requests.push(request.url());
  });
  await importSvg(
    page,
    SVG.replace(
      "</svg>",
      '<script>fetch("https://evil.test/script")</script><image href="https://evil.test/image"/><foreignObject><iframe src="https://evil.test/frame"/></foreignObject><rect onclick="alert(1)" fill="url(https://evil.test/paint)"/></svg>',
    ),
  );
  await expect(page.getByText(/aviso\(s\) de compatibilidade/)).toBeVisible();
  const frame = page.getByTitle("Visualização SVG segura");
  expect(await frame.getAttribute("sandbox")).toBe("");
  const src = await frame.getAttribute("srcdoc");
  expect(src).not.toMatch(/evil\.test|onclick|foreignObject|<script/);
  expect(requests).toEqual([]);
});
test("reports clipboard failures", async ({ page }) => {
  await page.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: () => Promise.reject(new Error("Permissão negada")) },
      configurable: true,
    }),
  );
  await page.getByRole("button", { name: "Copiar código seguro" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Falha ao exportar" }),
  ).toBeVisible();
});
test("mobile tabs work without horizontal page overflow", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(
    page.getByRole("tab", { name: "Preview", exact: true }),
  ).toBeVisible();
  await page.getByRole("tab", { name: "Código", exact: true }).click();
  await expect(page.getByLabel("Código SVG")).toBeVisible();
  await page.getByRole("tab", { name: "Propriedades", exact: true }).click();
  await expect(page.getByLabel("Selecionar elemento")).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
test("has no serious accessibility violations in dark and light themes", async ({
  page,
}) => {
  for (let i = 0; i < 2; i++) {
    const result = await new AxeBuilder({ page }).analyze();
    expect(
      result.violations.filter((v) =>
        ["serious", "critical"].includes(v.impact ?? ""),
      ),
    ).toEqual([]);
    await page
      .getByRole("button", { name: "Alternar tema claro e escuro" })
      .click();
  }
});
test("opens and optimizes offline after cache installation", async ({
  page,
  context,
  browserName,
}) => {
  test.skip(
    browserName === "firefox",
    "Playwright Firefox does not expose service worker lifecycle consistently.",
  );
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await ready(page);
  await context.setOffline(true);
  await page.goto("/otimizar-svg/");
  await ready(page);
  await page.getByRole("button", { name: "Otimizar SVG", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Aplicar", exact: true }),
  ).toBeVisible();
  await context.setOffline(false);
});

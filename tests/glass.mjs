import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";
import sharp from "sharp";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const dir = "test-results/glass";
await mkdir(dir, { recursive: true });
const report = { checks: [], axe: [], errors: [] };
const browser = await chromium.launch({ channel: "msedge", headless: true });
const context = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
  reducedMotion: "reduce",
});
const page = await context.newPage();
page.on("pageerror", (e) => report.errors.push(e.message));
async function check(name, fn) {
  try {
    await fn();
    report.checks.push({ name, passed: true });
    console.log("PASS", name);
  } catch (e) {
    report.checks.push({ name, passed: false, error: e.message });
    console.log("FAIL", name, e.message);
  }
}
const base = "http://127.0.0.1:3000";
try {
  await check("Logo com alfa real e cantos transparentes", async () => {
    const { data, info } = await sharp(
      "public/brand/olimpus-logo-transparent.webp",
    )
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    assert.equal(info.channels, 4);
    assert.equal(data[3], 0);
    assert.equal(data[data.length - 1], 0);
    let transparent = 0,
      opaque = 0;
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] === 0) transparent++;
      if (data[i] > 200) opaque++;
    }
    assert.ok(transparent > info.width * info.height * 0.4);
    assert.ok(opaque > 100);
  });
  await page.goto(base);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: dir + "/site-desktop.png" });
  await check("Meu perfil abre popup sobre o site sem navegar", async () => {
    await page.getByRole("link", { name: "Meu perfil", exact: true }).click();
    await page.locator(".auth-dialog[open]").waitFor();
    assert.equal(new URL(page.url()).pathname, "/");
    assert.equal(
      await page
        .locator(".auth-dialog")
        .evaluate((el) => getComputedStyle(el).backdropFilter.includes("blur")),
      true,
    );
    await page.screenshot({ path: dir + "/login-desktop.png" });
  });
  await check(
    "Foco contido, Escape fecha e devolve foco ao acionador",
    async () => {
      for (let i = 0; i < 14; i++) {
        await page.keyboard.press("Tab");
        assert.equal(
          await page.evaluate(
            () =>
              document.activeElement === document.body ||
              !!document.activeElement.closest(".auth-dialog"),
          ),
          true,
        );
      }
      await page.keyboard.press("Escape");
      await page.locator(".auth-dialog").waitFor({ state: "detached" });
      assert.equal(
        await page
          .getByRole("link", { name: "Meu perfil", exact: true })
          .evaluate((el) => el === document.activeElement),
        true,
      );
    },
  );
  await page.getByRole("link", { name: "Meu perfil", exact: true }).click();
  await page.locator(".auth-dialog[open]").waitFor();
  await check("Cadastro e recuperação permanecem no mesmo popup", async () => {
    await page
      .getByRole("link", { name: "Criar minha conta", exact: true })
      .click();
    await page.getByLabel("Nome completo", { exact: true }).waitFor();
    await page.screenshot({ path: dir + "/cadastro-desktop.png" });
    report.axe.push({
      page: "cadastro-popup",
      violations: (
        await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
          .analyze()
      ).violations,
    });
    await page.getByRole("link", { name: "Entrar", exact: true }).click();
    await page.getByRole("link", { name: "Esqueci minha senha" }).click();
    assert.equal(
      await page
        .getByRole("button", { name: "Enviar instruções" })
        .isDisabled(),
      true,
    );
    assert.equal(new URL(page.url()).pathname, "/");
    await page.getByRole("button", { name: "Fechar login" }).click();
  });
  await check("Clique fora fecha sem deslocar a página", async () => {
    await page.getByRole("link", { name: "Meu perfil", exact: true }).click();
    await page.locator(".auth-dialog[open]").waitFor();
    await page.mouse.click(10, 300);
    await page.locator(".auth-dialog").waitFor({ state: "detached" });
    assert.equal(await page.evaluate(() => window.scrollY), 0);
  });
  await check(
    "Menu mobile abre popup, formulário cabe e fechar retorna ao menu",
    async () => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.getByRole("button", { name: "Abrir menu" }).click();
      await page.getByRole("link", { name: "Meu perfil" }).click();
      await page.locator(".auth-dialog[open]").waitFor();
      assert.equal(
        await page.locator("#mobile-menu").evaluate((el) => el.open),
        false,
      );
      await page.screenshot({ path: dir + "/login-mobile.png" });
      report.axe.push({
        page: "login-mobile",
        violations: (
          await new AxeBuilder({ page })
            .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
            .analyze()
        ).violations,
      });
      await page
        .getByRole("link", { name: "Criar minha conta", exact: true })
        .click();
      await page.getByLabel("Nome completo", { exact: true }).waitFor();
      await page.screenshot({ path: dir + "/cadastro-mobile-top.png" });
      await page
        .getByRole("button", { name: "Criar minha conta", exact: true })
        .scrollIntoViewIfNeeded();
      await page.screenshot({ path: dir + "/cadastro-mobile-bottom.png" });
      assert.equal(
        await page
          .locator(".auth-dialog")
          .evaluate((el) => el.scrollWidth <= el.clientWidth),
        true,
      );
      await page.keyboard.press("Escape");
      await page.locator(".auth-dialog").waitFor({ state: "detached" });
      await page.waitForFunction(
        () => document.activeElement?.matches(".menu-toggle"),
        undefined,
        { timeout: 2000 },
      );
      assert.equal(
        await page
          .getByRole("button", { name: "Abrir menu" })
          .evaluate((el) => el === document.activeElement),
        true,
      );
    },
  );
  await check("URL direta de login também apresenta o popup", async () => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto(base + "/entrar");
    await page.locator(".auth-dialog[open]").waitFor();
    await page.evaluate(() => document.fonts.ready);
    assert.equal(
      await page
        .locator("img")
        .evaluateAll((imgs) =>
          imgs.every((i) => i.complete && i.naturalWidth > 0),
        ),
      true,
    );
    await page.screenshot({ path: dir + "/login-direct.png" });
  });
  await check("Axe sem violações nas superfícies verificadas", () =>
    assert.deepEqual(
      report.axe.flatMap((x) =>
        x.violations.map((v) => ({
          page: x.page,
          id: v.id,
          nodes: v.nodes.map((n) => n.target),
        })),
      ),
      [],
    ),
  );
  await check("Sem erros de execução", () =>
    assert.deepEqual(report.errors, []),
  );
} finally {
  await browser.close();
  await writeFile(dir + "/report.json", JSON.stringify(report, null, 2));
}
console.log(
  JSON.stringify({
    passed: report.checks.filter((c) => c.passed).length,
    total: report.checks.length,
  }),
);
if (report.checks.some((c) => !c.passed)) process.exitCode = 1;

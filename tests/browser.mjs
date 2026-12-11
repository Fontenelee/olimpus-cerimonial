import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
const base = process.env.PREVIEW_URL || "http://127.0.0.1:3000";
const browser = await chromium.launch({
  channel: "msedge",
  headless: true,
  args: ["--enable-unsafe-swiftshader"],
});
const results = {
  viewports: [],
  checks: [],
  axe: [],
  errors: [],
  consoleErrors: [],
};
const capture = process.env.CAPTURE !== "0";
await mkdir(".impeccable/review", { recursive: true });
await mkdir("test-results", { recursive: true });
async function check(name, run) {
  try {
    await run();
    results.checks.push({ name, passed: true });
    console.log("PASS", name);
  } catch (e) {
    results.checks.push({ name, passed: false, error: e.message });
    console.log("FAIL", name, e.message);
  }
}
try {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  page.on("pageerror", (error) => results.errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") results.consoleErrors.push(message.text());
  });
  await page.goto(base);
  await page.evaluate(() => document.fonts.ready);
  for (const width of [360, 390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: width < 768 ? 844 : 1000 });
    await page.evaluate(async () => {
      for (const img of document.images) {
        img.loading = "eager";
      }
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );
      await Promise.all(
        Array.from(document.images).map((i) => i.decode().catch(() => {})),
      );
      window.scrollTo(0, 0);
    });
    await page.waitForFunction(() =>
      [...document.images].every((i) => i.complete && i.naturalWidth > 0),
    );
    const metrics = await page.evaluate(() => ({
      innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      images: [...document.images]
        .filter((i) => !i.complete || !i.naturalWidth)
        .map((i) => i.src),
      overflow: [...document.querySelectorAll("main *")]
        .filter((e) => {
          const r = e.getBoundingClientRect();
          return (
            r.width > 0 &&
            (r.right > innerWidth + 1 || r.left < -1) &&
            getComputedStyle(e).position !== "absolute"
          );
        })
        .map((e) => e.tagName + "." + e.className)
        .slice(0, 10),
    }));
    results.viewports.push({ width, ...metrics });
    if (capture)
      await page.screenshot({
        path: `.impeccable/review/${width === 1440 ? "desktop" : width === 390 ? "mobile" : `width-${width}`}.png`,
        fullPage: true,
        animations: "disabled",
      });
  }
  await check(
    "Sem rolagem horizontal e sem imagens quebradas em seis larguras",
    () => {
      for (const v of results.viewports) {
        assert.equal(v.scrollWidth, v.width, JSON.stringify(v));
        assert.deepEqual(v.images, []);
      }
    },
  );
  await page.setViewportSize({ width: 1440, height: 1000 });
  await check("Um H1, âncoras existentes e contatos oficiais", async () => {
    assert.equal(await page.locator("h1").count(), 1);
    for (const id of [
      "inicio",
      "quem-somos",
      "eventos",
      "casamentos",
      "formaturas",
      "como-funciona",
      "perguntas-frequentes",
      "contato",
    ])
      assert.equal(await page.locator(`#${id}`).count(), 1);
    assert.ok(
      (await page
        .locator('a[href="https://wa.me/message/VJPE2LYVIWRNO1"]')
        .count()) > 0,
    );
    assert.equal(
      await page
        .locator('a[href="https://pro.wedy.com/camila-cl5-1t5j/form/lead/"]')
        .count(),
      1,
    );
  });
  results.axe.push({
    state: "home",
    violations: (
      await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze()
    ).violations,
  });
  await check("Briefing valida vazio e focaliza o primeiro erro", async () => {
    await page.getByRole("button", { name: "Continuar", exact: true }).click();
    await page.waitForFunction(
      () => document.activeElement?.id === "brief-type",
    );
    assert.equal(await page.locator(".field-error").count(), 4);
  });
  await check(
    "Data indefinida avança; respostas permanecem ao voltar",
    async () => {
      await page
        .getByRole("radio", { name: "Casamento", exact: true })
        .check({ force: true });
      await page.getByLabel("Ainda não defini", { exact: true }).check();
      await page.locator("#brief-city").fill("Brasília, DF");
      await page.locator("#brief-guests").selectOption("Ainda não sei");
      await page
        .getByRole("button", { name: "Continuar", exact: true })
        .click();
      await page
        .locator("#brief-stage")
        .selectOption("Organização em andamento");
      await page.locator("#brief-interest").selectOption("Assessoria Parcial");
      await page.getByRole("button", { name: "Voltar", exact: true }).click();
      assert.equal(
        await page.locator("#brief-city").inputValue(),
        "Brasília, DF",
      );
      assert.equal(
        await page.getByLabel("Ainda não defini", { exact: true }).isChecked(),
        true,
      );
      await page
        .getByRole("button", { name: "Continuar", exact: true })
        .click();
      assert.equal(
        await page.locator("#brief-interest").inputValue(),
        "Assessoria Parcial",
      );
    },
  );
  await check(
    "CTA de formatura preserva dados e adapta modalidades",
    async () => {
      await page
        .getByRole("link", { name: "Planejar nossa formatura" })
        .click();
      assert.equal(
        await page
          .getByRole("radio", { name: "Formatura", exact: true })
          .isChecked(),
        true,
      );
      assert.equal(
        await page.locator("#brief-city").inputValue(),
        "Brasília, DF",
      );
      await page
        .getByRole("button", { name: "Continuar", exact: true })
        .click();
      assert.equal(await page.locator("#brief-interest").inputValue(), "");
      assert.equal(
        await page
          .locator("#brief-interest option")
          .filter({ hasText: "Assessoria Completa" })
          .count(),
        0,
      );
      await page
        .locator("#brief-interest")
        .selectOption("Orientação da equipe");
      await page
        .getByRole("button", { name: "Continuar", exact: true })
        .click();
    },
  );
  results.axe.push({
    state: "review",
    violations: (
      await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze()
    ).violations,
  });
  await check(
    "Revisão valida nome e prepara resumo sem enviar nada",
    async () => {
      await page.getByRole("button", { name: "Preparar resumo" }).click();
      assert.equal(await page.locator("#error-name").count(), 1);
      await page.locator("#brief-name").fill("Ana");
      await page.getByRole("button", { name: "Preparar resumo" }).click();
      assert.match(
        await page.locator("#summary").inputValue(),
        /Tipo de evento: Formatura/,
      );
      assert.match(await page.locator("#summary").inputValue(), /Brasília, DF/);
      assert.match(
        await page.getByRole("status").innerText(),
        /Resumo preparado/,
      );
      assert.equal(
        await page
          .getByRole("link", { name: "Abrir WhatsApp", exact: true })
          .getAttribute("href"),
        "https://wa.me/message/VJPE2LYVIWRNO1",
      );
    },
  );
  await check(
    "Cópia confirma somente sucesso; falha mantém texto e WhatsApp",
    async () => {
      await page.evaluate(() =>
        Object.defineProperty(navigator, "clipboard", {
          configurable: true,
          value: {
            writeText: async (text) => {
              window.__copied = text;
            },
          },
        }),
      );
      await page.getByRole("button", { name: "Copiar resumo" }).click();
      assert.match(
        await page.getByRole("status").innerText(),
        /Resumo copiado/,
      );
      assert.match(await page.evaluate(() => window.__copied), /Sou Ana/);
      await page.evaluate(() =>
        Object.defineProperty(navigator, "clipboard", {
          configurable: true,
          value: {
            writeText: async () => {
              throw new Error("blocked");
            },
          },
        }),
      );
      await page.getByRole("button", { name: "Copiar resumo" }).click();
      assert.match(
        await page.getByRole("status").innerText(),
        /Não foi possível/,
      );
      assert.equal(await page.locator("#summary").isVisible(), true);
      assert.equal(
        await page
          .getByRole("link", { name: "Abrir WhatsApp", exact: true })
          .isVisible(),
        true,
      );
    },
  );
  await check("Sem persistência de respostas após recarregar", async () => {
    assert.deepEqual(
      await page.evaluate(() => ({
        local: localStorage.length,
        session: sessionStorage.length,
      })),
      { local: 0, session: 0 },
    );
    await page.reload();
    assert.equal(await page.locator("#brief-city").inputValue(), "");
  });
  await check("Menu mobile: foco, Escape, destino e fechamento", async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    const trigger = page.getByRole("button", { name: "Abrir menu" });
    await trigger.click();
    assert.equal(await trigger.getAttribute("aria-expanded"), "true");
    assert.equal(
      await page
        .locator("dialog")
        .evaluate((d) => d.contains(document.activeElement)),
      true,
    );
    await page.keyboard.press("Escape");
    assert.equal(await trigger.getAttribute("aria-expanded"), "false");
    assert.equal(
      await trigger.evaluate((t) => document.activeElement === t),
      true,
    );
    await trigger.click();
    await page
      .locator("dialog")
      .getByRole("link", { name: "Formaturas", exact: true })
      .click();
    assert.equal(await page.locator("dialog").isVisible(), false);
    assert.equal(
      await page.evaluate(() => document.activeElement?.id),
      "formaturas",
    );
  });
  await check("FAQ operável por teclado", async () => {
    const summary = page.locator("summary").first();
    await summary.focus();
    await page.keyboard.press("Enter");
    assert.equal(
      await page.locator("details").first().getAttribute("open"),
      "",
    );
    await page.keyboard.press("Enter");
  });
  await check("Ampliação de texto 200% sem overflow horizontal", async () => {
    await page.setViewportSize({ width: 768, height: 1000 });
    await page.addStyleTag({
      content:
        "p, label, legend, summary, a, button, input, select, textarea { font-size: 200% !important; }",
    });
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      768,
    );
    await page.reload();
  });
  await check("Redução de movimento não carrega WebGL", async () => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.waitForTimeout(2100);
    assert.equal(await page.locator("canvas").count(), 0);
    assert.equal(
      await page
        .locator(".column-fallback")
        .evaluate((i) => i.complete && i.naturalWidth > 0),
      true,
    );
  });
  const nojs = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width: 390, height: 844 },
  });
  const p = await nojs.newPage();
  await p.goto(base);
  await check(
    "Sem JavaScript: conteúdo e contatos continuam disponíveis",
    async () => {
      assert.equal(await p.locator("h1").isVisible(), true);
      assert.equal(await p.locator("#quem-somos").isVisible(), true);
      assert.ok(
        (await p
          .locator('a[href="https://wa.me/message/VJPE2LYVIWRNO1"]')
          .count()) > 0,
      );
      assert.equal(await p.locator(".no-js-navigation").isVisible(), true);
    },
  );
  await nojs.close();
  const webgl = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
  });
  const w = await webgl.newPage();
  await w.goto(base);
  await check("Cena 3D real e fallback após perda de contexto", async () => {
    await w.locator("canvas").waitFor({ state: "visible" });
    await w
      .locator("canvas")
      .evaluate((c) => c.dispatchEvent(new Event("webglcontextlost")));
    await w.waitForFunction(() => !document.querySelector("canvas"));
    assert.equal(
      await w
        .locator(".column-fallback")
        .evaluate((i) => getComputedStyle(i).visibility),
      "visible",
    );
  });
  await webgl.close();
  const noGL = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
  });
  await noGL.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type.startsWith("webgl")
        ? null
        : original.call(this, type, ...args);
    };
  });
  const n = await noGL.newPage();
  await n.goto(base);
  await n.waitForTimeout(2200);
  await check("Ausência de WebGL preserva fallback e conteúdo", async () => {
    assert.equal(await n.locator("canvas").count(), 0);
    assert.equal(
      await n
        .locator(".column-fallback")
        .evaluate((i) => getComputedStyle(i).visibility),
      "visible",
    );
    assert.equal(await n.locator("h1").isVisible(), true);
  });
  await noGL.close();
  await check("Axe WCAG sem violações nos estados testados", () =>
    assert.deepEqual(
      results.axe.flatMap((a) =>
        a.violations.map((v) => ({
          state: a.state,
          id: v.id,
          impact: v.impact,
          nodes: v.nodes.map((n) => n.target),
        })),
      ),
      [],
    ),
  );
  await check("Sem erros de execução", () => {
    assert.deepEqual(results.errors, []);
    assert.deepEqual(results.consoleErrors, []);
  });
} finally {
  await browser.close();
  await writeFile(
    "test-results/browser.json",
    JSON.stringify(results, null, 2),
  );
}
console.log(
  JSON.stringify(
    {
      viewports: results.viewports.map((v) => ({
        width: v.width,
        scrollWidth: v.scrollWidth,
      })),
      passed: results.checks.filter((c) => c.passed).length,
      total: results.checks.length,
    },
    null,
    2,
  ),
);
if (results.checks.some((c) => !c.passed)) process.exitCode = 1;

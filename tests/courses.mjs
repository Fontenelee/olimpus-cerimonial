import { chromium, request as playwrightRequest } from "playwright";
import AxeBuilder from "@axe-core/playwright";
import { spawn } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import assert from "node:assert/strict";
const base = "http://127.0.0.1:3014";
const dataDir = resolve("../../work", `academy-test-${Date.now()}`);
await mkdir(dataDir, { recursive: true });
await mkdir("test-results/courses", { recursive: true });
const server = spawn(process.execPath, ["scripts/start.mjs"], {
  env: {
    ...process.env,
    PORT: "3014",
    BETTER_AUTH_URL: base,
    OLIMPUS_LOCAL_MODE: "true",
    OLIMPUS_DATA_DIR: dataDir,
    BETTER_AUTH_SECRET: randomBytes(48).toString("hex"),
    OLIMPUS_DATA_KEY: randomBytes(32).toString("hex"),
    GOOGLE_CLIENT_ID: "",
    GOOGLE_CLIENT_SECRET: "",
    SMTP_HOST: "",
    SMTP_FROM: "",
  },
  stdio: ["ignore", "pipe", "pipe"],
  windowsHide: true,
});
let serverLog = "";
server.stdout.on("data", (c) => (serverLog += c.toString()));
server.stderr.on("data", (c) => (serverLog += c.toString()));
const report = { checks: [], viewports: [], axe: [], runtimeErrors: [] };
let browser;
const password = `Teste-local-${randomBytes(12).toString("hex")}`;
function cpf(index) {
  const n = `9274301${String(index).padStart(2, "0")}`.split("").map(Number);
  for (let length = 9; length < 11; length++) {
    let sum = 0;
    for (let i = 0; i < length; i++) sum += n[i] * (length + 1 - i);
    n.push(((sum * 10) % 11) % 10);
  }
  return n.join("");
}
function account(index, name) {
  return {
    name,
    email: `pessoa${index}@olimpus.test`,
    phone: `619900010${String(index).padStart(2, "0")}`,
    cpf: cpf(index),
    password,
    privacyAccepted: true,
  };
}
const client = () =>
  playwrightRequest.newContext({
    baseURL: base,
    timeout: 120000,
    extraHTTPHeaders: { origin: base, "content-type": "application/json" },
  });
async function json(ctx, path, method = "GET", data) {
  const response = await ctx.fetch(path, { method, ...(data ? { data } : {}) });
  let body;
  try {
    body = await response.json();
  } catch {
    body = {};
  }
  return { status: response.status(), body, headers: response.headers() };
}
async function signUp(ctx, data) {
  const { phone, ...registration } = data;
  const r = await json(ctx, "/api/auth/sign-up/email", "POST", {
    ...registration,
    contactPhone: phone,
    username: "55" + phone,
  });
  assert.equal(
    r.status,
    200,
    `Cadastro falhou: ${r.status} ${r.body.message || ""}`,
  );
  return r.body;
}
try {
  for (let i = 0; i < 70; i++) {
    try {
      if ((await fetch(base + "/entrar/")).ok) break;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
    if (i === 69) throw new Error("Servidor de teste não iniciou.");
  }
  const anon = await client();
  const admin = await client();
  const lead = await client();
  const other = await client();

  const path = "/api/portal/academy";
  const post = async (ctx, data, code = 200) => {
    const r = await json(ctx, path, "POST", data);
    assert.equal(r.status, code, JSON.stringify(r.body));
    return r.body;
  };
  const info = async (ctx) => {
    const r = await json(ctx, path);
    assert.equal(r.status, 200, JSON.stringify(r.body));
    return r.body;
  };
  assert.equal((await json(anon, path)).status, 401);
  await signUp(admin, account(1, "Administradora Olimpus"));
  assert.equal(
    (await json(admin, "/api/portal/setup", "POST", {})).status,
    200,
  );
  const { user } = await signUp(lead, account(2, "Marina Almeida"));
  await signUp(other, account(3, "Outro cliente"));
  const upload = await admin.post(path + "/media?name=logo.webp", {
    headers: { "Content-Type": "image/webp" },
    data: await readFile("public/brand/olimpus-logo-transparent.webp"),
  });
  assert.equal(upload.status(), 200);
  const asset = await upload.json();
  const pdfBytes = await readFile("public/aulas/guia-do-cortejo.pdf");
  const sendPDF = (ctx, data) =>
    ctx.post(path + "/media?name=Guia%20de%20ensaio.pdf", {
      headers: { "Content-Type": "application/pdf" },
      data,
    });
  assert.equal((await sendPDF(lead, pdfBytes)).status(), 403);
  assert.equal(
    (await sendPDF(admin, Buffer.from("arquivo incorreto"))).status(),
    415,
  );
  const uploadedPDF = await sendPDF(admin, pdfBytes);
  assert.equal(uploadedPDF.status(), 200);
  const guide = await uploadedPDF.json();
  const topic = {
    id: randomUUID(),
    title: "Organize as entradas",
    text: "Texto reservado aos alunos",
    caption: "Cerimonial",
    media: [asset],
    links: [
      {
        title: "Olimpus",
        url: "https://fontenelee.github.io/olimpus-cerimonial/",
      },
    ],
  };
  const course = {
    id: randomUUID(),
    version: 0,
    title: "O ritmo da cerimônia",
    intro: "Como preparar o roteiro do seu dia.",
    published: true,
    lessons: [topic],
    documents: [{ ...guide, title: "Guia de ensaio" }],
  };
  const pair = {
    ...course,
    documents: [],
    id: randomUUID(),
    title: "Os primeiros passos",
    lessons: [{ ...topic, id: randomUUID(), media: [] }],
  };
  await post(lead, { action: "course", course }, 403);
  await post(admin, { action: "course", course });
  await post(admin, { action: "course", course: pair });
  await post(admin, { action: "course", course }, 409);
  const offer = {
    id: randomUUID(),
    title: "Cerimônia completa",
    price: 12000,
    courses: [course.id, pair.id],
    active: true,
    version: 0,
  };
  await post(admin, { action: "offer", offer });
  await post(lead, { action: "checkout", offerId: offer.id, version: 1 }, 503);
  const pdf = path + "/media?course=" + course.id + "&id=" + guide.id;
  assert.equal((await lead.get(pdf)).status(), 403);
  assert.ok((await info(lead)).courses.every((c) => !c.documents.length));
  const media = path + "/media?course=" + course.id + "&id=" + asset.id;
  assert.equal((await lead.get(media)).status(), 403);
  assert.equal((await info(lead)).courses[0].lessons.length, 0);
  const grant = {
    action: "grant",
    title: offer.title,
    amount: 12000,
    userId: user.id,
    courseIds: offer.courses,
    note: "Nota interna",
    requestId: randomUUID(),
  };
  await post(other, grant, 403);
  await post(admin, grant);
  await post(admin, grant);
  const removal = { action: "deleteCourse", courseId: course.id, version: 1 };
  await post(lead, removal, 403);
  await post(admin, removal, 409);
  let d = await info(lead);
  assert.equal(d.orders.length, 1);
  assert.equal(d.orders[0].note, undefined);
  assert.equal(d.courses.filter((c) => c.access).length, 2);
  assert.equal((await info(other)).orders.length, 0);
  assert.equal((await other.get(media)).status(), 403);
  assert.equal(
    (await lead.get(media.replace(course.id, pair.id))).status(),
    403,
  );
  assert.equal((await other.get(pdf)).status(), 403);
  assert.equal((await lead.get(pdf.replace(course.id, pair.id))).status(), 403);
  const handout = await lead.get(pdf);
  assert.equal(handout.status(), 200);
  assert.match(handout.headers()["content-disposition"], /^attachment;/);
  assert.deepEqual(await handout.body(), pdfBytes);
  assert.equal((await lead.get(media)).status(), 200);
  assert.equal(
    (await lead.get(media, { headers: { Range: "bytes=0-5" } })).status(),
    206,
  );
  console.log(
    "PASS cadastro, administração, pacote, pagamentos desativados, acesso privado, imagens e intervalos",
  );
  browser = await chromium.launch({ channel: "msedge", headless: true });
  const context = await browser.newContext({
    storageState: await lead.storageState(),
    viewport: { width: 1280, height: 870 },
  });
  const page = await context.newPage();
  page.setDefaultTimeout(18000);
  page.on("pageerror", (e) => report.runtimeErrors.push(e.message));
  const shot = async (name) => {
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({
      path: "test-results/courses/" + name + ".png",
      animations: "disabled",
    });
  };
  const btn = (name) => page.getByRole("button", { name }).first().click();
  await page.goto(base + "/area/cursos/");
  await page
    .locator(".ac-course")
    .filter({ hasText: course.title })
    .getByRole("button", { name: "Iniciar curso" })
    .click();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: /Baixar PDF/ }).click(),
  ]);
  assert.deepEqual(await readFile(await download.path()), pdfBytes);
  await btn("Concluir tópico");
  await page.getByText("Progresso atualizado.").waitFor();
  await btn("Tirar dúvida");
  await page.locator("#ac-question").fill("Como organizar a entrada?");
  await btn("Enviar na conversa privada");
  await page.getByText(/Pergunta enviada/).waitFor();
  const db = new DatabaseSync(resolve(dataDir, "olimpus.sqlite"));
  assert.equal(
    db
      .prepare(
        "SELECT count(*) n FROM message WHERE conversationId=? AND body LIKE ?",
      )
      .get(d.conversation, "%Como organizar%").n,
    1,
  );
  db.close();
  assert.equal(
    (await info(lead)).courses.find((c) => c.id === course.id).done.length,
    1,
  );
  await post(admin, { action: "revoke", orderId: d.orders[0].id });
  assert.equal((await lead.get(pdf)).status(), 403);
  assert.equal((await info(lead)).courses[0].lessons.length, 0);
  assert.equal((await lead.get(media)).status(), 403);
  console.log("PASS progresso, dúvida no atendimento privado, revogação");
  await post(admin, { ...removal, version: 99 }, 409);
  await post(admin, removal);
  const deleted = await info(admin);
  assert.equal(
    deleted.courses.some((c) => c.id === course.id),
    false,
  );
  assert.equal(deleted.trash[0].id, course.id);
  assert.equal(deleted.offers.length, 0);
  assert.equal(deleted.orders.length, 1);
  assert.equal((await info(lead)).trash, undefined);
  await post(
    admin,
    { action: "course", course: { ...course, version: 2 } },
    409,
  );
  await post(lead, { ...removal, action: "restoreCourse", version: 2 }, 403);
  await post(admin, { ...removal, action: "restoreCourse", version: 2 });
  const restored = await info(admin);
  assert.equal(restored.trash.length, 0);
  assert.equal(restored.offers[0].active, false);
  assert.equal(
    restored.courses.find((c) => c.id === course.id).published,
    false,
  );
  assert.equal((await admin.get(media)).status(), 200);
  console.log(
    "PASS exclusão protegida, lixeira, oferta pausada, histórico e restauração.",
  );
  assert.equal(
    restored.courses.find((c) => c.id === course.id).documents[0].id,
    guide.id,
  );
  const owner = await browser.newPage({
    storageState: await admin.storageState(),
    viewport: { width: 375, height: 812 },
  });
  owner.setDefaultTimeout(6000);
  owner.on("pageerror", (e) => report.runtimeErrors.push(e.message));
  await owner.goto(base + "/area/cursos");
  await owner
    .locator(".ac-course")
    .filter({ hasText: course.title })
    .getByRole("button", { name: /Arquivos do curso/ })
    .click();
  await owner.locator(".pdf-shelf input[type=file]").setInputFiles({
    name: "Segundo.pdf",
    mimeType: "application/pdf",
    buffer: pdfBytes,
  });
  await owner.getByLabel("Título do arquivo 2").fill("Material complementar");
  await owner
    .getByRole("button", { name: "Mover para cima Material complementar" })
    .click();
  assert.equal(
    await owner.getByLabel("Título do arquivo 1").inputValue(),
    "Material complementar",
  );
  await owner.locator(".pdf-shelf").scrollIntoViewIfNeeded();
  await owner.screenshot({ path: "test-results/courses/pdf-mobile.png" });
  assert.equal(
    await owner.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
    true,
  );
  await owner.getByRole("button", { name: "Salvar rascunho" }).click();
  await owner.getByText("Rascunho salvo.").waitFor();
  const saved = (await info(admin)).courses.find((c) => c.id === course.id);
  assert.equal(saved.documents[0].title, "Material complementar");
  await owner.reload();
  await owner.getByRole("button", { name: "Arquivos do curso (2)" }).click();
  owner.once("dialog", (d) => d.accept());
  await owner
    .getByRole("button", { name: "Retirar PDF Material complementar" })
    .click();
  await owner.getByRole("button", { name: "Salvar rascunho" }).click();
  await owner.getByText("Rascunho salvo.").waitFor();
  assert.equal(
    (await info(admin)).courses.find((c) => c.id === course.id).documents
      .length,
    1,
  );
  await owner.close();
  console.log(
    "PASS arquivos privados, títulos, reordenação, remoção e download autorizado.",
  );
  const dest = process.env.DEMO_URL || base + "/cursos-demonstracao/";
  await page.goto(dest);
  await page.getByText("Os primeiros passos").first().waitFor();
  await shot("desktop");
  const audit = await new AxeBuilder({ page }).analyze();
  console.log(
    "Axe",
    JSON.stringify(
      audit.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
    ),
  );
  await btn("Abrir livro");
  await shot("book");
  await btn("Ver tópicos");
  await btn("Um mapa de convidados");
  await page.waitForSelector("#ac-lesson:focus");
  await btn("Modo leitura");
  assert.equal(await page.locator(".ac-reader aside").isVisible(), false);
  await btn("Mostrar índice");
  await btn("Meus cursos");
  await btn("Iniciar curso");
  await shot("reader");
  await btn("Próximo tópico");
  await page.waitForSelector("#ac-lesson:focus");
  assert.match(
    await page.locator("#ac-lesson").innerText(),
    /mapa de convidados/,
  );
  await btn("Voltar no histórico");
  await page
    .getByRole("heading", { name: "O que é essencial para vocês?" })
    .waitFor();
  await btn("Avançar no histórico");
  await page.getByRole("heading", { name: "Um mapa de convidados" }).waitFor();
  await btn("Catálogo");
  await shot("catalog");
  await btn("Simular compra");
  await page.getByLabel("Cartão de crédito").check();
  await shot("checkout");
  await btn("Simular confirmação");
  await page.getByText(/Compra simulada/).waitFor();
  await page
    .getByLabel("Buscar por curso ou tópico")
    .fill("ordem das entradas");
  assert.equal(await page.locator(".ac-course").count(), 1);
  await btn("Pagamentos");
  await page.getByLabel("Situação").selectOption("paid");
  await page.locator(".ac-receipt summary").click();
  await shot("payments");
  await page.getByLabel("Buscar curso ou pedido").fill("ausente");
  await page.getByText(/Nenhum resultado/).waitFor();
  assert.equal(
    await page.getByRole("button", { name: "Testar administração" }).count(),
    0,
  );
  await context.clearCookies();
  await context.addCookies((await admin.storageState()).cookies);
  await page.goto(dest + "?admin=1");
  await page.getByRole("button", { name: "Criar curso" }).waitFor();
  await shot("admin");
  await btn("Criar curso");
  await page.getByLabel("Nome do curso").fill("Curso de teste");
  await page.getByLabel("Título do tópico").fill("Primeiro encontro");
  await page.getByLabel("Explicação").fill("Nova explicação.");
  await page.getByLabel("Publicar para").check();
  await btn("Salvar e publicar");
  await page.getByText("Curso publicado.", { exact: false }).waitFor();
  await btn("Liberar acesso");
  await page.locator(".ac-editor select").first().selectOption("aluna");
  await page.getByLabel("Curso de teste").check();
  await page.getByLabel(/Já recebi/).check();
  await page.getByLabel(/Valor recebido/).fill("80,50");
  page.once("dialog", (d) => d.accept());
  await btn("Confirmar liberação");
  await page.getByText(/Acesso liberado/).waitFor();
  await shot("admin-payments");
  await btn("Ver como aluna");
  await page.getByText("Curso de teste").waitFor();
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(dest);
  await page.getByText("Os primeiros passos").first().waitFor();
  await shot("mobile");
  await btn("Catálogo");
  await btn("Simular compra");
  await shot("checkout-mobile");
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
    true,
  );
  await btn("Cancelar");
  for (const tab of [
    "Catálogo",
    "Pagamentos",
    "abrir painel",
    "Ofertas",
    "Liberar acesso",
    "Cursos",
    "Criar curso",
  ]) {
    if (tab === "abrir painel") {
      await page.goto(dest + "?admin=1");
      continue;
    }
    await btn(tab);
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
      tab,
    );
  }
  await shot("editor");
  assert.deepEqual(report.runtimeErrors, []);
  await page.goto(dest + "?admin=1");
  await page.getByRole("button", { name: "Criar curso" }).waitFor();
  assert.ok(
    await page.locator(".ac-top img").evaluate((el) => el.naturalWidth > 0),
  );
  const row = page
    .locator(".ac-course")
    .filter({ hasText: "O cortejo de casamento" });
  await row.scrollIntoViewIfNeeded();
  await shot("draft-mobile");
  await row.getByRole("button", { name: "Visualizar" }).click();
  const movie = page.locator("video");
  await movie.waitFor();
  await movie.evaluate(async (v) => {
    v.muted = true;
    await v.play();
    v.currentTime = 21;
  });
  await page.waitForFunction(
    () => document.querySelector("video")?.readyState >= 2,
  );
  assert.equal(Math.round(await movie.evaluate((v) => v.duration)), 36);
  await movie.scrollIntoViewIfNeeded();
  await shot("movie-mobile");
  await btn("Voltar no histórico");
  await row.waitFor();
  await row.getByRole("button", { name: "Excluir curso" }).click();
  await shot("delete-mobile");
  await btn("Cancelar");
  await row.getByRole("button", { name: "Excluir curso" }).click();
  await btn("Mover para a lixeira");
  await page.getByText(/movido para a lixeira/).waitFor();
  await page.getByLabel("Mostrar").selectOption("trash");
  await btn("Restaurar curso");
  await row.waitFor();
  assert.deepEqual(report.runtimeErrors, []);
  console.log(
    "PASS histórico da aula, vídeo de exemplo, cancelar, excluir e restaurar.",
  );
  console.log(
    "PASS demonstração, compra, edição, liberação particular, celular e painel direto",
    dest,
  );
} catch (e) {
  console.error(serverLog.slice(-850));
  throw e;
} finally {
  server.kill();
  await browser?.close();
}

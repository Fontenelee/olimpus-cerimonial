import { chromium, request as playwrightRequest } from "playwright";
import AxeBuilder from "@axe-core/playwright";
import { spawn } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import assert from "node:assert/strict";
const base = "http://127.0.0.1:3002";
const dataDir = resolve("../../work", `portal-test-${Date.now()}`);
await mkdir(dataDir, { recursive: true });
await mkdir("test-results/portal", { recursive: true });
const server = spawn(process.execPath, ["scripts/start.mjs"], {
  env: {
    ...process.env,
    PORT: "3002",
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
async function check(name, run) {
  try {
    await run();
    report.checks.push({ name, passed: true });
    console.log("PASS", name);
  } catch (e) {
    report.checks.push({ name, passed: false, error: e.message });
    console.log("FAIL", name, e.message);
  }
}
const client = () =>
  playwrightRequest.newContext({
    baseURL: base,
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
// Isolated fixture only: separate auth behavior tests from signup burst limits.
function resetFixtureSignupLimit() {
  const db = new DatabaseSync(resolve(dataDir, "olimpus.sqlite"));
  db.prepare("DELETE FROM rateLimit WHERE key LIKE ?").run("%sign-up/email%");
  db.close();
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
  const teammate = await client();
  await check("Visitante não acessa a API de conversas", async () =>
    assert.equal((await json(anon, "/api/portal")).status, 401),
  );
  await check("Cadastro rejeita CPF inválido no servidor", async () => {
    assert.equal(
      (
        await json(anon, "/api/auth/sign-up/email", "POST", {
          name: "Inválido",
          email: "invalido@olimpus.test",
          contactPhone: "61990001009",
          cpf: "11111111111",
          password,
          privacyAccepted: true,
          username: "5561990001009",
        })
      ).status,
      400,
    );
  });
  const owner = account(1, "Camila — teste");
  const a = account(2, "Marina — teste");
  const b = account(3, "Rafael — teste");
  const member = account(4, "Lívia — teste");
  let registration;
  await check(
    "Cadastro real cria conta de cliente e não devolve dados privados",
    async () => {
      registration = await signUp(admin, owner);
      assert.equal(registration.user.role, "client");
      for (const key of [
        "cpf",
        "cpfEncrypted",
        "cpfHash",
        "cpfLastTwo",
        "phone",
        "password",
      ])
        assert.equal(registration.user[key], undefined);
    },
  );
  await check("Configuração local cria apenas uma administradora", async () => {
    assert.equal(
      (await json(admin, "/api/portal/setup", "POST", {})).status,
      200,
    );
    assert.equal(
      (await json(admin, "/api/portal/setup", "POST", {})).status,
      409,
    );
  });
  await signUp(lead, a);
  await signUp(other, b);
  await signUp(teammate, member);
  await check(
    "Cliente não consegue promover o próprio papel pelo cadastro ou atualização",
    async () => {
      resetFixtureSignupLimit();
      const attempt = await json(lead, "/api/auth/update-user", "POST", {
        role: "admin",
      });
      assert.ok([200, 400].includes(attempt.status));
      assert.equal(
        (await json(lead, "/api/portal")).body.viewer.role,
        "client",
      );
      const { phone, ...data } = account(8, "Papel inválido — teste");
      const response = await json(anon, "/api/auth/sign-up/email", "POST", {
        ...data,
        contactPhone: phone,
        username: "55" + phone,
        role: "admin",
      });
      assert.equal(response.status, 200);
      assert.equal(response.body.user.role, "client");
      assert.equal(
        (await json(anon, "/api/portal")).body.viewer.role,
        "client",
      );
    },
  );
  const leadState = (await json(lead, "/api/portal")).body;
  const otherState = (await json(other, "/api/portal")).body;
  await json(teammate, "/api/portal");
  const id = leadState.conversations?.[0]?.id;
  const otherId = otherState.conversations?.[0]?.id;
  assert.ok(id && otherId);
  await check(
    "Cada lead tem conversa distinta; CPF aparece somente mascarado",
    async () => {
      assert.notEqual(id, otherId);
      assert.equal(leadState.conversations.length, 1);
      assert.equal(leadState.conversations[0].ownerId, leadState.viewer.id);
      assert.match(leadState.viewer.cpfMasked, /^\*\*\*\.\*\*\*\.\*\*\*-\d\d$/);
    },
  );
  await check(
    "Cliente não lê, escreve ou altera conversa de outro cliente",
    async () => {
      assert.equal(
        (await json(lead, `/api/portal/conversations/${otherId}`)).status,
        404,
      );
      assert.equal(
        (
          await json(
            lead,
            `/api/portal/conversations/${otherId}/messages`,
            "POST",
            { body: "Não pode chegar", clientId: randomUUID() },
          )
        ).status,
        404,
      );
      assert.equal(
        (
          await json(lead, `/api/portal/conversations/${otherId}`, "PATCH", {
            stage: "cliente",
          })
        ).status,
        404,
      );
    },
  );
  await check(
    "Grupo da equipe e gestão de integrantes são inacessíveis ao cliente",
    async () => {
      assert.equal(
        (await json(lead, "/api/portal/conversations/equipe-interna")).status,
        404,
      );
      assert.equal(
        (
          await json(
            lead,
            "/api/portal/conversations/equipe-interna/messages",
            "POST",
            { body: "Bloqueada", clientId: randomUUID() },
          )
        ).status,
        404,
      );
      assert.equal((await json(lead, "/api/portal/team")).status, 403);
      assert.equal(
        (
          await json(lead, "/api/portal/team", "POST", {
            email: b.email,
            action: "add",
          })
        ).status,
        403,
      );
    },
  );
  await check("Origem externa é rejeitada nas mutações", async () => {
    const r = await lead.post(`/api/portal/conversations/${id}/messages`, {
      headers: { origin: "https://origem-invalida.example" },
      data: { body: "CSRF", clientId: randomUUID() },
    });
    assert.equal(r.status(), 403);
  });
  const firstId = randomUUID();
  let messageId;
  await check(
    "Mensagem persiste; repetir a mesma tentativa não duplica",
    async () => {
      const first = await json(
        lead,
        `/api/portal/conversations/${id}/messages`,
        "POST",
        {
          body: "Olá! Estamos planejando nosso casamento para o próximo ano, em Brasília.",
          clientId: firstId,
        },
      );
      assert.equal(first.status, 200);
      messageId = first.body.id;
      const second = await json(
        lead,
        `/api/portal/conversations/${id}/messages`,
        "POST",
        {
          body: "Olá! Estamos planejando nosso casamento para o próximo ano, em Brasília.",
          clientId: firstId,
        },
      );
      assert.equal(second.body.id, messageId);
      assert.equal(
        (
          await json(lead, `/api/portal/conversations/${id}/messages`, "POST", {
            body: "Conteúdo diferente",
            clientId: firstId,
          })
        ).status,
        409,
      );
      assert.equal(
        (await json(admin, `/api/portal/conversations/${id}`)).body.messages
          .length,
        1,
      );
    },
  );
  await check(
    "Leitura é registrada e não aceita uma mensagem de outra conversa",
    async () => {
      assert.equal(
        (
          await json(admin, `/api/portal/conversations/${id}/read`, "POST", {
            lastMessageId: messageId,
          })
        ).status,
        200,
      );
      assert.equal(
        (await json(lead, `/api/portal/conversations/${id}`)).body
          .counterpartRead,
        messageId,
      );
      assert.equal(
        (
          await json(
            other,
            `/api/portal/conversations/${otherId}/read`,
            "POST",
            { lastMessageId: messageId },
          )
        ).status,
        400,
      );
    },
  );
  await json(admin, `/api/portal/conversations/${id}/messages`, "POST", {
    body: "Olá, Marina! Que bom receber vocês. Me conte: já escolheram a data e o local da celebração?",
    clientId: randomUUID(),
  });
  await json(lead, `/api/portal/conversations/${id}/messages`, "POST", {
    body: "Ainda estamos começando. Pensamos em uma cerimônia para cerca de 150 pessoas. Queremos entender a assessoria completa.",
    clientId: randomUUID(),
  });
  await check(
    "Equipe organiza o lead; notas internas não aparecem para o cliente",
    async () => {
      assert.equal(
        (
          await json(admin, `/api/portal/conversations/${id}`, "PATCH", {
            stage: "proposta",
            internalNotes:
              "Nota interna de teste: entender prioridades do casal.",
            event: {
              eventType: "Casamento",
              eventDate: "2027-09-18",
              city: "Brasília, DF",
              guests: "150 pessoas",
            },
          })
        ).status,
        200,
      );
      const detail = (await json(lead, `/api/portal/conversations/${id}`)).body;
      assert.equal(detail.conversation.stage, undefined);
      assert.equal(detail.conversation.internalNotes, undefined);
      assert.equal(
        (
          await json(lead, `/api/portal/conversations/${id}`, "PATCH", {
            internalNotes: "tentativa",
          })
        ).status,
        403,
      );
    },
  );
  await check(
    "Administração adiciona integrante; pessoa entra no grupo após novo login",
    async () => {
      assert.equal(
        (
          await json(admin, "/api/portal/team", "POST", {
            email: member.email,
            action: "add",
          })
        ).status,
        200,
      );
      assert.equal((await json(teammate, "/api/portal")).status, 401);
      assert.equal(
        (
          await json(teammate, "/api/auth/sign-in/email", "POST", {
            email: member.email,
            password,
          })
        ).status,
        200,
      );
      assert.equal(
        (await json(teammate, "/api/portal/conversations/equipe-interna"))
          .status,
        200,
      );
      assert.equal(
        (
          await json(teammate, "/api/portal/team", "POST", {
            email: b.email,
            action: "add",
          })
        ).status,
        403,
      );
    },
  );
  await json(
    admin,
    "/api/portal/conversations/equipe-interna/messages",
    "POST",
    {
      body: "Equipe, este é nosso espaço interno para alinhar os próximos atendimentos.",
      clientId: randomUUID(),
    },
  );
  await json(
    teammate,
    "/api/portal/conversations/equipe-interna/messages",
    "POST",
    {
      body: "Combinado! Vou acompanhar as conversas e atualizar os próximos passos por aqui.",
      clientId: randomUUID(),
    },
  );
  await check("Senha tem hash e CPF tem criptografia no banco", async () => {
    const db = new DatabaseSync(resolve(dataDir, "olimpus.sqlite"));
    const user = db
      .prepare("SELECT cpfEncrypted,cpfHash FROM user WHERE email=?")
      .get(a.email);
    assert.notEqual(user.cpfEncrypted, a.cpf);
    assert.ok(user.cpfEncrypted.length > 30);
    assert.equal(user.cpfHash.length, 64);
    const acc = db
      .prepare(
        "SELECT password FROM account JOIN user ON account.userId=user.id WHERE user.email=?",
      )
      .get(a.email);
    assert.notEqual(acc.password, password);
    assert.ok(acc.password.length > 60);
    db.close();
  });
  browser = await chromium.launch({ channel: "msedge", headless: true });
  const clientContext = await browser.newContext({
    storageState: await lead.storageState(),
    viewport: { width: 1440, height: 980 },
    reducedMotion: "reduce",
  });
  const clientPage = await clientContext.newPage();
  const adminContext = await browser.newContext({
    storageState: await admin.storageState(),
    viewport: { width: 1440, height: 980 },
    reducedMotion: "reduce",
  });
  const adminPage = await adminContext.newPage();
  const guestContext = await browser.newContext({
    viewport: { width: 1440, height: 980 },
    reducedMotion: "reduce",
  });
  const guest = await guestContext.newPage();
  for (const p of [clientPage, adminPage, guest])
    p.on("pageerror", (e) => report.runtimeErrors.push(e.message));
  await check(
    "Login e cadastro renderizam; Google fica indisponível sem credenciais",
    async () => {
      await guest.goto(base + "/entrar/");
      assert.equal(
        await guest
          .getByRole("button", { name: "Continuar com Google" })
          .isDisabled(),
        true,
      );
      await guest.screenshot({
        path: "test-results/portal/login-desktop.png",
        fullPage: true,
      });
      await guest.goto(base + "/cadastro/");
      await guest.screenshot({
        path: "test-results/portal/cadastro-desktop.png",
        fullPage: true,
      });
      report.axe.push({
        page: "cadastro",
        violations: (
          await new AxeBuilder({ page: guest })
            .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
            .analyze()
        ).violations,
      });
    },
  );
  await check(
    "Meu perfil salva fotos e nomes privados e mantém os dados do evento",
    async () => {
      const path = "/api/portal/couple";
      assert.equal((await json(guestContext.request, base + path)).status, 401);
      assert.equal((await json(admin, path)).status, 403);
      const before = (await json(lead, path)).body;
      assert.equal(before.event.city, "Brasília, DF");
      const form = { ...before, originalEvent: before.event };
      assert.equal((await json(other, path, "PUT", form)).status, 403);
      assert.equal(
        (
          await json(lead, path, "PUT", {
            ...form,
            userId: otherState.viewer.id,
          })
        ).status,
        400,
      );
      assert.equal(
        (
          await json(lead, path, "PUT", {
            ...form,
            portrait: "data:image/webp;base64,dGVzdA==",
          })
        ).status,
        400,
      );
      await clientPage.goto(base + "/");
      assert.equal(await clientPage.locator('a[href*="/admin"]').count(), 0);
      await clientPage
        .getByRole("link", { name: "Meu perfil", exact: true })
        .click();
      await clientPage.waitForURL(/\/area\/perfil\/?$/);
      await clientPage.getByLabel("Seu nome", { exact: true }).fill("Mari");
      await clientPage.getByLabel("Nome do cônjuge").fill("Alex");
      await clientPage
        .getByLabel("Nossa história")
        .fill("Nossa história privada.");
      await clientPage.getByLabel("Previsão de convidados").fill("152");
      await clientPage
        .locator("input#portrait")
        .setInputFiles("public/images/column-static.webp");
      await clientPage
        .getByRole("button", { name: "Remover foto do titular" })
        .waitFor();
      await clientPage
        .locator("input#partnerPortrait")
        .setInputFiles("public/images/column-static.webp");
      await clientPage
        .getByRole("button", { name: "Remover foto do cônjuge" })
        .waitFor();
      await clientPage.getByRole("button", { name: "Salvar perfil" }).click();
      await clientPage.getByText("Perfil salvo.", { exact: true }).waitFor();
      await clientPage.reload();
      await clientPage.locator(".cp-photo img").first().waitFor();
      assert.equal(await clientPage.locator(".cp-photo img").count(), 2);
      assert.equal(
        await clientPage.getByLabel("Nome do cônjuge").inputValue(),
        "Alex",
      );
      const saved = (await json(lead, path)).body;
      assert.equal(saved.displayName, "Mari");
      assert.ok(saved.portrait.startsWith("data:image/webp;base64,"));
      assert.equal((await json(lead, path, "PUT", form)).status, 409);
      const otherUser = (await json(other, path + "?id=" + leadState.viewer.id))
        .body;
      assert.equal(otherUser.partnerName, "");
      assert.equal(otherUser.portrait, null);
      const details = (await json(admin, "/api/portal/conversations/" + id))
        .body.conversation;
      assert.equal(details.guests, "152");
      assert.equal(details.internalNotes.startsWith("Nota interna"), true);
      assert.equal(details.partnerName, undefined);
      assert.equal(
        (await json(lead, "/api/portal")).body.conversations[0].stage,
        undefined,
      );
      await clientPage
        .getByRole("button", { name: "Remover foto do cônjuge" })
        .click();
      await clientPage.getByRole("button", { name: "Salvar perfil" }).click();
      await clientPage.getByText("Perfil salvo.", { exact: true }).waitFor();
      assert.equal((await json(lead, path)).body.partnerPortrait, null);
      const audit = await new AxeBuilder({ page: clientPage })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
      assert.deepEqual(
        audit.violations.map((item) => item.id),
        [],
      );
    },
  );
  await check(
    "Clientes não visualizam ferramentas de administração nem por endereço direto",
    async () => {
      await clientPage.goto(base + "/admin/");
      await clientPage.getByRole("heading", { name: "Meu perfil" }).waitFor();
      assert.equal(await clientPage.locator(".cms-shell").count(), 0);
      for (const url of [
        "/cursos-demonstracao/?admin=1",
        "/area/cursos/?cliente=1&admin=1",
      ]) {
        await clientPage.goto(base + url);
        await clientPage
          .getByText("Biblioteca Olimpus", { exact: true })
          .first()
          .waitFor();
        assert.equal(
          await clientPage
            .getByText(
              /Administrar site|Testar administração|Gerenciar equipe|Criar curso|Liberar acesso/,
            )
            .count(),
          0,
        );
      }
      await adminPage.goto(base + "/admin/");
      await adminPage.locator(".cms-shell").waitFor();
    },
  );
  await clientPage.goto(base + "/area/");
  await clientPage.getByLabel("Sua mensagem", { exact: true }).waitFor();
  await adminPage.goto(base + "/area/");
  await adminPage.getByRole("button", { name: /Marina — teste/ }).click();
  await adminPage.getByLabel("Sua mensagem", { exact: true }).waitFor();
  await check(
    "Conversa funciona entre dois navegadores, sem envio externo",
    async () => {
      await clientPage.bringToFront();
      await clientPage
        .getByLabel("Sua mensagem", { exact: true })
        .fill("Podemos conversar sobre os próximos passos?");
      await clientPage
        .getByRole("button", { name: "Enviar mensagem", exact: true })
        .click();
      await adminPage.bringToFront();
      await adminPage
        .locator(".message-feed")
        .getByText("Podemos conversar sobre os próximos passos?", {
          exact: true,
        })
        .waitFor();
      await adminPage
        .getByLabel("Sua mensagem", { exact: true })
        .fill("Claro! Vamos entender juntos o que faz sentido para vocês.");
      await adminPage
        .getByRole("button", { name: "Enviar mensagem", exact: true })
        .click();
      await clientPage.bringToFront();
      await clientPage
        .locator(".message-feed")
        .getByText(
          "Claro! Vamos entender juntos o que faz sentido para vocês.",
          { exact: true },
        )
        .waitFor();
    },
  );
  await check("Rascunho preservado ao trocar de conversa", async () => {
    await adminPage
      .getByLabel("Sua mensagem", { exact: true })
      .fill("Rascunho ainda não enviado");
    await adminPage.getByRole("button", { name: /Grupo da equipe/ }).click();
    await adminPage.getByRole("button", { name: /Marina — teste/ }).click();
    assert.equal(
      await adminPage.getByLabel("Sua mensagem", { exact: true }).inputValue(),
      "Rascunho ainda não enviado",
    );
    await adminPage.getByLabel("Sua mensagem", { exact: true }).fill("");
  });
  for (const width of [360, 390, 768, 1440]) {
    await adminPage
      .locator(".message-feed")
      .getByText("Claro! Vamos entender juntos o que faz sentido para vocês.", {
        exact: true,
      })
      .waitFor();
    await clientPage
      .locator(".message-feed")
      .getByText("Claro! Vamos entender juntos o que faz sentido para vocês.", {
        exact: true,
      })
      .waitFor();
    await adminPage.setViewportSize({ width, height: width < 768 ? 844 : 980 });
    await adminPage.evaluate(() => document.fonts.ready);
    await adminPage.screenshot({
      path: `test-results/portal/equipe-${width}.png`,
      fullPage: true,
    });
    const horizontal = await adminPage.evaluate(
      () => document.documentElement.scrollWidth,
    );
    report.viewports.push({ page: "equipe", width, scrollWidth: horizontal });
    await clientPage.setViewportSize({
      width,
      height: width < 768 ? 844 : 980,
    });
    await clientPage.screenshot({
      path: `test-results/portal/cliente-${width}.png`,
      fullPage: true,
    });
    report.viewports.push({
      page: "cliente",
      width,
      scrollWidth: await clientPage.evaluate(
        () => document.documentElement.scrollWidth,
      ),
    });
  }
  await adminPage.setViewportSize({ width: 1440, height: 980 });
  await adminPage.getByRole("button", { name: "Sobre o evento" }).click();
  await adminPage.screenshot({
    path: "test-results/portal/evento-desktop.png",
    fullPage: true,
  });
  await adminPage.getByRole("button", { name: /Grupo da equipe/ }).click();
  await adminPage
    .getByText(
      "Equipe, este é nosso espaço interno para alinhar os próximos atendimentos.",
      { exact: true },
    )
    .waitFor();
  await adminPage.screenshot({
    path: "test-results/portal/grupo-desktop.png",
    fullPage: true,
  });
  await guest.setViewportSize({ width: 390, height: 844 });
  await guest.goto(base + "/entrar/");
  await guest.screenshot({
    path: "test-results/portal/login-mobile.png",
    fullPage: true,
  });
  await guest.goto(base + "/cadastro/");
  await guest.screenshot({
    path: "test-results/portal/cadastro-mobile.png",
    fullPage: true,
  });
  report.axe.push({
    page: "equipe",
    violations: (
      await new AxeBuilder({ page: adminPage })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze()
    ).violations,
  });
  report.axe.push({
    page: "cliente",
    violations: (
      await new AxeBuilder({ page: clientPage })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze()
    ).violations,
  });
  await check("Layout sem overflow horizontal em quatro larguras", () => {
    for (const v of report.viewports) assert.equal(v.scrollWidth, v.width);
  });
  await check("Axe sem violações nas telas testadas", () =>
    assert.deepEqual(
      report.axe.flatMap((a) =>
        a.violations.map((v) => ({
          page: a.page,
          id: v.id,
          nodes: v.nodes.map((n) => n.target),
        })),
      ),
      [],
    ),
  );
  await check("Texto digitado durante o envio é preservado", async () => {
    await adminPage.bringToFront();
    await adminPage.getByRole("button", { name: /Marina — teste/ }).click();
    let release, acknowledge;
    const gate = new Promise((resolve) => {
      release = resolve;
    });
    const posted = new Promise((resolve) => {
      acknowledge = resolve;
    });
    await adminPage.route(
      `**/api/portal/conversations/${id}/messages`,
      async (route) => {
        const response = await route.fetch();
        acknowledge();
        await gate;
        await route.fulfill({ response });
      },
      { times: 1 },
    );
    const composer = adminPage.getByLabel("Sua mensagem", { exact: true });
    await composer.fill("Mensagem para testar rascunho");
    await adminPage
      .getByRole("button", { name: "Enviar mensagem", exact: true })
      .click();
    await posted;
    await composer.fill("Continuação preservada");
    release();
    await adminPage
      .locator(".message-feed")
      .getByText("Mensagem para testar rascunho", { exact: true })
      .waitFor();
    assert.equal(await composer.inputValue(), "Continuação preservada");
    await composer.fill("");
  });
  await check(
    "Falha ao atualizar após salvar não informa falha de envio",
    async () => {
      const path = `**/api/portal/conversations/${id}`;
      await adminPage.route(path, (route) =>
        route.fulfill({
          status: 503,
          contentType: "application/json",
          body: JSON.stringify({ error: "Falha simulada de atualização" }),
        }),
      );
      await adminPage
        .getByLabel("Sua mensagem", { exact: true })
        .fill("Mensagem salva antes da falha de atualização");
      await adminPage
        .getByRole("button", { name: "Enviar mensagem", exact: true })
        .click();
      await adminPage.locator(".connection-status").waitFor();
      assert.equal(await adminPage.locator(".composer-error").count(), 0);
      assert.ok(
        (
          await json(lead, `/api/portal/conversations/${id}`)
        ).body.messages.some(
          (m) => m.body === "Mensagem salva antes da falha de atualização",
        ),
      );
      await adminPage.unroute(path);
    },
  );
  await check(
    "Voltar para a lista no celular permanece após atualização",
    async () => {
      await clientPage.bringToFront();
      await clientPage.setViewportSize({ width: 390, height: 844 });
      await clientPage
        .getByRole("button", { name: "Voltar para conversas" })
        .click();
      await clientPage.waitForTimeout(4000);
      assert.equal(
        await clientPage.getByLabel("Sua mensagem", { exact: true }).count(),
        0,
      );
      await clientPage.getByRole("button", { name: /Equipe Olimpus/ }).click();
      await clientPage.getByLabel("Sua mensagem", { exact: true }).waitFor();
    },
  );
  await check("Mensagens são texto, sem execução de HTML", async () => {
    await json(admin, `/api/portal/conversations/${id}/messages`, "POST", {
      body: "<img src=x onerror=alert(1)>",
      clientId: randomUUID(),
    });
    await clientPage.bringToFront();
    await clientPage
      .locator(".message-feed")
      .getByText("<img src=x onerror=alert(1)>", { exact: true })
      .waitFor();
    assert.equal(await clientPage.locator(".message-feed img").count(), 0);
  });
  await check(
    "Cadastro pela tela e entrada com telefone funcionam; senha errada mantém o formulário",
    async () => {
      resetFixtureSignupLimit();
      const fresh = account(5, "Cadastro pela tela — teste");
      await guest.setViewportSize({ width: 1440, height: 980 });
      await guest.goto(base + "/cadastro");
      for (const key of ["name", "cpf", "phone", "email", "password"])
        await guest.locator(`input[name="${key}"]`).fill(fresh[key]);
      await guest.locator('input[name="privacy"]').check();
      await guest
        .getByRole("button", { name: "Criar minha conta", exact: true })
        .click();
      await guest.waitForURL(/\/area\/perfil\/?$/);
      await guest.getByLabel("Nome do cônjuge").fill("Ariel");
      await guest.getByRole("button", { name: "Salvar perfil" }).click();
      await guest.getByText("Perfil salvo.", { exact: true }).waitFor();
      await guest.getByRole("link", { name: "Conversas" }).click();
      await guest.getByLabel("Sua mensagem", { exact: true }).waitFor();
      await guest.getByRole("button", { name: "Sair da conta" }).click();
      await guest.waitForURL(/\/entrar\/?$/);
      await guest.locator('input[name="login"]').fill(fresh.phone);
      await guest.locator('input[name="password"]').fill("senha-incorreta-123");
      await guest.getByRole("button", { name: "Entrar", exact: true }).click();
      await guest.getByRole("alert").waitFor();
      assert.match(guest.url(), /\/entrar/);
      assert.equal(
        await guest.locator('input[name="login"]').inputValue(),
        fresh.phone,
      );
      await guest.locator('input[name="password"]').fill(password);
      await guest.getByRole("button", { name: "Entrar", exact: true }).click();
      await guest.waitForURL(/\/area\/perfil\/?$/);
      await guest.getByLabel("Nome do cônjuge").waitFor();
      assert.equal(
        await guest.getByLabel("Nome do cônjuge").inputValue(),
        "Ariel",
      );
      await guest.getByRole("link", { name: "Conversas" }).click();
      await guest.getByLabel("Sua mensagem", { exact: true }).waitFor();
    },
  );
  await check(
    "Histórico recupera mensagens antigas sem duplicar ou reiniciar paginação",
    async () => {
      const db = new DatabaseSync(resolve(dataDir, "olimpus.sqlite"));
      const insert = db.prepare(
        "INSERT INTO message(conversationId,senderId,body,clientId,createdAt) VALUES(?,?,?,?,?)",
      );
      for (let index = 0; index < 110; index++)
        insert.run(
          otherId,
          otherState.viewer.id,
          "Histórico de teste " + index,
          randomUUID(),
          Date.now() + index,
        );
      db.close();
      const latest = (await json(other, `/api/portal/conversations/${otherId}`))
        .body;
      assert.equal(latest.messages.length, 100);
      assert.equal(latest.hasMore, true);
      const earlier = (
        await json(
          other,
          `/api/portal/conversations/${otherId}?before=${latest.messages[0].id}`,
        )
      ).body;
      assert.equal(earlier.messages.length, 10);
      assert.equal(earlier.hasMore, false);
      assert.equal(
        new Set([...earlier.messages, ...latest.messages].map((m) => m.id))
          .size,
        110,
      );
      await adminPage.bringToFront();
      await adminPage.getByRole("button", { name: /Rafael — teste/ }).click();
      await adminPage
        .getByRole("button", { name: "Ver mensagens anteriores" })
        .click();
      await adminPage
        .locator(".message-feed")
        .getByText("Histórico de teste 0", { exact: true })
        .waitFor();
      await adminPage.waitForTimeout(2800);
      assert.equal(
        await adminPage
          .getByRole("button", { name: "Ver mensagens anteriores" })
          .count(),
        0,
      );
    },
  );
  await check("Limite de envio rejeita excesso", async () => {
    let denied = false;
    for (let i = 0; i < 42; i++) {
      const r = await json(
        other,
        `/api/portal/conversations/${otherId}/messages`,
        "POST",
        { body: "Verificação de limite " + i, clientId: randomUUID() },
      );
      if (r.status === 429) {
        denied = true;
        break;
      }
    }
    assert.equal(denied, true);
  });
  await check(
    "Remover integrante revoga sessão e acesso ao grupo",
    async () => {
      assert.equal(
        (
          await json(admin, "/api/portal/team", "POST", {
            email: member.email,
            action: "remove",
          })
        ).status,
        200,
      );
      assert.equal((await json(teammate, "/api/portal")).status, 401);
      assert.equal(
        (
          await json(teammate, "/api/auth/sign-in/email", "POST", {
            email: member.email,
            password,
          })
        ).status,
        200,
      );
      assert.equal(
        (await json(teammate, "/api/portal/conversations/equipe-interna"))
          .status,
        404,
      );
    },
  );
  await check(
    "Sair invalida a sessão; senha incorreta é rejeitada",
    async () => {
      assert.equal(
        (await json(lead, "/api/auth/sign-out", "POST", {})).status,
        200,
      );
      assert.equal((await json(lead, "/api/portal")).status, 401);
      assert.equal(
        (
          await json(lead, "/api/auth/sign-in/email", "POST", {
            email: a.email,
            password: "senha-incorreta-123",
          })
        ).status,
        401,
      );
    },
  );
  await check("Sem erros de execução no navegador", () =>
    assert.deepEqual(report.runtimeErrors, []),
  );
  for (const ctx of [anon, admin, lead, other, teammate]) await ctx.dispose();
} catch (error) {
  report.checks.push({
    name: "Execução completa",
    passed: false,
    error: error.message,
  });
  console.log("FALHA", error.message);
  await writeFile(resolve(dataDir, "server.log"), serverLog);
} finally {
  if (browser) await browser.close();
  server.kill();
  await writeFile(
    "test-results/portal/report.json",
    JSON.stringify(report, null, 2),
  );
}
console.log(
  JSON.stringify(
    {
      passed: report.checks.filter((c) => c.passed).length,
      total: report.checks.length,
      report: "test-results/portal/report.json",
    },
    null,
    2,
  ),
);
if (report.checks.some((c) => !c.passed)) process.exitCode = 1;

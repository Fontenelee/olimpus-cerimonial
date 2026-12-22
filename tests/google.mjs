import { chromium, request as playwrightRequest } from "playwright";
import AxeBuilder from "@axe-core/playwright";
import { spawn } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import assert from "node:assert/strict";
const base = "http://127.0.0.1:3019";
const dataDir = resolve("../../work", `academy-test-${Date.now()}`);
await mkdir(dataDir, { recursive: true });
await mkdir("test-results/courses", { recursive: true });
const server = spawn(process.execPath, ["scripts/start.mjs"], {
  env: {
    ...process.env,
    PORT: "3019",
    BETTER_AUTH_URL: base,
    OLIMPUS_LOCAL_MODE: "true",
    OLIMPUS_DATA_DIR: dataDir,
    BETTER_AUTH_SECRET: randomBytes(48).toString("hex"),
    OLIMPUS_DATA_KEY: randomBytes(32).toString("hex"),
    GOOGLE_CLIENT_ID: "local-olimpus.apps.googleusercontent.com",
    GOOGLE_CLIENT_SECRET: randomBytes(32).toString("hex"),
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
    timeout: 110000,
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

  const ctx = await client();
  const cb = base + "/api/auth/callback/google";
  browser = await chromium.launch({ channel: "msedge", headless: true });
  const tab = await browser.newPage();
  const hits = [];
  await tab.route("https://accounts.google.com/**", async (route) => {
    hits.push(new URL(route.request().url()));
    await route.fulfill({
      status: 200,
      contentType: "text/plain",
      body: "Simulação local",
    });
  });
  for (const start of ["/entrar?destino=cursos", "/cadastro"]) {
    await tab.goto(base + start);
    const btn = tab.getByRole("button", { name: "Continuar com Google" });
    assert.equal(await btn.isEnabled(), true);
    await btn.click();
    await tab.waitForURL("https://accounts.google.com/**");
    const params = hits.at(-1).searchParams;
    assert.equal(
      params.get("client_id"),
      "local-olimpus.apps.googleusercontent.com",
    );
    assert.equal(params.get("redirect_uri"), cb);
    const state = params.get("state");
    assert.ok(state);
    await tab.goto(
      cb + "?error=access_denied&state=" + encodeURIComponent(state),
    );
    await tab.getByText(/autorização do Google foi cancelada/).waitFor();
  }
  console.log(
    "PASS Google simulado. Início nos dois formulários, retorno e cancelamento.",
  );
  const person = account(5, "Marina Teste");
  const { user } = await signUp(ctx, person);
  // Reproduce the incomplete local profile that follows first OAuth sign-in.
  const db = new DatabaseSync(resolve(dataDir, "olimpus.sqlite"));
  db.prepare(
    "UPDATE user SET phone=NULL,cpfHash=NULL,username=NULL WHERE id=?",
  ).run(user.id);
  db.close();
  const p = await browser.newPage({ storageState: await ctx.storageState() });
  await p.goto(base + "/area/cursos");
  await p.getByLabel("CPF").fill(person.cpf);
  await p.getByLabel("Telefone com DDD").fill(person.phone);
  await p.getByRole("checkbox").check();
  await p.getByRole("button", { name: /Concluir cadastro/ }).click();
  await p.getByRole("heading", { name: "Meus cursos" }).waitFor();
  console.log("PASS perfil incompleto e retorno à biblioteca.");
} finally {
  server.kill();
  await browser?.close();
}

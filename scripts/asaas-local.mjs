import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { randomUUID } from "node:crypto";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { resolve } from "node:path";

async function main() {
  const env = parseEnv(readFileSync(".env.local", "utf8"));
  if (
    env.OLIMPUS_LOCAL_MODE !== "true" ||
    !/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(env.BETTER_AUTH_URL)
  )
    throw Error();
  if (!process.stdin.isTTY) throw Error();
  console.log(
    "Olimpus | Asaas Sandbox\nUse a chave da conta de testes. A chave de produção é recusada.\nCole a chave e pressione Enter. O texto fica oculto.",
  );
  const rl = createInterface({
    input: process.stdin,
    output: new Writable({
      write(_chunk, _enc, cb) {
        cb();
      },
    }),
    terminal: true,
    historySize: 0,
  });
  let key;
  try {
    key = (await rl.question("")).trim();
  } finally {
    rl.close();
  }
  if (!/^\$aact_hmlg_\S{20,}$/.test(key)) throw Error();
  const check = await fetch(
    "https://api-sandbox.asaas.com/v3/payments?limit=1",
    {
      headers: { access_token: key, "User-Agent": "Olimpus-Cerimonial/2.4" },
      redirect: "error",
      signal: AbortSignal.timeout(10000),
    },
  );
  await check.body?.cancel();
  if (!check.ok) throw Error();
  const dir = resolve(env.OLIMPUS_DATA_DIR || "data");
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const file = resolve(dir, ".asaas-sandbox"),
    tmp = file + "-" + randomUUID();
  writeFileSync(tmp, key, { mode: 0o600, flag: "wx" });
  renameSync(tmp, file);
  console.log(
    "Conta de teste validada. Reabra o catálogo da Olimpus para testar Pix ou cartão.",
  );
}
main().catch(() => {
  console.error(
    "Não foi possível conectar. Confira a instalação local, a conexão e a chave Sandbox. A configuração anterior foi preservada.",
  );
  process.exitCode = 1;
});

import { readFileSync, writeFileSync, renameSync } from "node:fs";
import { resolve, relative, isAbsolute } from "node:path";
import { parseEnv } from "node:util";
import { randomUUID } from "node:crypto";

function configure() {
  const production = process.argv[2] === "--servidor";
  const file = resolve(production ? ".env.production" : ".env.local");
  const initial = readFileSync(file, "utf8");
  const env = parseEnv(initial);
  const origin = env.BETTER_AUTH_URL;
  if (production) {
    const url = new URL(origin);
    if (
      env.OLIMPUS_LOCAL_MODE !== "false" ||
      url.protocol !== "https:" ||
      url.origin !== origin ||
      url.hostname.endsWith(".github.io")
    )
      throw Error("Confira a origem HTTPS do servidor.");
  } else if (
    env.OLIMPUS_LOCAL_MODE !== "true" ||
    !/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(origin)
  )
    throw Error("Execute este utilitário apenas na instalação local.");
  const uri = origin + "/api/auth/callback/google";
  console.log("Endereço de retorno a cadastrar no Google Cloud", uri);
  const input = process.argv[production ? 3 : 2];
  if (!input) {
    console.log(
      "Informe o caminho para o JSON de um cliente Web do Google, fora da pasta do site.",
    );
    return;
  }
  const delta = relative(process.cwd(), resolve(input));
  if (!delta.startsWith("..") && !isAbsolute(delta))
    throw Error("Mantenha as credenciais fora do projeto.");
  let config;
  try {
    config = JSON.parse(readFileSync(input, "utf8")).web;
  } catch {
    throw Error(
      "Não consegui ler o arquivo indicado. Baixe o JSON no Google Cloud.",
    );
  }
  if (
    !config ||
    !/^[-\w]+\.apps\.googleusercontent\.com$/.test(config.client_id) ||
    !/^[-\w]{10,}$/.test(config.client_secret) ||
    !Array.isArray(config.redirect_uris) ||
    !config.redirect_uris.includes(uri)
  )
    throw Error(
      "Confira o tipo Aplicativo da Web e o endereço de retorno. Baixe o JSON novamente após salvar.",
    );
  const next =
    initial
      .split(/\r?\n/)
      .filter(
        (l) => !/^\s*(?:export\s+)?GOOGLE_CLIENT_(?:ID|SECRET)\s*=/.test(l),
      )
      .join("\n")
      .trimEnd() +
    "\nGOOGLE_CLIENT_ID=" +
    config.client_id +
    "\nGOOGLE_CLIENT_SECRET=" +
    config.client_secret +
    "\n";
  const tmp = file + "." + randomUUID();
  writeFileSync(tmp, next, { flag: "wx", mode: 0o600 });
  renameSync(tmp, file);
  console.log(
    "Credenciais do Google importadas. Reinicie o servidor e teste em",
    origin,
  );
}
try {
  configure();
} catch (e) {
  console.error(
    e.code
      ? "Confira o arquivo de configuração e as permissões de leitura e escrita."
      : e.message,
  );
  process.exitCode = 1;
}

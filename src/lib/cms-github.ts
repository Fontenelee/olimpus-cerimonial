import { validateContent, type SiteContent } from "./cms-schema.ts";
export const repository = "Fontenelee/olimpus-cerimonial";
export const branch = "main";
export const publishedUrl = "https://fontenelee.github.io/olimpus-cerimonial/";
export const contentPath = "src/content/site-data.json";
export type Upload = {
  path: string;
  base64: string;
  preview: string;
  name: string;
};
export type Snapshot = {
  content: SiteContent;
  head: string;
  tree: string;
  login: string;
};
export class GithubError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}
async function api<T>(
  token: string,
  path: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`https://api.github.com${path}`, {
      method,
      credentials: "omit",
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(30000),
      headers: {
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  } catch {
    throw new Error(
      "Não foi possível acessar o GitHub. Confira sua conexão e tente novamente. Seu rascunho foi mantido.",
    );
  }
  if (!response.ok) {
    const messages: Record<number, string> = {
      401: "A chave expirou ou não é válida. Desconecte e use uma nova chave do GitHub.",
      403: "O GitHub recusou o acesso. Confira a permissão Contents: Read and write para este repositório e o limite de requisições.",
      404: "Não foi possível abrir o projeto. Confira se a chave inclui o repositório olimpus-cerimonial.",
      409: "O site mudou desde que você começou. Baixe seu rascunho e recarregue o conteúdo antes de publicar.",
      422: "O GitHub não aceitou a publicação. Pode haver outra alteração na mesma versão. Seu rascunho foi mantido.",
    };
    throw new GithubError(
      response.status,
      messages[response.status] ||
        "O GitHub está indisponível no momento. Tente novamente; seu rascunho foi mantido.",
    );
  }
  return response.status === 204 ? (undefined as T) : await response.json();
}
const repo = `/repos/${repository}`;
export async function connectGithub(token: string): Promise<Snapshot> {
  const user = await api<{ login: string }>(token, "/user");
  const permissions = await api<{ permissions?: { push?: boolean } }>(
    token,
    repo,
  );
  if (!permissions.permissions?.push)
    throw new GithubError(
      403,
      "Esta conta não tem permissão para editar o site da Olimpus.",
    );
  const ref = await api<{ object: { sha: string } }>(
    token,
    `${repo}/git/ref/heads/${branch}`,
  );
  const commit = await api<{ tree: { sha: string } }>(
    token,
    `${repo}/git/commits/${ref.object.sha}`,
  );
  const file = await api<{ content: string; encoding: string }>(
    token,
    `${repo}/contents/${contentPath}?ref=${ref.object.sha}`,
  );
  if (file.encoding !== "base64")
    throw new Error(
      "O arquivo de conteúdo está fora do tamanho aceito pelo painel.",
    );
  const content = validateContent(
    JSON.parse(
      new TextDecoder().decode(
        Uint8Array.from(atob(file.content.replace(/\s/g, "")), (c) =>
          c.charCodeAt(0),
        ),
      ),
    ),
  );
  return {
    content,
    head: ref.object.sha,
    tree: commit.tree.sha,
    login: user.login,
  };
}
export async function publishContent(
  token: string,
  snapshot: Snapshot,
  value: SiteContent,
  uploads: Upload[],
  message: string,
) {
  const content = validateContent(value);
  const ref = await api<{ object: { sha: string } }>(
    token,
    `${repo}/git/ref/heads/${branch}`,
  );
  if (ref.object.sha !== snapshot.head)
    throw new GithubError(
      409,
      "O site foi alterado em outra sessão. Baixe seu rascunho e recarregue o conteúdo antes de publicar.",
    );
  const serialized = JSON.stringify(content, null, 2) + "\n";
  if (new TextEncoder().encode(serialized).length > 900000)
    throw new Error(
      "O conteúdo ficou grande demais. Reduza os textos antes de publicar.",
    );
  const tree: Array<{
    path: string;
    mode: "100644";
    type: "blob";
    sha?: string;
    content?: string;
  }> = [
    { path: contentPath, mode: "100644", type: "blob", content: serialized },
  ];
  for (const upload of uploads.filter((u) =>
    serialized.includes(u.path.replace(/^public/, "")),
  )) {
    if (
      !/^public\/uploads\/[a-z0-9-]+\.webp$/.test(upload.path) ||
      upload.base64.length > 1500000
    )
      throw new Error("Imagem inválida. Envie a imagem novamente.");
    const blob = await api<{ sha: string }>(
      token,
      `${repo}/git/blobs`,
      "POST",
      { content: upload.base64, encoding: "base64" },
    );
    tree.push({
      path: upload.path,
      mode: "100644",
      type: "blob",
      sha: blob.sha,
    });
  }
  const newTree = await api<{ sha: string }>(
    token,
    `${repo}/git/trees`,
    "POST",
    { base_tree: snapshot.tree, tree },
  );
  const commit = await api<{ sha: string }>(
    token,
    `${repo}/git/commits`,
    "POST",
    {
      message:
        message.trim().slice(0, 200) ||
        "Atualizar conteúdo pelo painel Olimpus",
      tree: newTree.sha,
      parents: [snapshot.head],
    },
  );
  // Never force-push: a concurrent edit must preserve both versions.
  await api(token, `${repo}/git/refs/heads/${branch}`, "PATCH", {
    sha: commit.sha,
    force: false,
  });
  return {
    head: commit.sha,
    tree: newTree.sha,
    content,
    login: snapshot.login,
  };
}
export async function publicationStatus(sha: string) {
  const runs = await api<{
    workflow_runs: Array<{
      status: string;
      conclusion: string | null;
      html_url: string;
    }>;
  }>(
    "",
    `${repo}/actions/workflows/pages.yml/runs?head_sha=${encodeURIComponent(sha)}&per_page=5`,
  );
  const run = runs.workflow_runs[0];
  if (!run)
    return {
      state: "waiting",
      url: `https://github.com/${repository}/actions`,
    } as const;
  if (run.status !== "completed")
    return { state: "building", url: run.html_url } as const;
  if (run.conclusion !== "success")
    return { state: "failed", url: run.html_url } as const;
  try {
    const response = await fetch(
      `${publishedUrl}deploy-info.json?version=${sha}`,
      {
        cache: "no-store",
        credentials: "omit",
        signal: AbortSignal.timeout(15000),
      },
    );
    if (response.ok && (await response.json()).commit === sha)
      return { state: "published", url: run.html_url } as const;
  } catch {}
  return { state: "deploying", url: run.html_url } as const;
}
export async function contentHistory(token: string) {
  return api<
    Array<{
      sha: string;
      html_url: string;
      commit: { message: string; author: { date: string; name: string } };
    }>
  >(token, `${repo}/commits?path=${contentPath}&per_page=10`);
}
export async function historicalContent(token: string, sha: string) {
  if (!/^[a-f0-9]{40}$/.test(sha)) throw new Error("Versão inválida.");
  const file = await api<{ content: string }>(
    token,
    `${repo}/contents/${contentPath}?ref=${sha}`,
  );
  return validateContent(
    JSON.parse(
      new TextDecoder().decode(
        Uint8Array.from(atob(file.content.replace(/\s/g, "")), (c) =>
          c.charCodeAt(0),
        ),
      ),
    ),
  );
}
export async function prepareImage(file: File): Promise<Upload> {
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    file.size > 8 * 1024 * 1024
  )
    throw new Error("Escolha uma imagem JPG, PNG ou WebP de até 8 MB.");
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas
      .getContext("2d")!
      .drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const preview = canvas.toDataURL("image/webp", 0.84);
    if (!preview.startsWith("data:image/webp;"))
      throw new Error(
        "Seu navegador não conseguiu preparar a imagem. Use uma versão atual do Chrome ou Edge.",
      );
    const base64 = preview.split(",")[1];
    if (base64.length > 1500000)
      throw new Error(
        "Esta imagem ainda ficou muito grande. Escolha uma versão menor.",
      );
    return {
      path: `public/uploads/${crypto.randomUUID()}.webp`,
      base64,
      preview,
      name: file.name,
    };
  } finally {
    bitmap.close();
  }
}

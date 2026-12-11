export async function portalFetch<T = Record<string, unknown>>(
  url: string,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
    cache: "no-store",
  });
  const data = await response.json();
  if (!response.ok) {
    if (response.status === 401 && url.startsWith("/api/portal")) {
      location.assign("/entrar/?sessao=encerrada");
    }
    throw new Error(
      data.error ||
        data.message ||
        "Não foi possível concluir. Tente novamente.",
    );
  }
  return data as T;
}
export async function authRequest(path: string, data: Record<string, unknown>) {
  return portalFetch<Record<string, unknown>>(`/api/auth/${path}`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

import { createServer, request as httpRequest } from "node:http";
const port = Number(process.env.PREVIEW_PORT || 3003);
const pages = new Set([
  "/",
  "/privacidade",
  "/perfil-demonstracao",
  "/cursos-demonstracao",
  "/entrar",
  "/cadastro",
  "/recuperar-acesso",
]);
const message =
  "Prévia pública: cadastro e atendimento disponíveis somente na instalação local.";
createServer((req, res) => {
  res.setHeader("X-Robots-Tag", "noindex, nofollow, noarchive");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  if (!["GET", "HEAD"].includes(req.method)) {
    req.resume();
    res.writeHead(403, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ error: message }));
    return;
  }
  let path;
  try {
    path = new URL(req.url, "http://127.0.0.1").pathname;
  } catch {
    res.writeHead(400);
    res.end();
    return;
  }
  if (
    !/^\/[a-zA-Z0-9/_.,-]*$/.test(path) ||
    path.includes("..") ||
    path.includes("//")
  ) {
    res.writeHead(404);
    res.end();
    return;
  }
  if (path === "/api/auth-options") {
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
    res.end(
      JSON.stringify({
        google: false,
        mail: false,
        local: false,
        preview: true,
      }),
    );
    return;
  }
  const normalized = path === "/" ? path : path.replace(/\/$/, "");
  const staticFile =
    /^\/(?:_next\/static|images|brand)\/.+\.(?:js|css|woff2?|png|jpe?g|webp|svg|ico)$/.test(
      path,
    );
  if (!pages.has(normalized) && !staticFile) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Página indisponível nesta prévia pública.");
    return;
  }
  const upstream = httpRequest(
    {
      hostname: "127.0.0.1",
      port: 3000,
      path: normalized,
      method: req.method,
      headers: {
        accept: req.headers.accept || "*/*",
        "x-olimpus-public-preview": "1",
      },
    },
    (response) => {
      res.statusCode = response.statusCode || 502;
      for (const key of [
        "content-type",
        "content-length",
        "etag",
        "last-modified",
        "vary",
      ])
        if (response.headers[key]) res.setHeader(key, response.headers[key]);
      const location = response.headers.location;
      if (location?.startsWith("/") && !location.startsWith("//"))
        res.setHeader("Location", location);
      response.pipe(res);
    },
  );
  upstream.setTimeout(20000, () => upstream.destroy());
  upstream.on("error", () => {
    if (!res.headersSent)
      res.writeHead(502, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("A prévia está temporariamente indisponível.");
  });
  upstream.end();
}).listen(port, "127.0.0.1", () =>
  console.log(`Prévia pública filtrada: http://127.0.0.1:${port}`),
);

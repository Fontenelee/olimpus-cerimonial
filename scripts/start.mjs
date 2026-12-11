import next from "next";
import { createServer } from "node:http";
const port = Number(process.env.PORT || 3000);
const hostname = "127.0.0.1";
const app = next({ dev: false, hostname, port });
await app.prepare();
const handle = app.getRequestHandler();
createServer((req, res) => handle(req, res)).listen(port, hostname, () =>
  console.log(
    `Olimpus: http://${hostname}:${port}\nPrimeiro acesso da equipe: http://${hostname}:${port}/configurar-equipe/`,
  ),
);

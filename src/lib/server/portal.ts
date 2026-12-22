import { randomUUID } from "node:crypto";
import { getAuth } from "./auth";
import { database } from "./database";
import { z } from "zod";
export type Viewer = {
  id: string;
  name: string;
  email: string;
  role: "client" | "staff" | "admin";
  phone: string | null;
  cpfLastTwo: string | null;
  cpfHash: string | null;
  emailVerified: number;
};
export type Conversation = {
  id: string;
  ownerId: string | null;
  kind: "client" | "team";
  title: string;
  stage: string;
  eventType: string;
  eventDate: string;
  city: string;
  guests: string;
  internalNotes: string;
  createdAt: number;
  updatedAt: number;
  name?: string;
  email?: string;
  phone?: string;
};
export class PortalError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export const staff = (v: Viewer) => v.role === "admin" || v.role === "staff";
export async function viewer(request: Request) {
  const session = await (
    await getAuth()
  ).api.getSession({ headers: request.headers });
  if (!session)
    throw new PortalError(401, "Entre na sua conta para continuar.");
  const user = database()
    .prepare(
      "SELECT id,name,email,role,phone,cpfLastTwo,cpfHash,emailVerified FROM user WHERE id=?",
    )
    .get(session.user.id) as Viewer | undefined;
  if (!user) throw new PortalError(401, "Sessão encerrada. Entre novamente.");
  return user;
}
export function requireStaff(v: Viewer) {
  if (!staff(v)) throw new PortalError(403, "Você não tem acesso a esta área.");
}
export function profileComplete(v: Viewer) {
  return !!v.phone && !!v.cpfHash;
}
export function safeViewer(v: Viewer) {
  return {
    id: v.id,
    name: v.name,
    email: v.email,
    role: v.role,
    phone: v.phone,
    cpfMasked: v.cpfLastTwo ? `***.***.***-${v.cpfLastTwo}` : null,
    profileComplete: profileComplete(v),
    emailVerified: !!v.emailVerified,
  };
}
export function clientConversation(v: Viewer) {
  if (staff(v) || !profileComplete(v)) return;
  database()
    .prepare(
      "INSERT OR IGNORE INTO conversation(id,ownerId,kind,title,createdAt,updatedAt) VALUES(?,?,'client','Seu evento',?,?)",
    )
    .run(randomUUID(), v.id, Date.now(), Date.now());
}
export function accessConversation(v: Viewer, id: string) {
  const c = database()
    .prepare("SELECT * FROM conversation WHERE id=?")
    .get(id) as Conversation | undefined;
  if (!c || (!staff(v) && (c.kind === "team" || c.ownerId !== v.id)))
    throw new PortalError(404, "Conversa não encontrada.");
  if (!profileComplete(v))
    throw new PortalError(409, "Complete seu cadastro para conversar.");
  return c;
}
export function visibleConversation(c: Conversation, v: Viewer) {
  const { internalNotes, stage, ...publicFields } = c;
  return staff(v) ? c : publicFields;
}
export function originGuard(request: Request) {
  if (request.method === "GET") return;
  const origin = request.headers.get("origin");
  const expected = new URL(
    process.env.BETTER_AUTH_URL || "http://127.0.0.1:3000",
  ).origin;
  if (origin !== expected)
    throw new PortalError(403, "Origem da solicitação não permitida.");
  if (!request.headers.get("content-type")?.includes("application/json"))
    throw new PortalError(415, "Envie os dados no formato esperado.");
}
export async function body<T>(
  request: Request,
  schema: z.ZodType<T>,
  maxChars = 20000,
) {
  const reader = request.body?.getReader();
  if (!reader) throw new PortalError(400, "Preencha os dados.");
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > Math.max(80000, maxChars + 12000)) {
      await reader.cancel();
      throw new PortalError(413, "Conteúdo muito grande.");
    }
    chunks.push(value);
  }
  const raw = Buffer.concat(chunks).toString("utf8");
  if (raw.length > maxChars)
    throw new PortalError(413, "Conteúdo muito grande.");
  let input: unknown;
  try {
    input = JSON.parse(raw);
  } catch {
    throw new PortalError(400, "Não foi possível ler os dados.");
  }
  const result = schema.safeParse(input);
  if (!result.success)
    throw new PortalError(400, result.error.issues[0].message);
  return result.data;
}
export function rate(key: string, max = 40) {
  const db = database();
  const now = Date.now();
  db.prepare("DELETE FROM portal_rate WHERE startedAt < ?").run(now - 3600000);
  const row = db
    .prepare("SELECT startedAt,count FROM portal_rate WHERE key=?")
    .get(key) as { startedAt: number; count: number } | undefined;
  if (!row || row.startedAt < now - 60000) {
    db.prepare(
      "INSERT INTO portal_rate(key,startedAt,count) VALUES(?,?,1) ON CONFLICT(key) DO UPDATE SET startedAt=excluded.startedAt,count=1",
    ).run(key, now);
    return;
  }
  if (row.count >= max)
    throw new PortalError(429, "Aguarde um minuto antes de tentar novamente.");
  db.prepare("UPDATE portal_rate SET count=count+1 WHERE key=?").run(key);
}
export function audit(v: Viewer, action: string, target: string) {
  database()
    .prepare(
      "INSERT INTO audit_event(actorId,action,targetId,createdAt) VALUES(?,?,?,?)",
    )
    .run(v.id, action, target, Date.now());
}
export async function api(
  request: Request,
  action: (v: Viewer) => Promise<unknown> | unknown,
) {
  try {
    originGuard(request);
    const v = await viewer(request);
    if (request.method !== "GET")
      rate(`${v.id}:${new URL(request.url).pathname}`);
    return Response.json(await action(v), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (error instanceof PortalError)
      return Response.json({ error: error.message }, { status: error.status });
    return Response.json(
      { error: "Não foi possível concluir. Tente novamente." },
      { status: 500 },
    );
  }
}

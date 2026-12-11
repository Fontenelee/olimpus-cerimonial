import {
  api,
  accessConversation,
  body,
  PortalError,
} from "@/lib/server/portal";
import { messageSchema } from "@/lib/portal-validation";
import { database } from "@/lib/server/database";
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  return api(request, async (v) => {
    accessConversation(v, id);
    const data = await body(request, messageSchema);
    const db = database();
    db.exec("BEGIN IMMEDIATE");
    try {
      const existing = db
        .prepare(
          "SELECT id,conversationId,body FROM message WHERE senderId=? AND clientId=?",
        )
        .get(v.id, data.clientId) as
        { id: number; conversationId: string; body: string } | undefined;
      if (existing) {
        if (existing.conversationId !== id || existing.body !== data.body)
          throw new PortalError(
            409,
            "Esta tentativa já foi usada em outra mensagem.",
          );
        db.exec("COMMIT");
        return { id: existing.id, created: false };
      }
      const now = Date.now();
      const result = db
        .prepare(
          "INSERT INTO message(conversationId,senderId,body,clientId,createdAt) VALUES(?,?,?,?,?)",
        )
        .run(id, v.id, data.body, data.clientId, now);
      db.prepare("UPDATE conversation SET updatedAt=? WHERE id=?").run(now, id);
      db.exec("COMMIT");
      return { id: Number(result.lastInsertRowid), created: true };
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
  });
}

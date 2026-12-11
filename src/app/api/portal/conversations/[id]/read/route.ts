import {
  api,
  accessConversation,
  body,
  PortalError,
} from "@/lib/server/portal";
import { database } from "@/lib/server/database";
import { z } from "zod";
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  return api(request, async (v) => {
    accessConversation(v, id);
    const { lastMessageId } = await body(
      request,
      z.object({ lastMessageId: z.number().int().positive() }),
    );
    if (
      !database()
        .prepare("SELECT id FROM message WHERE id=? AND conversationId=?")
        .get(lastMessageId, id)
    )
      throw new PortalError(400, "Mensagem não encontrada.");
    database()
      .prepare(
        "INSERT INTO conversation_read(conversationId,userId,lastMessageId) VALUES(?,?,?) ON CONFLICT(conversationId,userId) DO UPDATE SET lastMessageId=max(conversation_read.lastMessageId,excluded.lastMessageId)",
      )
      .run(id, v.id, lastMessageId);
    return { ok: true };
  });
}

import {
  api,
  accessConversation,
  visibleConversation,
  body,
  requireStaff,
  audit,
  staff,
} from "@/lib/server/portal";
import { database } from "@/lib/server/database";
import { eventSchema, stages } from "@/lib/portal-validation";
import { z } from "zod";
type Context = { params: Promise<{ id: string }> };
export async function GET(request: Request, context: Context) {
  const { id } = await context.params;
  return api(request, (v) => {
    const c = accessConversation(v, id);
    const before = Number(
      new URL(request.url).searchParams.get("before") ||
        Number.MAX_SAFE_INTEGER,
    );
    const messages = database()
      .prepare(
        "SELECT m.id,m.body,m.senderId,m.createdAt,m.clientId,u.name AS senderName FROM message m JOIN user u ON u.id=m.senderId WHERE m.conversationId=? AND m.id<? ORDER BY m.id DESC LIMIT 101",
      )
      .all(id, Number.isSafeInteger(before) ? before : Number.MAX_SAFE_INTEGER);
    const hasMore = messages.length > 100;
    const read = database()
      .prepare(
        staff(v)
          ? "SELECT max(lastMessageId) AS lastRead FROM conversation_read WHERE conversationId=? AND userId=?"
          : "SELECT max(r.lastMessageId) AS lastRead FROM conversation_read r JOIN user u ON u.id=r.userId WHERE r.conversationId=? AND u.role IN ('staff','admin') AND r.userId!=?",
      )
      .get(id, staff(v) ? c.ownerId : v.id) as { lastRead: number | null };
    return {
      conversation: visibleConversation(c, v),
      messages: messages.slice(0, 100).reverse(),
      hasMore,
      counterpartRead: read.lastRead || 0,
    };
  });
}
export async function PATCH(request: Request, context: Context) {
  const { id } = await context.params;
  return api(request, async (v) => {
    const c = accessConversation(v, id);
    const data = await body(
      request,
      z.object({
        event: eventSchema.optional(),
        stage: z.enum(stages).optional(),
        internalNotes: z.string().max(5000).optional(),
      }),
    );
    if (data.stage !== undefined || data.internalNotes !== undefined)
      requireStaff(v);
    if (data.event && c.kind === "client")
      database()
        .prepare(
          "UPDATE conversation SET eventType=?,eventDate=?,city=?,guests=?,updatedAt=? WHERE id=?",
        )
        .run(
          data.event.eventType,
          data.event.eventDate,
          data.event.city,
          data.event.guests,
          Date.now(),
          id,
        );
    if (data.stage !== undefined) {
      database()
        .prepare("UPDATE conversation SET stage=?,updatedAt=? WHERE id=?")
        .run(data.stage, Date.now(), id);
      audit(v, "change_stage", id);
    }
    if (data.internalNotes !== undefined)
      database()
        .prepare("UPDATE conversation SET internalNotes=? WHERE id=?")
        .run(data.internalNotes, id);
    return { ok: true };
  });
}

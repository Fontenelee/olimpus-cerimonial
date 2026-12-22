import {
  api,
  clientConversation,
  safeViewer,
  staff,
} from "@/lib/server/portal";
import { database } from "@/lib/server/database";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  return api(request, (v) => {
    clientConversation(v);
    const rows = database()
      .prepare(
        `SELECT c.id,c.kind,c.title,${staff(v) ? "c.stage," : ""}c.eventType,c.eventDate,c.city,c.guests,c.updatedAt,c.ownerId,u.name,u.email,
 (SELECT body FROM message WHERE conversationId=c.id ORDER BY id DESC LIMIT 1) AS lastMessage,
 (SELECT count(*) FROM message m WHERE m.conversationId=c.id AND m.senderId!=? AND m.id>COALESCE((SELECT lastMessageId FROM conversation_read WHERE conversationId=c.id AND userId=?),0)) AS unread
 FROM conversation c LEFT JOIN user u ON u.id=c.ownerId ${staff(v) ? "WHERE (c.kind='team' OR u.role='client')" : "WHERE c.ownerId=? AND c.kind='client'"} ORDER BY c.updatedAt DESC`,
      )
      .all(...(staff(v) ? [v.id, v.id] : [v.id, v.id, v.id]));
    return { viewer: safeViewer(v), conversations: rows };
  });
}

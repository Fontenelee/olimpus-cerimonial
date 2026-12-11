import {
  api,
  requireStaff,
  body,
  PortalError,
  audit,
} from "@/lib/server/portal";
import { database } from "@/lib/server/database";
import { z } from "zod";
export async function GET(request: Request) {
  return api(request, (v) => {
    requireStaff(v);
    return {
      members: database()
        .prepare(
          "SELECT id,name,email,role FROM user WHERE role IN ('staff','admin') ORDER BY name",
        )
        .all(),
    };
  });
}
export async function POST(request: Request) {
  return api(request, async (v) => {
    if (v.role !== "admin")
      throw new PortalError(
        403,
        "Somente a administração pode gerenciar a equipe.",
      );
    const data = await body(
      request,
      z.object({ email: z.email(), action: z.enum(["add", "remove"]) }),
    );
    const member = database()
      .prepare("SELECT id,role FROM user WHERE lower(email)=lower(?)")
      .get(data.email) as { id: string; role: string } | undefined;
    if (!member)
      throw new PortalError(
        404,
        "Peça que essa pessoa crie sua conta primeiro. Depois, adicione o e-mail aqui.",
      );
    if (member.role === "admin")
      throw new PortalError(
        400,
        "A conta administradora não pode ser alterada por esta ação.",
      );
    database()
      .prepare("UPDATE user SET role=? WHERE id=?")
      .run(data.action === "add" ? "staff" : "client", member.id);
    database().prepare("DELETE FROM session WHERE userId=?").run(member.id);
    audit(v, data.action === "add" ? "add_staff" : "remove_staff", member.id);
    return { ok: true };
  });
}

import { api, PortalError, audit, profileComplete } from "@/lib/server/portal";
import { database } from "@/lib/server/database";
import { localMode } from "@/lib/server/auth";
export async function POST(request: Request) {
  return api(request, (v) => {
    if (!localMode())
      throw new PortalError(
        403,
        "Configuração inicial disponível apenas na instalação local.",
      );
    if (!profileComplete(v))
      throw new PortalError(409, "Complete seu cadastro primeiro.");
    const db = database();
    db.exec("BEGIN IMMEDIATE");
    try {
      if (
        db.prepare("SELECT value FROM app_setting WHERE key='owner'").get() ||
        db.prepare("SELECT id FROM user WHERE role='admin'").get()
      )
        throw new PortalError(409, "A administração já foi configurada.");
      db.prepare("INSERT INTO app_setting(key,value) VALUES('owner',?)").run(
        v.id,
      );
      db.prepare("UPDATE user SET role='admin' WHERE id=?").run(v.id);
      audit(v, "initial_owner", v.id);
      db.exec("COMMIT");
      return { ok: true };
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
  });
}

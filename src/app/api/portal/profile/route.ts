import { api, body, PortalError, safeViewer } from "@/lib/server/portal";
import { profileSchema, normalizePhone } from "@/lib/portal-validation";
import { database } from "@/lib/server/database";
import { protectCPF } from "@/lib/server/private-data";
import { z } from "zod";
export async function POST(request: Request) {
  return api(request, async (v) => {
    const data = await body(
      request,
      profileSchema.extend({ privacyAccepted: z.literal(true) }),
    );
    const privateData = protectCPF(data.cpf);
    if (
      database()
        .prepare("SELECT id FROM user WHERE cpfHash=? AND id!=?")
        .get(privateData.cpfHash, v.id)
    )
      throw new PortalError(
        400,
        "Não foi possível utilizar esse cadastro. Fale com a equipe.",
      );
    const phone = normalizePhone(data.phone);
    if (
      database()
        .prepare("SELECT id FROM user WHERE username=? AND id!=?")
        .get(phone, v.id)
    )
      throw new PortalError(400, "Não foi possível utilizar esse telefone.");
    database()
      .prepare(
        "UPDATE user SET name=?,phone=?,username=?,cpfEncrypted=?,cpfHash=?,cpfLastTwo=?,privacyAcceptedAt=? WHERE id=?",
      )
      .run(
        data.name,
        phone,
        phone,
        privateData.cpfEncrypted,
        privateData.cpfHash,
        privateData.cpfLastTwo,
        Date.now(),
        v.id,
      );
    return {
      viewer: safeViewer({ ...v, ...privateData, name: data.name, phone }),
    };
  });
}

import sharp from "sharp";
import { z } from "zod";
import {
  api,
  body,
  PortalError,
  clientConversation,
  profileComplete,
  type Viewer,
} from "@/lib/server/portal";
import { database } from "@/lib/server/database";
import { eventSchema } from "@/lib/portal-validation";

function requireClient(v: Viewer) {
  if (v.role !== "client" || !profileComplete(v))
    throw new PortalError(
      403,
      "Complete seu cadastro de cliente para acessar o perfil.",
    );
  clientConversation(v);
}
const image = z
  .string()
  .max(360000)
  .regex(/^data:image\/webp;base64,[a-zA-Z0-9+/]+={0,2}$/)
  .nullable()
  .optional();
const schema = z.strictObject({
  accountId: z.string().max(200),
  displayName: z.string().trim().min(1, "Informe seu nome.").max(100),
  partnerName: z.string().trim().max(100),
  about: z.string().trim().max(800),
  event: eventSchema,
  originalEvent: eventSchema,
  version: z.number().int().nonnegative(),
  portrait: image,
  partnerPortrait: image,
});
async function decode(value?: string | null) {
  if (!value) return value;
  try {
    const bytes = Buffer.from(value.slice(value.indexOf(",") + 1), "base64");
    if (
      bytes.toString("ascii", 0, 4) !== "RIFF" ||
      bytes.toString("ascii", 8, 12) !== "WEBP"
    )
      throw Error();
    const img = sharp(bytes, {
      limitInputPixels: 1024 * 1024,
      failOn: "warning",
    });
    const meta = await img.metadata();
    if (meta.format !== "webp" || (meta.pages || 1) > 1) throw Error();
    return await img
      .resize(512, 512, { fit: "cover", withoutEnlargement: true })
      .webp({ quality: 86 })
      .toBuffer();
  } catch {
    throw new PortalError(
      400,
      "Não foi possível ler a foto. Escolha outra imagem.",
    );
  }
}
function read(v: Viewer) {
  const db = database();
  const row = db
    .prepare("SELECT * FROM couple_profile WHERE userId=?")
    .get(v.id);
  const picture = (key: string) =>
    row?.[key]
      ? "data:image/webp;base64," +
        Buffer.from(row[key] as Uint8Array).toString("base64")
      : null;
  return {
    accountId: v.id,
    displayName: row?.displayName ?? v.name,
    partnerName: row?.partnerName ?? "",
    about: row?.about ?? "",
    version: row?.version ?? 0,
    portrait: picture("portrait"),
    partnerPortrait: picture("partnerPortrait"),
    event: db
      .prepare(
        "SELECT eventType,eventDate,city,guests FROM conversation WHERE ownerId=? AND kind='client'",
      )
      .get(v.id),
  };
}
export async function GET(req: Request) {
  return api(req, (v) => {
    requireClient(v);
    return read(v);
  });
}
export async function PUT(req: Request) {
  return api(req, async (v) => {
    requireClient(v);
    const d = await body(req, schema, 750000);
    if (d.accountId !== v.id)
      throw new PortalError(
        403,
        "A conta mudou. Reabra seu perfil antes de salvar.",
      );
    if (d.event.eventDate) {
      const day = new Date(d.event.eventDate + "T00:00:00Z");
      if (
        !Number.isFinite(day.getTime()) ||
        day.toISOString().slice(0, 10) !== d.event.eventDate
      )
        throw new PortalError(400, "Confira a data do evento.");
    }
    const [first, second] = await Promise.all([
      decode(d.portrait),
      decode(d.partnerPortrait),
    ]);
    const db = database();
    db.exec("BEGIN IMMEDIATE");
    try {
      const old = db
        .prepare(
          "SELECT version,portrait,partnerPortrait FROM couple_profile WHERE userId=?",
        )
        .get(v.id);
      const changed =
        JSON.stringify(d.originalEvent) !== JSON.stringify(d.event);
      const conflict = new PortalError(
        409,
        "Os dados mudaram em outra tela. Recarregue o perfil antes de salvar novamente.",
      );
      if ((old?.version ?? 0) !== d.version) throw conflict;
      if (changed) {
        const { event: e, originalEvent: o } = d;
        const result = db
          .prepare(
            "UPDATE conversation SET eventType=?,eventDate=?,city=?,guests=?,updatedAt=? WHERE ownerId=? AND kind='client' AND eventType=? AND eventDate=? AND city=? AND guests=?",
          )
          .run(
            e.eventType,
            e.eventDate,
            e.city,
            e.guests,
            Date.now(),
            v.id,
            o.eventType,
            o.eventDate,
            o.city,
            o.guests,
          );
        if (!result.changes) throw conflict;
      }
      db.prepare(
        "INSERT INTO couple_profile (userId,displayName,partnerName,about,portrait,partnerPortrait,version) VALUES(?,?,?,?,?,?,?) ON CONFLICT(userId) DO UPDATE SET displayName=excluded.displayName,partnerName=excluded.partnerName,about=excluded.about,portrait=excluded.portrait,partnerPortrait=excluded.partnerPortrait,version=excluded.version",
      ).run(
        v.id,
        d.displayName,
        d.partnerName,
        d.about,
        first === undefined ? (old?.portrait ?? null) : first,
        second === undefined ? (old?.partnerPortrait ?? null) : second,
        d.version + 1,
      );
      db.exec("COMMIT");
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
    return read(v);
  });
}

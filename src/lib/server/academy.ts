import { randomUUID } from "node:crypto";
import { z } from "zod";
import { database } from "./database";
import {
  audit,
  PortalError,
  profileComplete,
  clientConversation,
  type Viewer,
} from "./portal";
import type { Lesson, Course, Offer, Order } from "../academy";
import { gatewayReady, checkout, syncSandbox } from "./gateway";

const title = z.string().trim().min(1, "Preencha o título.").max(140);
const id = z.uuid();
const asset = z
  .object({ id, type: z.string().max(64), name: z.string().max(160) })
  .strict();
const lesson = z
  .object({
    id,
    title,
    text: z.string().max(30000),
    caption: z.string().max(2000),
    media: z.array(asset).max(20),
    links: z
      .array(z.object({ title, url: z.url({ protocol: /^https$/ }).max(1500) }))
      .max(20),
  })
  .strict();
const course = z.object({
  id,
  version: z.int().nonnegative(),
  title,
  intro: z.string().max(2000),
  published: z.boolean(),
  lessons: z.array(lesson).max(150),
  documents: z.array(z.object({ id, title })).max(20).optional(),
});
const offer = z.object({
  id,
  version: z.int().nonnegative(),
  title,
  price: z.int().min(0).max(99999999),
  courses: z.array(id).min(1).max(100),
  active: z.boolean(),
});
const actionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("course"), course }),
  z.object({
    action: z.enum(["deleteCourse", "restoreCourse"]),
    courseId: id,
    version: z.int().positive(),
  }),
  z.object({ action: z.literal("offer"), offer }),
  z.object({
    action: z.literal("grant"),
    userId: id.or(z.string().min(1).max(100)),
    courseIds: z.array(id).min(1).max(100),
    title,
    amount: z.int().min(0).max(99999999),
    note: z.string().trim().max(500),
    requestId: id,
  }),
  z.object({ action: z.literal("revoke"), orderId: id }),
  z.object({
    action: z.literal("progress"),
    courseId: id,
    lessonId: id,
    done: z.boolean(),
  }),
  z.object({
    action: z.literal("checkout"),
    offerId: id,
    method: z.enum(["PIX", "CREDIT_CARD"]).optional(),
    version: z.int().positive(),
  }),
]);
export function requireMember(v: Viewer) {
  if (!profileComplete(v) || !["admin", "client"].includes(v.role))
    throw new PortalError(
      403,
      "Entre com um perfil completo de cliente ou de administração.",
    );
}
export function requireAdmin(v: Viewer) {
  if (v.role !== "admin")
    throw new PortalError(
      403,
      "Somente a administração pode fazer essa alteração.",
    );
}
export function hasAccess(user: string, course: string) {
  return !!database()
    .prepare(
      `SELECT 1 FROM course_order o,json_each(o.courseIds) j JOIN course c ON c.id=j.value
 WHERE userId=? AND j.value=? AND c.published=1 AND status='approved' AND revoked IS NULL`,
    )
    .get(user, course);
}
function validCourses(ids: string[]) {
  if (
    new Set(ids).size !== ids.length ||
    ids.some(
      (key) =>
        !database()
          .prepare("SELECT id FROM course WHERE id=? AND published=1")
          .get(key),
    )
  )
    throw new PortalError(409, "Escolha cursos publicados, sem repetir.");
}
export async function overview(v: Viewer) {
  requireMember(v);
  if (v.role === "client") await syncSandbox(v.id);
  const db = database(),
    admin = v.role === "admin";
  clientConversation(v);
  const courses = (
    db
      .prepare(
        "SELECT * FROM course " +
          (admin
            ? "WHERE NOT EXISTS(SELECT 1 FROM course_trash WHERE courseId=course.id)"
            : "WHERE published=1") +
          " ORDER BY rowid DESC",
      )
      .all() as unknown as (Omit<Course, "lessons"> & { lessons: string })[]
  ).map((row) => {
    const access = admin || hasAccess(v.id, row.id);
    const lessons: Lesson[] = JSON.parse(row.lessons);
    const done = access
      ? db
          .prepare(
            "SELECT lessonId FROM course_progress WHERE userId=? AND courseId=?",
          )
          .all(v.id, row.id)
          .map((r) => String(r.lessonId))
          .filter((id) => lessons.some((l) => l.id === id))
      : [];
    return {
      ...row,
      published: !!row.published,
      lessons: access ? lessons : [],
      documents: access
        ? db
            .prepare(
              "SELECT a.id,a.name,d.title FROM course_document d JOIN course_asset a ON d.assetId=a.id WHERE d.courseId=? ORDER BY d.position",
            )
            .all(row.id)
        : [],
      count: lessons.length,
      done,
      access,
    };
  });
  const offers = db
    .prepare("SELECT * FROM course_offer ORDER BY rowid DESC")
    .all()
    .map((o) => ({
      id: o.id,
      title: o.title,
      price: o.price,
      version: o.version,
      active: !!o.active,
      courses: JSON.parse(String(o.courseIds)) as string[],
    }))
    .filter(
      (o) =>
        (admin || o.active) &&
        o.courses.every((id) => courses.some((c) => c.id === id)),
    );
  db.prepare(
    "UPDATE course_order SET status='expired' WHERE source='online' AND status='pending' AND created<?",
  ).run(Date.now() - 3600000);
  const orders = db
    .prepare(
      "SELECT id,userId,title,amount,source,status,created,courseIds,revoked,method," +
        (admin ? "note" : "checkout") +
        " FROM course_order " +
        (admin ? "" : "WHERE userId=?") +
        " ORDER BY created DESC",
    )
    .all(...(admin ? [] : [v.id]))
    .map((o) => ({
      ...o,
      courseIds: JSON.parse(String(o.courseIds)),
      ...(o.status !== "pending" ? { checkout: undefined } : {}),
    }));
  const clients = admin
    ? db
        .prepare(
          "SELECT id,name,email FROM user WHERE role='client' AND phone IS NOT NULL AND cpfHash IS NOT NULL ORDER BY name",
        )
        .all()
    : [];
  const conversation =
    db.prepare("SELECT id FROM conversation WHERE ownerId=?").get(v.id)?.id ||
    "";
  return {
    admin,
    name: v.name,
    courses: admin
      ? courses
      : courses.filter(
          (c) => c.access || offers.some((o) => o.courses.includes(c.id)),
        ),
    trash: admin
      ? db
          .prepare(
            "SELECT c.id,c.title,c.version,json_array_length(c.lessons) AS count FROM course c JOIN course_trash t ON t.courseId=c.id ORDER BY t.removed DESC",
          )
          .all()
      : undefined,
    offers,
    orders,
    clients,
    online: gatewayReady(),
    sandbox:
      gatewayReady() &&
      (process.env.OLIMPUS_LOCAL_MODE === "true" ||
        process.env.ASAAS_ENV === "sandbox"),
    conversation,
  };
}
function conflict() {
  throw new PortalError(
    409,
    "Esta versão mudou. Copie suas alterações e recarregue antes de salvar.",
  );
}
export async function change(v: Viewer, request: Request) {
  requireMember(v);
  const raw = await request.text();
  if (raw.length > 1500000)
    throw new PortalError(
      413,
      "O curso é muito longo. Divida o conteúdo em mais cursos.",
    );
  let input;
  try {
    input = JSON.parse(raw);
  } catch {
    throw new PortalError(400, "Dados inválidos.");
  }
  const parsed = actionSchema.safeParse(input);
  if (!parsed.success)
    throw new PortalError(
      400,
      "Revise os campos, títulos, tamanho dos textos e endereços HTTPS.",
    );
  const d = parsed.data,
    db = database();
  if (d.action === "checkout") {
    if (v.role !== "client")
      throw new PortalError(403, "Entre como cliente para comprar.");
    const row = db
      .prepare(
        "SELECT * FROM course_offer WHERE id=? AND active=1 AND price>0 AND version=?",
      )
      .get(d.offerId, d.version);
    if (!row)
      throw new PortalError(
        409,
        "Oferta indisponível ou atualizada. Recarregue a página.",
      );
    const ids = JSON.parse(String(row.courseIds)) as string[];
    validCourses(ids);
    if (ids.every((id) => hasAccess(v.id, id)))
      throw new PortalError(
        409,
        "Você já tem acesso a todos os cursos desta oferta.",
      );
    return checkout(
      v.id,
      { ...row, courses: ids } as unknown as Offer,
      d.method,
    );
  }
  if (d.action === "progress") {
    const c = db
      .prepare("SELECT lessons FROM course WHERE id=?")
      .get(d.courseId);
    if (
      !c ||
      !hasAccess(v.id, d.courseId) ||
      !JSON.parse(String(c.lessons)).some((l: Lesson) => l.id === d.lessonId)
    )
      throw new PortalError(403, "Tópico indisponível.");
    db.prepare(
      d.done
        ? "INSERT OR IGNORE INTO course_progress VALUES(?,?,?)"
        : "DELETE FROM course_progress WHERE userId=? AND courseId=? AND lessonId=?",
    ).run(v.id, d.courseId, d.lessonId);
    return { ok: true };
  }
  requireAdmin(v);
  db.exec("BEGIN IMMEDIATE");
  try {
    let target = "";
    if (d.action === "deleteCourse" || d.action === "restoreCourse") {
      target = d.courseId;
      const row = db
        .prepare("SELECT id FROM course WHERE id=? AND version=?")
        .get(target, d.version);
      const removed = db
        .prepare("SELECT 1 FROM course_trash WHERE courseId=?")
        .get(target);
      if (!row || !!removed !== (d.action === "restoreCourse")) conflict();
      if (removed) {
        db.prepare("DELETE FROM course_trash WHERE courseId=?").run(target);
      } else {
        if (
          db
            .prepare(
              "SELECT 1 FROM course_order o, json_each(o.courseIds) j WHERE j.value=? AND o.revoked IS NULL AND o.status IN ('approved','pending','in_mediation')",
            )
            .get(target)
        )
          throw new PortalError(
            409,
            "Há acessos ou pagamentos em andamento. Confira os pedidos em Pagamentos antes de excluir o curso.",
          );
        db.prepare("INSERT INTO course_trash VALUES(?,?)").run(
          target,
          Date.now(),
        );
        db.prepare(
          "UPDATE course_offer SET active=0, version=version+1 WHERE EXISTS(SELECT 1 FROM json_each(course_offer.courseIds) WHERE value=?)",
        ).run(target);
      }
      db.prepare(
        "UPDATE course SET published=0,version=version+1 WHERE id=?",
      ).run(target);
    } else if (d.action === "course") {
      const c = d.course;
      if (
        c.published &&
        (!c.lessons.length ||
          c.lessons.some(
            (l) =>
              !l.text.trim() &&
              !l.links.length &&
              !l.media.some((a) => a.type !== "text/vtt"),
          ))
      )
        throw new PortalError(
          400,
          "Inclua conteúdo em cada tópico antes de publicar.",
        );
      if (new Set(c.lessons.map((l) => l.id)).size !== c.lessons.length)
        throw new PortalError(400, "Tópico duplicado.");
      for (const l of c.lessons) {
        if (
          l.media.some((a) => a.type === "text/vtt") &&
          !l.media.some((a) => a.type.startsWith("video/"))
        )
          throw new PortalError(
            400,
            "Adicione o vídeo que acompanha a legenda VTT.",
          );
        for (const a of l.media) {
          const file = db
            .prepare("SELECT type,name FROM course_asset WHERE id=?")
            .get(a.id);
          if (
            !file ||
            file.type === "application/pdf" ||
            file.type !== a.type ||
            file.name !== a.name
          )
            throw new PortalError(
              400,
              "Um arquivo não foi encontrado. Envie-o novamente.",
            );
        }
      }
      const params = [
        c.title,
        c.intro,
        Number(c.published),
        JSON.stringify(c.lessons),
        c.id,
      ];
      const result = c.version
        ? db
            .prepare(
              "UPDATE course SET title=?,intro=?,published=?,lessons=?,version=version+1 WHERE id=? AND version=? AND NOT EXISTS(SELECT 1 FROM course_trash WHERE courseId=course.id)",
            )
            .run(...params, c.version)
        : db
            .prepare(
              "INSERT OR IGNORE INTO course(title,intro,published,lessons,id,version) VALUES(?,?,?,?,?,1)",
            )
            .run(...params);
      if (!result.changes) conflict();
      if (c.documents) {
        const ids = new Set(c.documents.map((f) => f.id));
        if (ids.size !== c.documents.length)
          throw new PortalError(
            400,
            "Remova os PDFs repetidos antes de salvar.",
          );
        db.prepare("DELETE FROM course_document WHERE courseId=?").run(c.id);
        const add = db.prepare(
          "INSERT INTO course_document(courseId,assetId,title,position) SELECT ?,id,?,? FROM course_asset a WHERE id=? AND type='application/pdf' AND NOT EXISTS (SELECT 1 FROM course_document WHERE assetId=a.id)",
        );
        for (const [position, file] of c.documents.entries()) {
          if (!add.run(c.id, file.title, position, file.id).changes)
            throw new PortalError(
              400,
              "Este PDF está indisponível. Envie o arquivo novamente.",
            );
        }
      }
      target = c.id;
    } else if (d.action === "offer") {
      const o = d.offer;
      if (o.active) validCourses(o.courses);
      if (
        o.courses.some((key) =>
          db.prepare("SELECT 1 FROM course_trash WHERE courseId=?").get(key),
        )
      )
        conflict();
      const params = [
        o.title,
        o.price,
        JSON.stringify(o.courses),
        Number(o.active),
        o.id,
      ];
      const result = o.version
        ? db
            .prepare(
              "UPDATE course_offer SET title=?,price=?,courseIds=?,active=?,version=version+1 WHERE id=? AND version=?",
            )
            .run(...params, o.version)
        : db
            .prepare(
              "INSERT OR IGNORE INTO course_offer(title,price,courseIds,active,id,version) VALUES(?,?,?,?,?,1)",
            )
            .run(...params);
      if (!result.changes) conflict();
      target = o.id;
    } else if (d.action === "grant") {
      validCourses(d.courseIds);
      if (
        !db
          .prepare(
            "SELECT id FROM user WHERE id=? AND role='client' AND phone IS NOT NULL AND cpfHash IS NOT NULL",
          )
          .get(d.userId)
      )
        throw new PortalError(404, "Cliente não encontrado.");
      const previous = db
        .prepare("SELECT * FROM course_order WHERE requestId=?")
        .get(d.requestId);
      if (previous) {
        if (
          previous.userId !== d.userId ||
          previous.amount !== d.amount ||
          previous.courseIds !== JSON.stringify(d.courseIds) ||
          previous.title !== d.title ||
          previous.note !== d.note
        )
          conflict();
        db.exec("COMMIT");
        return { ok: true };
      }
      if (d.courseIds.every((id) => hasAccess(d.userId, id)))
        throw new PortalError(
          409,
          "Todos os cursos selecionados já estão liberados para esta pessoa.",
        );
      target = randomUUID();
      db.prepare(
        "INSERT INTO course_order(id,userId,title,amount,source,status,created,courseIds,note,requestId) VALUES(?,?,?,?,?,'approved',?,?,?,?)",
      ).run(
        target,
        d.userId,
        d.title,
        d.amount,
        d.amount ? "manual" : "courtesy",
        Date.now(),
        JSON.stringify(d.courseIds),
        d.note,
        d.requestId,
      );
    } else if (d.action === "revoke") {
      target = d.orderId;
      if (
        !db
          .prepare(
            "UPDATE course_order SET revoked=? WHERE id=? AND status='approved' AND revoked IS NULL",
          )
          .run(Date.now(), target).changes
      )
        throw new PortalError(409, "Essa liberação não está ativa.");
    }
    audit(v, "academy_" + d.action, target);
    db.exec("COMMIT");
    return { ok: true };
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}

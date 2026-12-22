import { randomUUID } from "node:crypto";
import { mkdir, stat, unlink, open } from "node:fs/promises";
import { createReadStream } from "node:fs";
import { resolve, join } from "node:path";
import { Readable } from "node:stream";
import { viewer, PortalError, rate, audit } from "@/lib/server/portal";
import { database } from "@/lib/server/database";
import { requireAdmin, requireMember, hasAccess } from "@/lib/server/academy";
export const runtime = "nodejs";
const folder = () =>
  resolve(
    /* turbopackIgnore: true */ process.env.OLIMPUS_DATA_DIR || "data",
    "course-media",
  );
function failure(e: unknown) {
  return Response.json(
    { error: e instanceof PortalError ? e.message : "Arquivo indisponível." },
    { status: e instanceof PortalError ? e.status : 404 },
  );
}
function valid(type: string, bytes: Buffer) {
  switch (type) {
    case "application/pdf":
      return /^%PDF-(1\.[0-7]|2\.0)(?:\r|\n)/.test(bytes.toString("latin1"));
    case "image/jpeg":
      return bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
    case "image/webp":
      return (
        bytes.toString("ascii", 0, 4) === "RIFF" &&
        bytes.toString("ascii", 8, 12) === "WEBP"
      );
    case "image/png":
      return bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a";
    case "video/mp4":
      return bytes.toString("ascii", 4, 8) === "ftyp";
    case "video/webm":
      return bytes.subarray(0, 4).toString("hex") === "1a45dfa3";
    case "text/vtt":
      return /^\uFEFF?WEBVTT(?:\s|$)/.test(bytes.toString());
    default:
      return false;
  }
}
export async function POST(req: Request) {
  try {
    if (
      req.headers.get("origin") !==
      new URL(process.env.BETTER_AUTH_URL || "http://127.0.0.1:3000").origin
    )
      throw new PortalError(403, "Origem inválida.");
    const v = await viewer(req);
    requireAdmin(v);
    rate("upload:" + v.id, 25);
    const type = req.headers.get("content-type")?.split(";")[0] || "";
    const limit =
      (type.startsWith("video/")
        ? 300
        : type === "text/vtt"
          ? 1
          : type === "application/pdf"
            ? 25
            : 12) *
      1024 *
      1024;
    const name = (new URL(req.url).searchParams.get("name") || "arquivo").slice(
      0,
      150,
    );
    if (
      type === "application/pdf" &&
      (!/\.pdf$/i.test(name) || /[\\/\x00-\x1f]/.test(name))
    )
      throw new PortalError(
        400,
        "Escolha um arquivo .pdf com nome de até 150 caracteres.",
      );
    if (!req.body || Number(req.headers.get("content-length")) > limit)
      throw new PortalError(413, "Verifique o tamanho do arquivo.");
    await mkdir(folder(), { recursive: true });
    const id = randomUUID(),
      path = join(folder(), id);
    const file = await open(path, "wx", 0o600);
    try {
      const reader = req.body.getReader();
      let tail = Buffer.alloc(0);
      let size = 0,
        head = Buffer.alloc(0);
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          size += value.byteLength;
          if (size > limit) {
            await reader.cancel();
            throw new PortalError(413, "Arquivo acima do limite.");
          }
          if (head.length < 64)
            head = Buffer.concat([
              head,
              Buffer.from(value.subarray(0, 64 - head.length)),
            ]);
          if (type === "application/pdf")
            tail = Buffer.concat([tail, value.subarray(-2048)]).subarray(-2048);
          await file.writeFile(value);
        }
      } finally {
        await file.close();
      }
      if (
        type === "application/pdf" &&
        (!valid(type, head) || !tail.toString("latin1").includes("%%EOF"))
      )
        throw new PortalError(
          415,
          "PDF inválido ou incompleto. Exporte novamente e tente outra vez.",
        );
      if (!valid(type, head))
        throw new PortalError(
          415,
          "Escolha uma foto JPG, PNG ou WebP, vídeo MP4 ou WebM, ou legenda WebVTT válida.",
        );
      database()
        .prepare("INSERT INTO course_asset VALUES(?,?,?,?,?)")
        .run(id, type, name, v.id, Date.now());
      audit(v, "course_upload", id);
      return Response.json({ id, type, name });
    } catch (e) {
      await unlink(path).catch(() => {});
      throw e;
    }
  } catch (e) {
    return failure(e);
  }
}
export async function GET(req: Request) {
  try {
    const v = await viewer(req);
    requireMember(v);
    const params = new URL(req.url).searchParams,
      id = params.get("id") || "",
      course = params.get("course") || "";
    const db = database();
    const row = db
      .prepare("SELECT type,name FROM course_asset WHERE id=?")
      .get(id);
    const pdf = row?.type === "application/pdf";
    if (
      v.role !== "admin" &&
      (!hasAccess(v.id, course) ||
        !(pdf
          ? db
              .prepare(
                "SELECT 1 FROM course_document WHERE courseId=? AND assetId=?",
              )
              .get(course, id)
          : db
              .prepare(
                "SELECT 1 FROM course c,json_each(c.lessons) l,json_each(l.value,'$.media') a WHERE c.id=? AND json_extract(a.value,'$.id')=?",
              )
              .get(course, id)))
    )
      throw new PortalError(403, "Acesso restrito.");

    if (!row || !/^[a-f0-9-]{36}$/.test(id))
      throw new PortalError(404, "Arquivo não encontrado.");
    const path = join(folder(), id),
      { size } = await stat(path);
    const range = req.headers.get("range");
    const m = range?.match(/^bytes=(\d*)-(\d*)$/);
    const start = m
        ? m[1]
          ? Number(m[1])
          : Math.max(0, size - Number(m[2]))
        : 0,
      end = m?.[1] && m[2] ? Math.min(size - 1, Number(m[2])) : size - 1;
    if (range && (!m || start > end || start >= size))
      return new Response(null, {
        status: 416,
        headers: { "Content-Range": "bytes */" + size },
      });
    return new Response(
      Readable.toWeb(createReadStream(path, { start, end })) as ReadableStream,
      {
        status: m ? 206 : 200,
        headers: {
          "Cache-Control": "private, no-store",
          "X-Content-Type-Options": "nosniff",
          "Cross-Origin-Resource-Policy": "same-origin",
          "Content-Security-Policy": "default-src 'none'; sandbox",
          "Content-Type": String(row.type),
          ...(pdf
            ? {
                "Content-Disposition":
                  "attachment; filename=\"material.pdf\"; filename*=UTF-8''" +
                  encodeURIComponent(String(row.name)).replace(
                    /['()*]/g,
                    (c) => "%" + c.charCodeAt(0).toString(16),
                  ),
              }
            : {}),
          "Accept-Ranges": "bytes",
          "Content-Length": String(end - start + 1),
          ...(m ? { "Content-Range": `bytes ${start}-${end}/${size}` } : {}),
        },
      },
    );
  } catch (e) {
    return failure(e);
  }
}

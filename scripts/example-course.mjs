import { DatabaseSync } from "node:sqlite";
import { randomUUID } from "node:crypto";
import {
  readFileSync,
  copyFileSync,
  constants,
  mkdirSync,
  unlinkSync,
} from "node:fs";
import { resolve } from "node:path";
import { parseEnv } from "node:util";
import { exampleCourse } from "../src/lib/example-course.ts";
const env = parseEnv(readFileSync(".env.local", "utf8"));
if (
  env.OLIMPUS_LOCAL_MODE !== "true" ||
  !/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(env.BETTER_AUTH_URL)
)
  throw Error("Use apenas na prévia local.");
const dir = resolve(env.OLIMPUS_DATA_DIR || "data");
const db = new DatabaseSync(resolve(dir, "olimpus.sqlite"), {
  readOnly: false,
});
const asset = {
  id: randomUUID(),
  type: "video/mp4",
  name: "Como coordenar as entradas.mp4",
};
const c = exampleCourse(asset),
  dest = resolve(dir, "course-media", asset.id);
let copied = false;
db.exec("PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000; BEGIN IMMEDIATE");
try {
  if (!db.prepare("SELECT 1 FROM user WHERE role='admin'").get())
    throw Error("Configure a administração primeiro.");
  if (db.prepare("SELECT 1 FROM course WHERE id=?").get(c.id))
    throw Error(
      "Curso de exemplo já instalado. A versão existente foi preservada.",
    );
  mkdirSync(resolve(dir, "course-media"), { recursive: true });
  copyFileSync("public/aulas/cortejo.mp4", dest, constants.COPYFILE_EXCL);
  copied = true;
  db.prepare(
    "INSERT INTO course_asset(id,type,name,owner,created) VALUES(?,?,?,?,?)",
  ).run(asset.id, asset.type, asset.name, "server-operator", Date.now());
  db.prepare(
    "INSERT INTO course(id,title,intro,published,version,lessons) VALUES(?,?,?,0,1,?)",
  ).run(c.id, c.title, c.intro, JSON.stringify(c.lessons));
  db.prepare(
    "INSERT INTO audit_event(actorId,action,targetId,createdAt) VALUES(?,?,?,?)",
  ).run("server-operator", "sample_course", c.id, Date.now());
  db.exec("COMMIT");
  console.log("Rascunho criado com vídeo e quatro tópicos.");
} catch (error) {
  db.exec("ROLLBACK");
  if (copied) unlinkSync(dest);
  throw error;
} finally {
  db.close();
}

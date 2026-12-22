import { DatabaseSync } from "node:sqlite";
import { initializeAcademy } from "./academy-db";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
const globalDb = globalThis as typeof globalThis & { olimpusDB?: DatabaseSync };
export function database() {
  if (!globalDb.olimpusDB) {
    const dir = resolve(
      /* turbopackIgnore: true */ process.env.OLIMPUS_DATA_DIR || "data",
    );
    mkdirSync(dir, { recursive: true });
    const db = new DatabaseSync(resolve(dir, "olimpus.sqlite"));
    db.exec(
      "PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;",
    );
    globalDb.olimpusDB = db;
  }
  return globalDb.olimpusDB;
}
export function initializePortal() {
  initializeAcademy(database());
  database().exec(`
CREATE TABLE IF NOT EXISTS conversation (
 id TEXT PRIMARY KEY, ownerId TEXT UNIQUE REFERENCES user(id) ON DELETE CASCADE,
 kind TEXT NOT NULL CHECK(kind IN ('client','team')), title TEXT NOT NULL,
 stage TEXT NOT NULL DEFAULT 'novo' CHECK(stage IN ('novo','em_conversa','proposta','cliente','concluido')),
 eventType TEXT NOT NULL DEFAULT '', eventDate TEXT NOT NULL DEFAULT '', city TEXT NOT NULL DEFAULT '', guests TEXT NOT NULL DEFAULT '',
 internalNotes TEXT NOT NULL DEFAULT '', createdAt INTEGER NOT NULL, updatedAt INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS couple_profile (
 userId TEXT PRIMARY KEY REFERENCES user(id) ON DELETE CASCADE,
 displayName TEXT NOT NULL, partnerName TEXT NOT NULL, about TEXT NOT NULL,
 portrait BLOB, partnerPortrait BLOB, version INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS message (
 id INTEGER PRIMARY KEY AUTOINCREMENT, conversationId TEXT NOT NULL REFERENCES conversation(id) ON DELETE CASCADE,
 senderId TEXT NOT NULL REFERENCES user(id), body TEXT NOT NULL CHECK(length(body) BETWEEN 1 AND 4000),
 clientId TEXT NOT NULL, createdAt INTEGER NOT NULL, UNIQUE(senderId,clientId)
);
CREATE INDEX IF NOT EXISTS message_conversation_id ON message(conversationId,id);
CREATE TABLE IF NOT EXISTS conversation_read (
 conversationId TEXT NOT NULL REFERENCES conversation(id) ON DELETE CASCADE, userId TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
 lastMessageId INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(conversationId,userId)
);
CREATE TABLE IF NOT EXISTS portal_rate (key TEXT PRIMARY KEY, startedAt INTEGER NOT NULL, count INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS audit_event (id INTEGER PRIMARY KEY AUTOINCREMENT,actorId TEXT NOT NULL,action TEXT NOT NULL,targetId TEXT NOT NULL,createdAt INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS app_setting (key TEXT PRIMARY KEY,value TEXT NOT NULL);
`);
  database()
    .prepare(
      "INSERT OR IGNORE INTO conversation(id,kind,title,createdAt,updatedAt) VALUES('equipe-interna','team','Equipe Olimpus',?,?)",
    )
    .run(Date.now(), Date.now());
}

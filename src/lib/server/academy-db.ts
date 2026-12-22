import type { DatabaseSync } from "node:sqlite";
export function initializeAcademy(db: DatabaseSync) {
  db.exec(`
CREATE TABLE IF NOT EXISTS course (
 id TEXT PRIMARY KEY, title TEXT NOT NULL, intro TEXT NOT NULL, published INTEGER NOT NULL, version INTEGER NOT NULL, lessons TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS course_trash (
 courseId TEXT PRIMARY KEY REFERENCES course(id), removed INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS course_asset (
 id TEXT PRIMARY KEY, type TEXT NOT NULL, name TEXT NOT NULL, owner TEXT NOT NULL, created INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS course_document (
 courseId TEXT NOT NULL REFERENCES course(id), assetId TEXT PRIMARY KEY REFERENCES course_asset(id),
 title TEXT NOT NULL, position INTEGER NOT NULL, UNIQUE(courseId,position)
);
CREATE TABLE IF NOT EXISTS course_progress (
 userId TEXT NOT NULL REFERENCES user(id), courseId TEXT NOT NULL REFERENCES course(id), lessonId TEXT NOT NULL,
 PRIMARY KEY(userId,courseId,lessonId)
);
CREATE TABLE IF NOT EXISTS course_offer (
 id TEXT PRIMARY KEY, title TEXT NOT NULL, price INTEGER NOT NULL, courseIds TEXT NOT NULL, active INTEGER NOT NULL, version INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS course_order (
 id TEXT PRIMARY KEY, userId TEXT NOT NULL REFERENCES user(id), offerId TEXT, title TEXT NOT NULL, amount INTEGER NOT NULL,
 source TEXT NOT NULL, status TEXT NOT NULL, created INTEGER NOT NULL, courseIds TEXT NOT NULL, note TEXT NOT NULL DEFAULT '',
 revoked INTEGER, checkout TEXT, providerId TEXT UNIQUE, providerTime INTEGER, requestId TEXT UNIQUE
);
CREATE INDEX IF NOT EXISTS course_order_access ON course_order(userId,status,revoked);
CREATE TABLE IF NOT EXISTS asaas_event (id TEXT PRIMARY KEY, orderId TEXT NOT NULL, event TEXT NOT NULL, received INTEGER NOT NULL);
CREATE UNIQUE INDEX IF NOT EXISTS pending_checkout ON course_order(userId,offerId) WHERE status='pending' AND source='online';
`);
  if (
    !db
      .prepare("PRAGMA table_info(course_order)")
      .all()
      .some((column) => column.name === "method")
  ) {
    db.exec("ALTER TABLE course_order ADD COLUMN method TEXT");
  }
}

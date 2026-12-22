import { randomUUID, randomBytes } from "node:crypto";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
import { database, initializePortal } from "../src/lib/server/database";
import { hasAccess } from "../src/lib/server/academy";
import { authorized, checkout, reconcile } from "../src/lib/server/gateway";
const token = randomBytes(32).toString("hex");
Object.assign(process.env, {
  OLIMPUS_DATA_DIR: mkdtempSync(join(tmpdir(), "olimpus-academy-")),
  ASAAS_WEBHOOK_TOKEN: token,
  ASAAS_API_KEY: randomUUID(),
  ASAAS_ENV: "sandbox",
  BETTER_AUTH_URL: "https://site.example.test",
  OLIMPUS_LOCAL_MODE: "false",
});
const db = database();
db.exec(
  "CREATE TABLE user(id TEXT PRIMARY KEY); INSERT INTO user VALUES ('aluna'),('outro');",
);
initializePortal();
const courses = [randomUUID(), randomUUID()];
for (const id of courses)
  db.prepare("INSERT INTO course VALUES(?, 'Teste','',1,1,'[]')").run(id);
const offer = {
  title: "Teste",
  id: randomUUID(),
  courses,
  price: 10039,
  active: true,
  version: 1,
};
const session = randomUUID();
let reference = "";
globalThis.fetch = async (input, init) => {
  assert.equal(input, "https://api-sandbox.asaas.com/v3/checkouts");
  const payload = JSON.parse(String(init?.body));
  assert.equal(payload.items[0].value, 100.39);
  assert.deepEqual(payload.billingTypes, ["PIX", "CREDIT_CARD"]);
  reference = payload.externalReference;
  return Response.json({ id: session });
};
assert.ok((await checkout("aluna", offer)).url.endsWith(session));
await assert.rejects(checkout("aluna", offer), /andamento/);
const request = (key: string) =>
  new Request("https://site.example.test/api/payments/asaas", {
    headers: { "asaas-access-token": key },
  });
assert.ok(!authorized(request("")));
assert.ok(!authorized(request(token.split("").reverse().join(""))));
assert.ok(authorized(request(token)));
const paid = {
  id: "event1",
  event: "CHECKOUT_PAID",
  checkout: {
    id: session,
    externalReference: reference,
    status: "PAID",
    items: [{ value: 100.39, quantity: 1 }],
  },
};
assert.equal(
  reconcile({
    ...paid,
    checkout: { ...paid.checkout, items: [{ value: 1, quantity: 1 }] },
  }),
  false,
);
assert.equal(hasAccess("aluna", courses[0]), false);
assert.ok(reconcile(paid));
assert.ok(reconcile(paid));
assert.equal(db.prepare("SELECT count(*) n FROM asaas_event").get()?.n, 1);
assert.ok(
  courses.every((id) => hasAccess("aluna", id) && !hasAccess("outro", id)),
);
assert.ok(
  reconcile({
    id: "event2",
    event: "PAYMENT_REFUNDED",
    payment: { checkoutSession: session },
  }),
);
assert.ok(reconcile({ ...paid, id: "event3" }));
assert.ok(courses.every((id) => !hasAccess("aluna", id)));
for (const method of ["PIX", "CREDIT_CARD"] as const) {
  const id = randomUUID();
  globalThis.fetch = async (input, init) => {
    assert.deepEqual(JSON.parse(String(init?.body)).billingTypes, [method]);
    return Response.json({ id });
  };
  await checkout("outro", { ...offer, id: randomUUID() }, method);
  assert.equal(
    db.prepare("SELECT method FROM course_order WHERE providerId=?").get(id)
      ?.method,
    method,
  );
  assert.equal(hasAccess("outro", courses[0]), false);
}
console.log(
  "PASS escolhas separadas de Pix e cartão, sem liberação antecipada.",
);
db.close();
console.log(
  "PASS Asaas simulado localmente: corpo do pedido, valor, token, repetição, liberação, isolamento, estorno e notificação tardia.",
);

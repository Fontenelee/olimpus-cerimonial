import { randomUUID, timingSafeEqual } from "node:crypto";
import type { Offer } from "../academy";
import { database } from "./database";
import { PortalError } from "./portal";
const origin = () => process.env.BETTER_AUTH_URL?.replace(/\/$/, "");
export function gatewayReady() {
  return !!(
    process.env.ASAAS_API_KEY &&
    (process.env.ASAAS_WEBHOOK_TOKEN || "").length >= 32 &&
    origin()?.startsWith("https://") &&
    ["sandbox", "production"].includes(process.env.ASAAS_ENV || "") &&
    process.env.OLIMPUS_LOCAL_MODE === "false"
  );
}
export async function checkout(
  user: string,
  offer: Offer,
  method?: "PIX" | "CREDIT_CARD",
) {
  if (!gatewayReady())
    throw new PortalError(
      503,
      "Pagamento on-line indisponível. Combine o pagamento com a equipe.",
    );
  const db = database(),
    now = Date.now();
  db.prepare(
    "UPDATE course_order SET status='expired' WHERE source='online' AND status='pending' AND (created<? OR (checkout IS NULL AND created<?))",
  ).run(now - 3700000, now - 60000);
  if (
    db
      .prepare(
        "SELECT id FROM course_order WHERE userId=? AND offerId=? AND status='pending'",
      )
      .get(user, offer.id)
  )
    throw new PortalError(
      409,
      "Já há um pedido em andamento. Confira a aba Pagamentos.",
    );
  const id = randomUUID();
  db.prepare(
    "INSERT INTO course_order(id,userId,offerId,title,amount,source,status,created,courseIds,method) VALUES(?,?,?,?,?,'online','pending',?,?,?)",
  ).run(
    id,
    user,
    offer.id,
    offer.title,
    offer.price,
    now,
    JSON.stringify(offer.courses),
    method ?? null,
  );
  const back = origin() + "/area/cursos?pagamentos=1";
  const live = process.env.ASAAS_ENV === "production";
  try {
    const response = await fetch(
      (live ? "https://api.asaas.com" : "https://api-sandbox.asaas.com") +
        "/v3/checkouts",
      {
        method: "POST",
        headers: {
          access_token: process.env.ASAAS_API_KEY!,
          "Content-Type": "application/json",
          "User-Agent": "Olimpus-Cerimonial/2.3",
        },
        redirect: "error",
        signal: AbortSignal.timeout(15000),
        body: JSON.stringify({
          billingTypes: method ? [method] : ["PIX", "CREDIT_CARD"],
          chargeTypes: ["DETACHED"],
          minutesToExpire: 60,
          externalReference: id,
          callback: {
            successUrl: back,
            cancelUrl: back + "&retorno=cancelado",
            expiredUrl: back + "&retorno=expirado",
          },
          items: [
            {
              name: offer.title,
              description: "Cursos Olimpus Cerimonial",
              quantity: 1,
              value: offer.price / 100,
            },
          ],
        }),
      },
    );
    if (!response.ok) throw new Error();
    const p = await response.json();
    if (typeof p.id !== "string" || !/^[a-zA-Z0-9_-]{8,100}$/.test(p.id))
      throw new Error();
    const url =
      (live ? "https://asaas.com" : "https://sandbox.asaas.com") +
      "/checkoutSession/show?id=" +
      p.id;
    db.prepare(
      "UPDATE course_order SET checkout=?,providerId=? WHERE id=?",
    ).run(url, p.id, id);
    return { url };
  } catch {
    db.prepare(
      "UPDATE course_order SET status='failed' WHERE id=? AND status='pending'",
    ).run(id);
    throw new PortalError(
      502,
      "Não foi possível iniciar o pagamento no Asaas. Tente novamente mais tarde.",
    );
  }
}
export function authorized(req: Request) {
  const secret = Buffer.from(process.env.ASAAS_WEBHOOK_TOKEN || ""),
    received = Buffer.from(req.headers.get("asaas-access-token") || "");
  return (
    secret.length >= 32 &&
    secret.length === received.length &&
    timingSafeEqual(secret, received)
  );
}
const result: Record<string, string> = {
  CHECKOUT_PAID: "approved",
  CHECKOUT_CANCELED: "cancelled",
  CHECKOUT_EXPIRED: "expired",
  PAYMENT_REFUNDED: "refunded",
  PAYMENT_PARTIALLY_REFUNDED: "refunded",
  PAYMENT_CHARGEBACK_REQUESTED: "charged_back",
  PAYMENT_CHARGEBACK_DISPUTE: "charged_back",
  PAYMENT_REFUND_IN_PROGRESS: "in_mediation",
};
export function reconcile(payload: unknown) {
  if (!payload || typeof payload !== "object") return false;
  const {
    id,
    event,
    checkout: session,
    payment,
  } = payload as Record<string, any>;
  if (
    typeof id !== "string" ||
    !id ||
    id.length > 250 ||
    typeof event !== "string"
  )
    return false;
  if (!Object.hasOwn(result, event)) return true;
  const db = database(),
    next = result[event];
  const isCheckout = event.startsWith("CHECKOUT_");
  const checkoutId = isCheckout ? session?.id : payment?.checkoutSession;
  const ref = isCheckout
    ? session?.externalReference
    : payment?.externalReference;
  if (isCheckout && typeof checkoutId !== "string") return false;
  const o =
    typeof checkoutId === "string"
      ? db
          .prepare(
            "SELECT * FROM course_order WHERE providerId=? AND source='online'",
          )
          .get(checkoutId)
      : typeof ref === "string"
        ? db
            .prepare(
              "SELECT * FROM course_order WHERE id=? AND source='online'",
            )
            .get(ref)
        : null;
  if (!o) {
    if (
      typeof ref === "string" &&
      db
        .prepare(
          "SELECT 1 FROM course_order WHERE id=? AND source='online' AND providerId IS NULL",
        )
        .get(ref)
    )
      throw new Error("Checkout em criação");
    return true;
  }
  if (isCheckout && ref && ref !== o.id) return false;
  if (next === "approved") {
    const item = session.items?.[0];
    if (
      !Array.isArray(session.items) ||
      session.items.length !== 1 ||
      item?.quantity !== 1 ||
      typeof item.value !== "number" ||
      Math.round(item.value * 100) !== o.amount ||
      session.status !== "PAID"
    )
      return false;
  }
  db.exec("BEGIN IMMEDIATE");
  try {
    const inserted = db
      .prepare("INSERT OR IGNORE INTO asaas_event VALUES(?,?,?,?)")
      .run(id, o.id, event, Date.now());
    if (inserted.changes) {
      const terminal = ["refunded", "charged_back"].includes(String(o.status));
      const reverse = ["refunded", "charged_back", "in_mediation"].includes(
        next,
      );
      if (
        !terminal &&
        (reverse ||
          (next === "approved" && o.status !== "in_mediation") ||
          o.status === "pending")
      ) {
        db.prepare("UPDATE course_order SET status=? WHERE id=?").run(
          next,
          o.id,
        );
        db.prepare(
          "INSERT INTO audit_event(actorId,action,targetId,createdAt) VALUES(?,?,?,?)",
        ).run("asaas", event, o.id, Date.now());
      }
    }
    db.exec("COMMIT");
    return true;
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}

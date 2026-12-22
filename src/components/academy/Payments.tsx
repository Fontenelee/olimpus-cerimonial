"use client";
import { useState } from "react";
import {
  money,
  statusNames,
  type AcademyData,
  type Course,
  type Offer,
  type Order,
} from "@/lib/academy";

export type Method = "PIX" | "CREDIT_CARD";
const methods: Method[] = ["PIX", "CREDIT_CARD"];
export function PaymentChoice({
  offer,
  courses,
  method,
  change,
  demo,
}: {
  offer: Offer;
  courses: Course[];
  method: Method;
  change: (value: Method) => void;
  demo: boolean;
}) {
  return (
    <>
      <div className="ac-summary">
        <div>
          <small>
            {offer.courses.length > 1 ? "Pacote de cursos" : "Curso avulso"}
          </small>
          <h2>{offer.title}</h2>
        </div>
        <div>
          <small>Total à vista</small>
          <strong>{money(offer.price)}</strong>
        </div>
      </div>
      <ul>
        {offer.courses.map((id) => {
          const c = courses.find((c) => c.id === id);
          return (
            <li key={id}>
              {c?.title !== offer.title && c?.title + " · "}
              {c?.count} {c?.count === 1 ? "tópico" : "tópicos"}
              {c?.access ? " (já liberado)" : ""}
            </li>
          );
        })}
      </ul>
      <fieldset className="ac-methods">
        <legend>Como prefere pagar?</legend>
        {methods.map((m) => (
          <label key={m}>
            <input
              type="radio"
              name="method"
              checked={method === m}
              onChange={() => change(m)}
            />
            <svg
              aria-hidden
              width="26"
              height="26"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              {m === "PIX" ? (
                <path d="M10 3q2-2 4 0l7 7q2 2 0 4l-7 7q-2 2-4 0l-7-7q-2-2 0-4zM5 8h3l4 4 4-4h3M5 16h3l4-4 4 4h3" />
              ) : (
                <>
                  <rect x="2" y="5" width="20" height="14" rx="2" />
                  <path d="M2 10h20M5 15h5" />
                </>
              )}
            </svg>
            {m === "PIX" ? "Pix" : "Cartão de crédito"}
          </label>
        ))}
      </fieldset>
      <p>
        {demo
          ? "A simulação libera as aulas nesta aba. Nenhum dado de pagamento é necessário."
          : method === "PIX"
            ? "No Asaas, escaneie o QR Code ou copie o código Pix. As aulas serão liberadas após a confirmação do pagamento."
            : "Informe os dados do cartão apenas no Asaas. Acompanhe a confirmação na aba Pagamentos."}
      </p>
    </>
  );
}
const source = (o: Order) =>
  o.source === "online"
    ? "Asaas" +
      (o.method === "PIX"
        ? " · Pix"
        : o.method === "CREDIT_CARD"
          ? " · Cartão de crédito"
          : "")
    : o.source === "manual"
      ? "Particular"
      : "Sem cobrança";
const category = (o: Order) =>
  o.status === "pending"
    ? "pending"
    : o.status === "approved"
      ? o.amount
        ? "paid"
        : "free"
      : "other";
const clean = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
export function Payments({
  data,
  demo,
  revoke,
  go,
}: {
  data: AcademyData;
  demo: boolean;
  revoke: (id: string) => void;
  go: (tab: string) => void;
}) {
  const { orders, admin, clients, courses } = data;
  const [term, setTerm] = useState(""),
    [filter, setFilter] = useState("all");
  const people = new Map(clients.map((c) => [c.id, c.name + " · " + c.email]));
  const names = new Map(courses.map((c) => [c.id, c.title]));
  const included = (o: Order) =>
    o.courseIds.map((id) => names.get(id) || "Curso indisponível").join(" · ");
  const items = orders.filter(
    (o) =>
      (filter === "all" || category(o) === filter) &&
      clean(
        [o.title, o.id, people.get(o.userId), source(o), included(o)].join(" "),
      ).includes(clean(term.trim())),
  );
  const paid = orders
    .filter((o) => category(o) === "paid")
    .reduce((a, o) => a + o.amount, 0);
  const pending = orders.filter((o) => category(o) === "pending");
  return (
    <>
      <section aria-label="Resumo de pagamentos" className="ac-stats">
        <div>
          <small>
            {admin ? "Recebimentos confirmados" : "Total pago"}
            {demo ? " · simulação" : ""}
          </small>
          <strong>{money(paid)}</strong>
        </div>
        <div>
          <small>Em aberto</small>
          <strong>{money(pending.reduce((a, o) => a + o.amount, 0))}</strong>
        </div>
        <button
          className="ink"
          onClick={() => go(admin ? "Liberar acesso" : "Catálogo")}
        >
          {admin ? "Registrar pagamento particular" : "Ver catálogo"}
        </button>
      </section>
      {!demo && !data.online && (
        <p className="ac-notice">
          {admin
            ? "O Asaas ainda não está configurado. Você pode registrar valores recebidos por fora."
            : "Para combinar um pagamento particular, abra o catálogo e fale com a equipe."}
        </p>
      )}
      {orders.length > 0 && (
        <div className="ac-tools">
          <label>
            {admin
              ? "Buscar cliente, curso ou pedido"
              : "Buscar curso ou pedido"}
            <input
              type="search"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder={
                admin ? "Nome, e-mail ou referência" : "Nome ou referência"
              }
            />
          </label>
          <label>
            Situação
            <select value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="all">Todos os pedidos</option>
              <option value="paid">Pagos</option>
              <option value="pending">Em aberto</option>
              <option value="free">Sem cobrança</option>
              <option value="other">Estornos, falhas e outros</option>
            </select>
          </label>
        </div>
      )}
      {!items.length && (
        <p role="status">
          {orders.length
            ? "Nenhum resultado para essa busca."
            : "Seus pedidos e liberações aparecerão aqui."}
        </p>
      )}
      {items.map((o) => (
        <details
          className="ac-receipt"
          key={o.id}
          open={o.status === "pending" || undefined}
        >
          <summary>
            <span>
              <strong>{o.title}</strong>
              <small>
                {admin
                  ? (people.get(o.userId) || "Conta indisponível") + " · "
                  : ""}
                {new Date(o.created).toLocaleDateString("pt-BR")} · {source(o)}
              </small>
            </span>
            <span className={"ac-status " + category(o)}>
              {o.revoked
                ? "Acesso revogado"
                : category(o) === "free"
                  ? "Sem cobrança"
                  : statusNames[o.status]}
            </span>
            <b>{money(o.amount)}</b>
            <span className="ac-chevron" aria-hidden />
          </summary>
          <div className="ac-detail">
            <p>
              <strong>Cursos</strong> · {included(o)}
            </p>
            <p>Referência · {o.id}</p>
            <p>
              {new Date(o.created).toLocaleString("pt-BR")} ·{" "}
              {o.source === "courtesy"
                ? "Liberação sem cobrança"
                : statusNames[o.status]}
              {o.revoked
                ? " · Acesso revogado em " +
                  new Date(o.revoked).toLocaleDateString("pt-BR")
                : ""}
            </p>
            {admin && o.note && <p>Nota interna · {o.note}</p>}
            {!admin && o.status === "pending" && (
              <p>
                A confirmação pode levar alguns minutos. Confira o status antes
                de iniciar outro pagamento.
              </p>
            )}
            <div className="ac-flex">
              {admin && o.status === "approved" && !o.revoked && (
                <button
                  onClick={() => {
                    if (
                      confirm(
                        "Revogar somente o acesso deste pedido? Outros pedidos continuam válidos. Isso não faz estorno.",
                      )
                    )
                      revoke(o.id);
                  }}
                >
                  Revogar acesso
                </button>
              )}
              {!admin && !o.revoked && o.status === "approved" && (
                <button onClick={() => go("Meus cursos")}>
                  Acessar meus cursos
                </button>
              )}
              {!admin && o.checkout && o.status === "pending" && (
                <a href={o.checkout}>Retomar pagamento no Asaas</a>
              )}
              {!admin && !demo && <a href="/area/">Falar com a equipe</a>}
            </div>
          </div>
        </details>
      ))}
    </>
  );
}

"use client";
import { Travel } from "@/components/Travel";
import { site, photos } from "@/content/site";
import { useCallback, useEffect, useRef, useState } from "react";
import { portalFetch, authRequest } from "@/lib/portal-client";
import {
  stageLabels,
  stages,
  profileSchema,
  type eventSchema,
} from "@/lib/portal-validation";
import { PortalIcon } from "./PortalIcons";
import type { z } from "zod";
type Person = {
  id: string;
  name: string;
  email: string;
  role: "client" | "staff" | "admin";
  phone: string | null;
  cpfMasked: string | null;
  profileComplete: boolean;
};
type Thread = {
  id: string;
  ownerId: string | null;
  kind: "team" | "client";
  title: string;
  name?: string;
  email?: string;
  stage: keyof typeof stageLabels;
  eventType: string;
  eventDate: string;
  city: string;
  guests: string;
  lastMessage: string | null;
  updatedAt: number;
  unread: number;
};
type Message = {
  id: number;
  body: string;
  senderId: string;
  senderName: string;
  createdAt: number;
  clientId: string;
};
type Detail = {
  conversation: Thread & { internalNotes?: string };
  messages: Message[];
  counterpartRead: number;
  hasMore: boolean;
};
type State = { viewer: Person; conversations: Thread[] };
const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0])
    .join("")
    .toUpperCase();
const hour = (time: number) =>
  new Date(time).toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });
const date = (time: number) =>
  new Date(time).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
  });
const merge = (old: Message[], next: Message[]) =>
  [...new Map([...old, ...next].map((m) => [m.id, m])).values()].sort(
    (a, b) => a.id - b.id,
  );
export function RelationshipApp() {
  const [state, setState] = useState<State | null>(null);
  const [active, setActive] = useState("");
  const [detail, setDetail] = useState<Detail | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [network, setNetwork] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("todos");
  const [showDetails, setShowDetails] = useState(false);
  const [showTeam, setShowTeam] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const feed = useRef<HTMLDivElement>(null);
  const activeRef = useRef(active);
  activeRef.current = active;
  const readRef = useRef<Record<string, number>>({});
  const sendRef = useRef<{
    conversationId: string;
    body: string;
    id: string;
  } | null>(null);
  const positions = useRef(new Map<string, number>());
  const nearBottom = useRef(true);
  const firstLoad = useRef(true);
  const initialSelection = useRef(false);
  const isStaff =
    state?.viewer.role === "staff" || state?.viewer.role === "admin";
  const loadList = useCallback(async () => {
    const data = await portalFetch<State>("/api/portal");
    setState(data);
    setNetwork("");
    if (
      !initialSelection.current &&
      !activeRef.current &&
      data.viewer.role === "client" &&
      data.conversations[0]
    ) {
      initialSelection.current = true;
      setActive(data.conversations[0].id);
    }
  }, []);
  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    const tick = async () => {
      if (!document.hidden) {
        try {
          await loadList();
        } catch (e) {
          if (!cancelled)
            setNetwork(
              e instanceof Error ? e.message : "Não foi possível atualizar.",
            );
        }
      }
      if (!cancelled) timer = setTimeout(tick, 3500);
    };
    void tick();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [loadList]);
  const read = useCallback(async (id: string, last: number) => {
    if (
      !last ||
      document.hidden ||
      readRef.current[id] >= last ||
      !nearBottom.current
    )
      return;
    readRef.current[id] = last;
    try {
      await portalFetch(`/api/portal/conversations/${id}/read`, {
        method: "POST",
        body: JSON.stringify({ lastMessageId: last }),
      });
      setState((old) =>
        old
          ? {
              ...old,
              conversations: old.conversations.map((c) =>
                c.id === id ? { ...c, unread: 0 } : c,
              ),
            }
          : old,
      );
    } catch {
      readRef.current[id] = 0;
    }
  }, []);
  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    setDetail(null);
    setMessages([]);
    firstLoad.current = true;
    nearBottom.current = true;
    const tick = async () => {
      if (!document.hidden) {
        try {
          const data = await portalFetch<Detail>(
            `/api/portal/conversations/${active}`,
          );
          if (!cancelled) {
            setDetail((old) => ({
              ...data,
              hasMore: old?.hasMore ?? data.hasMore,
            }));
            setMessages((old) => merge(old, data.messages));
            setNetwork("");
          }
        } catch (e) {
          if (!cancelled)
            setNetwork(
              e instanceof Error
                ? e.message
                : "Não foi possível atualizar a conversa.",
            );
        }
      }
      if (!cancelled) timer = setTimeout(tick, 2500);
    };
    void tick();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [active]);
  useEffect(() => {
    if (!messages.length) return;
    if (firstLoad.current && positions.current.has(active) && feed.current) {
      feed.current.scrollTop = positions.current.get(active)!;
      nearBottom.current =
        feed.current.scrollHeight -
          feed.current.clientHeight -
          feed.current.scrollTop <
        100;
      firstLoad.current = false;
    }
    if (firstLoad.current || nearBottom.current) {
      feed.current?.scrollTo({ top: feed.current.scrollHeight });
      firstLoad.current = false;
      nearBottom.current = true;
      if (!showDetails && !showTeam)
        void read(active, messages[messages.length - 1].id);
    }
  }, [messages, active, read, showDetails, showTeam]);
  function select(id: string) {
    setActive(id);
    setShowDetails(false);
    setShowTeam(false);
    setError("");
  }
  async function send(e: React.FormEvent) {
    e.preventDefault();
    const submittedDraft = drafts[active] || "";
    const text = submittedDraft.trim();
    if (!text || sending) return;
    const id = active;
    if (
      !sendRef.current ||
      sendRef.current.body !== text ||
      sendRef.current.conversationId !== id
    )
      sendRef.current = {
        conversationId: id,
        body: text,
        id: crypto.randomUUID(),
      };
    setSending(true);
    setError("");
    let persisted = false;
    try {
      await portalFetch(`/api/portal/conversations/${id}/messages`, {
        method: "POST",
        body: JSON.stringify({ body: text, clientId: sendRef.current.id }),
      });
      persisted = true;
      setDrafts((old) =>
        old[id] === submittedDraft ? { ...old, [id]: "" } : old,
      );
      sendRef.current = null;
      const data = await portalFetch<Detail>(`/api/portal/conversations/${id}`);
      if (activeRef.current === id) {
        nearBottom.current = true;
        setDetail((old) => ({
          ...data,
          hasMore: old?.hasMore ?? data.hasMore,
        }));
        setMessages((old) => merge(old, data.messages));
      }
      await loadList();
    } catch (e) {
      if (persisted) {
        setNetwork(
          "Sua mensagem foi salva. A atualização da conversa será retomada automaticamente.",
        );
      } else {
        setError(
          `Não foi possível confirmar o envio. Tente novamente sem alterar a mensagem para evitar duplicação. ${e instanceof Error ? e.message : ""}`,
        );
      }
    } finally {
      setSending(false);
    }
  }
  async function older() {
    if (!messages[0]) return;
    setLoadingOlder(true);
    const id = active;
    const previousHeight = feed.current?.scrollHeight || 0;
    try {
      const data = await portalFetch<Detail>(
        `/api/portal/conversations/${id}?before=${messages[0].id}`,
      );
      if (activeRef.current === id) {
        nearBottom.current = false;
        setMessages((old) => merge(data.messages, old));
        setDetail((old) => (old ? { ...old, hasMore: data.hasMore } : data));
        requestAnimationFrame(() => {
          if (feed.current)
            feed.current.scrollTop = feed.current.scrollHeight - previousHeight;
        });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Tente novamente.");
    } finally {
      setLoadingOlder(false);
    }
  }
  if (!state)
    return (
      <main className="portal-loading">
        <img
          src={site.logo}
          width="100"
          height="100"
          alt="Olimpus Cerimonial"
        />
        <h1>Preparando sua área…</h1>
        <p role="status">{network || "Carregando suas conversas."}</p>
        {network && (
          <button className="portal-button" onClick={() => void loadList()}>
            Tentar novamente
          </button>
        )}
      </main>
    );
  if (!state.viewer.profileComplete)
    return (
      <CompleteProfile
        person={state.viewer}
        onComplete={() => {
          if (new URLSearchParams(location.search).get("destino") === "cursos")
            location.replace("/area/cursos");
          else if (
            new URLSearchParams(location.search).get("destino") === "perfil"
          )
            location.replace("/area/perfil/");
          else void loadList();
        }}
      />
    );
  const selected = state.conversations.find((c) => c.id === active);
  const title =
    selected?.kind === "team"
      ? "Equipe Olimpus"
      : isStaff
        ? selected?.name || "Conversa"
        : "Equipe Olimpus";
  const threads = state.conversations.filter(
    (c) =>
      c.kind === "client" &&
      (filter === "todos" ||
        (filter === "nao_lidas" && c.unread > 0) ||
        c.stage === filter) &&
      `${c.name || ""} ${c.email || ""} ${c.eventType} ${c.city}`
        .toLocaleLowerCase("pt-BR")
        .includes(search.toLocaleLowerCase("pt-BR")),
  );
  const unread = state.conversations.reduce((n, c) => n + c.unread, 0);
  const teamUnread =
    state.conversations.find((c) => c.kind === "team")?.unread || 0;
  return (
    <main
      className={`relationship-app ${active ? "has-active" : ""} ${showDetails ? "details-open" : ""}`}
    >
      <aside className="portal-rail">
        <a href="/" className="portal-logo">
          <img
            src={site.logo}
            width="84"
            height="84"
            alt="Olimpus Cerimonial — início"
          />
        </a>
        <Travel
          view={JSON.stringify([active, showTeam, showDetails])}
          restore={(point) => {
            const [id, team, details] = JSON.parse(point);
            const valid = state.conversations.some((c) => c.id === id);
            select(valid ? id : "");
            setShowTeam(team && state.viewer.role === "admin");
            setShowDetails(details && valid);
          }}
        />
        <nav aria-label="Sua área">
          {!isStaff && (
            <button
              aria-label="Meu perfil"
              title="Meu perfil"
              onClick={() => location.assign("/area/perfil/")}
            >
              <PortalIcon name="profile" />
              <span>Meu perfil</span>
            </button>
          )}
          {state.viewer.role === "admin" && (
            <button
              aria-label="Administrar site"
              title="Administrar site"
              onClick={() => location.assign("/admin/")}
            >
              <PortalIcon name="settings" />
              <span>Administrar site</span>
            </button>
          )}
          <button
            className={!showTeam && selected?.kind !== "team" ? "active" : ""}
            onClick={() => {
              select("");
            }}
          >
            <PortalIcon name="chat" />
            <span>Conversas</span>
            {unread > 0 && <b>{unread}</b>}
          </button>
          {state.viewer.role !== "staff" && (
            <button
              aria-label={isStaff ? "Gerenciar cursos" : "Meus cursos"}
              onClick={() => location.assign("/area/cursos/")}
            >
              <svg
                width="21"
                height="21"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                aria-hidden
              >
                <path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14" />
              </svg>
              <span>{isStaff ? "Gerenciar cursos" : "Meus cursos"}</span>
            </button>
          )}
          {isStaff && (
            <button
              className={selected?.kind === "team" && !showTeam ? "active" : ""}
              onClick={() => select("equipe-interna")}
            >
              <PortalIcon name="team" />
              <span>Grupo da equipe</span>
              {teamUnread > 0 && <b>{teamUnread}</b>}
            </button>
          )}
          {state.viewer.role === "admin" && (
            <button
              className={showTeam ? "active" : ""}
              onClick={() => {
                setShowTeam(true);
                setShowDetails(false);
              }}
            >
              <PortalIcon name="settings" />
              <span>Gerenciar equipe</span>
            </button>
          )}
        </nav>
        <div className="rail-account">
          <div className="person-avatar">{initials(state.viewer.name)}</div>
          <span>
            {state.viewer.name.split(" ")[0]}
            <small>{isStaff ? "Equipe Olimpus" : "Cliente"}</small>
          </span>
          <button
            aria-label="Sair da conta"
            onClick={async () => {
              try {
                await authRequest("sign-out", {});
                location.assign("/entrar/");
              } catch (e) {
                setError(e instanceof Error ? e.message : "Tente novamente.");
              }
            }}
          >
            <PortalIcon name="logout" size={18} />
          </button>
        </div>
      </aside>
      {showTeam ? (
        <TeamManager onClose={() => setShowTeam(false)} />
      ) : (
        <>
          <aside className="conversation-sidebar">
            <div className="inbox-heading">
              <div>
                <h1>{isStaff ? "Conversas" : "Seu atendimento"}</h1>
                <p>
                  {isStaff
                    ? "Cada história, uma conversa."
                    : "Tudo sobre o seu grande momento."}
                </p>
              </div>
              <span className="inbox-count">
                {state.conversations.filter((c) => c.kind === "client").length}
              </span>
            </div>
            {isStaff && (
              <>
                <label className="inbox-search">
                  <PortalIcon name="search" size={18} />
                  <input
                    aria-label="Buscar conversas"
                    placeholder="Buscar nome, e-mail ou evento"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </label>
                <label className="inbox-filter">
                  <span>Mostrar</span>
                  <select
                    aria-label="Filtrar conversas"
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                  >
                    <option value="todos">Todos os contatos</option>
                    <option value="nao_lidas">Não lidas</option>
                    {stages.map((s) => (
                      <option key={s} value={s}>
                        {stageLabels[s]}
                      </option>
                    ))}
                  </select>
                </label>
              </>
            )}
            <div className="thread-list">
              {threads.length ? (
                threads.map((c) => (
                  <button
                    key={c.id}
                    className={`thread-row ${active === c.id ? "selected" : ""}`}
                    onClick={() => select(c.id)}
                    aria-current={active === c.id ? "true" : undefined}
                  >
                    <div className="person-avatar">
                      {initials(isStaff ? c.name || "Contato" : "Olimpus")}
                    </div>
                    <div className="thread-copy">
                      <div>
                        <strong>{isStaff ? c.name : "Equipe Olimpus"}</strong>
                        <time>{date(c.updatedAt)}</time>
                      </div>
                      <p>
                        {c.lastMessage || "A conversa começa com uma mensagem."}
                      </p>
                      <div>
                        {isStaff && (
                          <span className={`stage-badge stage-${c.stage}`}>
                            {stageLabels[c.stage]}
                          </span>
                        )}
                        {c.unread > 0 && (
                          <b
                            className="unread-count"
                            aria-label={`${c.unread} mensagens não lidas`}
                          >
                            {c.unread}
                          </b>
                        )}
                      </div>
                    </div>
                  </button>
                ))
              ) : (
                <div className="inbox-empty">
                  <PortalIcon name="chat" size={26} />
                  <h2>
                    {search || filter !== "todos"
                      ? "Nenhuma conversa encontrada"
                      : "Um espaço para cada história"}
                  </h2>
                  <p>
                    {search || filter !== "todos"
                      ? "Experimente outro nome ou filtro."
                      : isStaff
                        ? "Quando um interessado criar sua conta, a conversa dele aparecerá aqui."
                        : "Sua conversa com a Olimpus aparecerá aqui."}
                  </p>
                </div>
              )}
            </div>
            <div className="sidebar-bottom">
              <PortalIcon name="lock" size={14} />
              <span>Conversas privadas com a Olimpus</span>
            </div>
          </aside>
          <section
            className="conversation-workspace"
            aria-label="Conversa selecionada"
          >
            {!active ? (
              <div className="conversation-welcome">
                <div className="welcome-symbol">
                  <PortalIcon name="chat" size={38} />
                </div>
                <h2>
                  Presença, mesmo
                  <br />
                  antes do grande dia.
                </h2>
                <p>
                  {isStaff
                    ? "Escolha uma conversa para acompanhar ideias, entender necessidades e dar continuidade ao atendimento."
                    : "Abra sua conversa com a Olimpus para contar o que você está planejando."}
                </p>
                {isStaff && (
                  <button
                    className="portal-button"
                    onClick={() => select("equipe-interna")}
                  >
                    <PortalIcon name="team" />
                    Abrir grupo da equipe
                  </button>
                )}
              </div>
            ) : (
              <>
                <header className="conversation-header">
                  <Travel
                    backLabel="Voltar para conversas"
                    previous={() => select("")}
                  />
                  <div className="person-avatar">
                    {initials(title || "Olimpus")}
                  </div>
                  <div>
                    <h2>{title}</h2>
                    <p>
                      {selected?.kind === "team"
                        ? "Grupo interno · somente a equipe"
                        : isStaff
                          ? selected?.eventType || "Vamos conhecer este evento"
                          : "Sua conversa privada com a equipe"}
                    </p>
                  </div>
                  {selected?.kind !== "team" && (
                    <button
                      className="conversation-details-button"
                      aria-expanded={showDetails}
                      onClick={() => setShowDetails(!showDetails)}
                    >
                      <PortalIcon name="event" />
                      <span>
                        {showDetails ? "Fechar detalhes" : "Sobre o evento"}
                      </span>
                    </button>
                  )}
                </header>
                {state.viewer.role !== "staff" &&
                  selected?.kind === "client" && (
                    <div className="ac-chat-link">
                      {!isStaff && <a href="/area/perfil/">Meu perfil</a>}
                      <a
                        href={
                          isStaff
                            ? "/area/cursos?cliente=" +
                              encodeURIComponent(selected.ownerId || "")
                            : "/area/cursos/"
                        }
                      >
                        {isStaff
                          ? "Liberar cursos para este cliente"
                          : "Meus cursos e pagamentos"}
                      </a>
                    </div>
                  )}
                {network && (
                  <p className="connection-status" role="status">
                    Atualização interrompida. Suas mensagens salvas permanecem
                    disponíveis. Tentando reconectar…
                  </p>
                )}
                <div className="chat-and-details">
                  <div className="chat-column">
                    <div
                      className="message-feed"
                      ref={feed}
                      role="log"
                      aria-label="Histórico de mensagens"
                      aria-live="polite"
                      onScroll={() => {
                        const el = feed.current;
                        if (!el || !el.clientHeight || !detail) return;
                        if (
                          el.scrollHeight - el.scrollTop - el.clientHeight >=
                          100
                        )
                          positions.current.set(active, el.scrollTop);
                        else positions.current.delete(active);
                        nearBottom.current =
                          el.scrollHeight - el.scrollTop - el.clientHeight <
                          100;
                        if (nearBottom.current && messages.length)
                          void read(active, messages[messages.length - 1].id);
                      }}
                    >
                      {!detail ? (
                        <div className="message-loading" role="status">
                          Carregando a conversa…
                        </div>
                      ) : (
                        <>
                          {detail.hasMore && (
                            <button
                              className="older-messages"
                              onClick={older}
                              disabled={loadingOlder}
                            >
                              {loadingOlder
                                ? "Carregando…"
                                : "Ver mensagens anteriores"}
                            </button>
                          )}
                          {!messages.length ? (
                            <div className="empty-conversation">
                              <PortalIcon
                                name={
                                  selected?.kind === "team" ? "team" : "chat"
                                }
                                size={30}
                              />
                              <h3>
                                {selected?.kind === "team"
                                  ? "O ponto de encontro da equipe."
                                  : "Vamos começar sua história?"}
                              </h3>
                              <p>
                                {selected?.kind === "team"
                                  ? "Alinhe os próximos passos com os integrantes do cerimonial. Clientes não acessam este grupo."
                                  : isStaff
                                    ? "Apresente-se e ajude este contato a dar o próximo passo."
                                    : "Conte o tipo de evento, o que já imaginou e como podemos ajudar."}
                              </p>
                            </div>
                          ) : (
                            messages.map((m, i) => (
                              <div key={m.id}>
                                {(i === 0 ||
                                  date(messages[i - 1].createdAt) !==
                                    date(m.createdAt)) && (
                                  <div className="message-date">
                                    {new Date(m.createdAt).toLocaleDateString(
                                      "pt-BR",
                                      {
                                        day: "numeric",
                                        month: "long",
                                        year: "numeric",
                                      },
                                    )}
                                  </div>
                                )}
                                <article
                                  className={`message-bubble ${m.senderId === state.viewer.id ? "own" : "received"}`}
                                >
                                  <span className="message-author">
                                    {m.senderId === state.viewer.id
                                      ? "Você"
                                      : m.senderName}
                                  </span>
                                  <p>{m.body}</p>
                                  <div className="message-meta">
                                    <time>{hour(m.createdAt)}</time>
                                    {m.senderId === state.viewer.id && (
                                      <span>
                                        {selected?.kind !== "team" &&
                                        detail.counterpartRead >= m.id
                                          ? "Lida"
                                          : "Enviada"}
                                        <PortalIcon name="check" size={13} />
                                      </span>
                                    )}
                                  </div>
                                </article>
                              </div>
                            ))
                          )}
                        </>
                      )}
                    </div>
                    <form className="message-composer" onSubmit={send}>
                      {error && (
                        <p className="composer-error" role="alert">
                          {error}
                        </p>
                      )}
                      <div>
                        <textarea
                          aria-label="Sua mensagem"
                          placeholder={
                            selected?.kind === "team"
                              ? "Escreva para a equipe…"
                              : "Escreva sua mensagem…"
                          }
                          rows={2}
                          maxLength={4000}
                          value={drafts[active] || ""}
                          onChange={(e) =>
                            setDrafts((old) => ({
                              ...old,
                              [active]: e.target.value,
                            }))
                          }
                          onKeyDown={(e) => {
                            if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                              e.preventDefault();
                              e.currentTarget.form?.requestSubmit();
                            }
                          }}
                        />
                        <button
                          type="submit"
                          className="send-message"
                          aria-label={
                            sending ? "Enviando mensagem" : "Enviar mensagem"
                          }
                          disabled={sending || !(drafts[active] || "").trim()}
                        >
                          <PortalIcon name="send" />
                        </button>
                      </div>
                      <p>
                        Ctrl + Enter para enviar
                        <span>{(drafts[active] || "").length}/4000</span>
                      </p>
                    </form>
                  </div>
                  {showDetails && detail && (
                    <EventDetails
                      key={active}
                      thread={detail.conversation}
                      isStaff={!!isStaff}
                      onClose={() => setShowDetails(false)}
                      onSaved={() => void loadList()}
                    />
                  )}
                </div>
              </>
            )}
          </section>
        </>
      )}
    </main>
  );
}
function CompleteProfile({
  person,
  onComplete,
}: {
  person: Person;
  onComplete: () => void;
}) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <main className="complete-profile">
      <Travel />
      <a href="/">
        <img src={site.logo} width="90" height="90" alt="Olimpus Cerimonial" />
      </a>
      <h1>Só mais alguns detalhes.</h1>
      <p>
        Olá, {person.name.split(" ")[0]}. Complete seus dados para acessar o
        atendimento e os cursos da Olimpus.
      </p>
      <form
        className="auth-form"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          const f = new FormData(e.currentTarget);
          const data = {
            name: String(f.get("name")),
            cpf: String(f.get("cpf")),
            phone: String(f.get("phone")),
          };
          const parsed = profileSchema.safeParse(data);
          if (!parsed.success) {
            setError(parsed.error.issues[0].message);
            setBusy(false);
            return;
          }
          try {
            await portalFetch("/api/portal/profile", {
              method: "POST",
              body: JSON.stringify({ ...parsed.data, privacyAccepted: true }),
            });
            onComplete();
          } catch (e) {
            setError(e instanceof Error ? e.message : "Tente novamente.");
          } finally {
            setBusy(false);
          }
        }}
      >
        <label>
          Nome completo
          <input
            name="name"
            autoComplete="name"
            defaultValue={person.name}
            required
          />
        </label>
        <label>
          CPF
          <input name="cpf" inputMode="numeric" required maxLength={14} />
        </label>
        <label>
          Telefone com DDD
          <input name="phone" autoComplete="tel" type="tel" required />
        </label>
        <label className="auth-consent">
          <input type="checkbox" required />
          <span>
            Li o <a href="/privacidade/">aviso de privacidade</a>.
          </span>
        </label>
        <button className="portal-button primary" disabled={busy}>
          {busy ? "Salvando…" : "Concluir cadastro"}
        </button>
        {error && (
          <p className="auth-error" role="alert">
            {error}
          </p>
        )}
      </form>
    </main>
  );
}
function EventDetails({
  thread,
  isStaff,
  onClose,
  onSaved,
}: {
  thread: Thread & { internalNotes?: string };
  isStaff: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [event, setEvent] = useState<z.infer<typeof eventSchema>>({
    eventType: thread.eventType as z.infer<typeof eventSchema>["eventType"],
    eventDate: thread.eventDate,
    city: thread.city,
    guests: thread.guests,
  });
  const [stage, setStage] = useState(thread.stage);
  const [notes, setNotes] = useState(thread.internalNotes || "");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <aside className="event-details">
      <div className="details-title">
        <h3>Sobre o evento</h3>
        <button
          className="icon-button"
          aria-label="Fechar detalhes do evento"
          onClick={onClose}
        >
          <PortalIcon name="close" />
        </button>
      </div>
      <p>Informações para dar continuidade à conversa.</p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setStatus("");
          try {
            await portalFetch(`/api/portal/conversations/${thread.id}`, {
              method: "PATCH",
              body: JSON.stringify({
                event,
                ...(isStaff ? { stage, internalNotes: notes } : {}),
              }),
            });
            setStatus("Informações salvas.");
            onSaved();
          } catch (e) {
            setStatus(
              e instanceof Error ? e.message : "Não foi possível salvar.",
            );
          } finally {
            setBusy(false);
          }
        }}
      >
        {isStaff ? (
          <label>
            Etapa do atendimento
            <select
              value={stage}
              onChange={(e) => setStage(e.target.value as typeof stage)}
            >
              {stages.map((s) => (
                <option key={s} value={s}>
                  {stageLabels[s]}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <label>
          Tipo de evento
          <select
            value={event.eventType}
            onChange={(e) =>
              setEvent({
                ...event,
                eventType: e.target.value as typeof event.eventType,
              })
            }
          >
            <option value="">Vamos conversar</option>
            <option>Casamento</option>
            <option>Formatura</option>
            <option>Outro evento</option>
          </select>
        </label>
        <label>
          Data prevista <span>(opcional)</span>
          <input
            type="date"
            value={event.eventDate}
            onChange={(e) => setEvent({ ...event, eventDate: e.target.value })}
          />
        </label>
        <label>
          Cidade e estado
          <input
            value={event.city}
            maxLength={120}
            onChange={(e) => setEvent({ ...event, city: e.target.value })}
            placeholder="Ex.: Brasília, DF"
          />
        </label>
        <label>
          Previsão de convidados
          <input
            value={event.guests}
            maxLength={60}
            onChange={(e) => setEvent({ ...event, guests: e.target.value })}
            placeholder="Ex.: 150 ou ainda não sei"
          />
        </label>
        {isStaff && (
          <label>
            Anotações internas
            <textarea
              rows={4}
              value={notes}
              maxLength={5000}
              onChange={(e) => setNotes(e.target.value)}
            />
            <span className="auth-help">Visíveis somente para a equipe.</span>
          </label>
        )}
        <button className="portal-button primary" disabled={busy}>
          {busy ? "Salvando…" : "Salvar informações"}
        </button>
        <p className="details-status" role="status">
          {status}
        </p>
      </form>
      <p className="auth-help">
        As informações não representam confirmação de data ou contratação.
      </p>
    </aside>
  );
}
function TeamManager({ onClose }: { onClose: () => void }) {
  const [members, setMembers] = useState<Person[]>([]);
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    try {
      const d = await portalFetch<{ members: Person[] }>("/api/portal/team");
      setMembers(d.members);
    } catch (e) {
      setStatus(e instanceof Error ? e.message : "Tente novamente.");
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  async function change(email: string, action: string) {
    setBusy(true);
    setStatus("");
    try {
      await portalFetch("/api/portal/team", {
        method: "POST",
        body: JSON.stringify({ email, action }),
      });
      setStatus(
        action === "add"
          ? "Integrante adicionado. A pessoa deve entrar novamente para acessar a equipe."
          : "Acesso da equipe removido.",
      );
      setEmail("");
      await load();
    } catch (e) {
      setStatus(e instanceof Error ? e.message : "Tente novamente.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="team-manager">
      <button className="portal-button" onClick={onClose}>
        <PortalIcon name="back" />
        Voltar às conversas
      </button>
      <h1>Sua equipe, no mesmo lugar.</h1>
      <p>
        Os integrantes podem atender os contatos e participar do grupo interno.
        Clientes nunca acessam esse grupo.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void change(email, "add");
        }}
      >
        <label>
          E-mail do integrante
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nome@exemplo.com"
          />
        </label>
        <button className="portal-button primary" disabled={busy}>
          {busy ? "Aguarde…" : "Adicionar à equipe"}
        </button>
        <p className="auth-help">
          A pessoa precisa criar uma conta no site antes de ser adicionada.
          Nenhum convite é enviado automaticamente.
        </p>
      </form>
      <p role="status">{status}</p>
      <ul>
        {members.map((m) => (
          <li key={m.id}>
            <div className="person-avatar">{initials(m.name)}</div>
            <div>
              <strong>{m.name}</strong>
              <span>{m.email}</span>
            </div>
            {m.role === "admin" ? (
              <span className="stage-badge">Administração</span>
            ) : (
              <button
                disabled={busy}
                className="remove-member"
                onClick={() => {
                  if (confirm(`Remover o acesso de ${m.name} à equipe?`))
                    void change(m.email, "remove");
                }}
              >
                Remover acesso
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

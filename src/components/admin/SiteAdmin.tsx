"use client";
import { Travel } from "@/components/Travel";
import { useEffect, useId, useRef, useState } from "react";
import { content as initial } from "@/content/site";
import { sitePath } from "@/lib/cms-path";
import { validateContent, type SiteContent } from "@/lib/cms-schema";
import {
  connectGithub,
  publishContent,
  prepareImage,
  publicationStatus,
  contentHistory,
  historicalContent,
  repository,
  publishedUrl,
  type Snapshot,
  type Upload,
} from "@/lib/cms-github";

const sections = [
  ["contacts", "Contatos"],
  ["home", "Página inicial"],
  ["services", "Serviços e dúvidas"],
  ["photos", "Fotos e logo"],
  ["pages", "Páginas"],
  ["privacy", "Privacidade"],
  ["history", "Histórico"],
] as const;
type Section = (typeof sections)[number][0];
const draftKey = "olimpus-site-editor-v1";
type Draft = { base: string; content: SiteContent; uploads: Upload[] };
function Field({
  label,
  value,
  onChange,
  hint,
  multiline = false,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  hint?: string;
  multiline?: boolean;
  type?: string;
}) {
  const id = useId();
  return (
    <div className="cms-field">
      <label htmlFor={id}>{label}</label>
      {multiline ? (
        <textarea
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          rows={4}
        />
      ) : (
        <input
          id={id}
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      )}{" "}
      {hint && <small>{hint}</small>}
    </div>
  );
}
function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="cms-check">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span>{label}</span>
    </label>
  );
}
function download(value: unknown, name: string) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(value, null, 2)], { type: "application/json" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function Icon({ kind }: { kind: "external" | "save" | "back" }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      aria-hidden="true"
    >
      {kind === "external" ? (
        <path d="M7 17 18 6M7 6h11v11" />
      ) : kind === "back" ? (
        <path d="m10 5-7 7 7 7M3 12h18" />
      ) : (
        <>
          <path d="M5 3h12l4 4v14H3V3h2Z" />
          <path d="M7 3v6h9V3M7 21v-8h10v8" />
        </>
      )}
    </svg>
  );
}

export function SiteAdmin() {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [draft, setDraft] = useState<SiteContent>(initial);
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [section, setSection] = useState<Section>("contacts");
  const [keyInput, setKeyInput] = useState("");
  const token = useRef("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const errorRegion = useRef<HTMLDivElement>(null);
  const [checkRound, setCheckRound] = useState(0);
  function reportError(message: string) {
    setError(message);
    requestAnimationFrame(() => {
      errorRegion.current?.focus({ preventScroll: true });
      errorRegion.current?.scrollIntoView({
        block: "center",
        behavior: "instant",
      });
    });
  }
  const [notice, setNotice] = useState("");
  const [preview, setPreview] = useState(false);
  const [pageIndex, setPageIndex] = useState(0);
  const [draftBase, setDraftBase] = useState("");
  const [hasSavedDraft, setHasSavedDraft] = useState(false);
  const [commitMessage, setCommitMessage] = useState("");
  const review = useRef<HTMLDialogElement>(null);
  const publishButton = useRef<HTMLButtonElement>(null);
  const [publication, setPublication] = useState<{
    sha: string;
    state: string;
    url: string;
  } | null>(null);
  const [history, setHistory] = useState<
    Awaited<ReturnType<typeof contentHistory>>
  >([]);
  const dirty =
    !!snapshot && JSON.stringify(draft) !== JSON.stringify(snapshot.content);
  const connected = !!snapshot;
  const changed = sections.filter(([id]) => {
    if (!snapshot) return false;
    const a = snapshot.content,
      b = draft;
    const fields: Record<Section, unknown[]> = {
      contacts: [
        a.site.name,
        a.site.city,
        a.site.phone,
        a.site.email,
        a.site.links,
        a.site.whatsappNumber,
      ],
      home: [
        a.site.hero,
        a.site.about,
        a.site.events,
        a.site.wedding,
        a.site.graduation,
        a.site.process,
        a.site.questions,
        a.site.footerLine1,
        a.site.footerLine2,
        a.site.seoTitle,
        a.site.seoDescription,
        a.navigation,
      ],
      services: [a.site.services, a.site.faq, a.site.steps],
      photos: [a.photos, a.site.logo, a.site.graduation.photo],
      pages: [a.pages],
      privacy: [a.privacy],
      history: [],
    };
    const next: Record<Section, unknown[]> = {
      contacts: [
        b.site.name,
        b.site.city,
        b.site.phone,
        b.site.email,
        b.site.links,
        b.site.whatsappNumber,
      ],
      home: [
        b.site.hero,
        b.site.about,
        b.site.events,
        b.site.wedding,
        b.site.graduation,
        b.site.process,
        b.site.questions,
        b.site.footerLine1,
        b.site.footerLine2,
        b.site.seoTitle,
        b.site.seoDescription,
        b.navigation,
      ],
      services: [b.site.services, b.site.faq, b.site.steps],
      photos: [b.photos, b.site.logo, b.site.graduation.photo],
      pages: [b.pages],
      privacy: [b.privacy],
      history: [],
    };
    return JSON.stringify(fields[id]) !== JSON.stringify(next[id]);
  });
  useEffect(() => {
    try {
      setHasSavedDraft(!!localStorage.getItem(draftKey));
    } catch {}
  }, []);
  useEffect(() => {
    if (!connected) return;
    const timer = setTimeout(() => {
      try {
        if (dirty) {
          localStorage.setItem(
            draftKey,
            JSON.stringify({ base: draftBase, content: draft, uploads }),
          );
          setHasSavedDraft(true);
        } else {
          localStorage.removeItem(draftKey);
          setHasSavedDraft(false);
        }
      } catch {
        setNotice(
          "O navegador não conseguiu guardar o rascunho. Use Baixar rascunho antes de fechar.",
        );
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [draft, uploads, dirty, connected, draftBase]);
  useEffect(() => {
    if (!dirty && !busy) return;
    const prevent = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", prevent);
    return () => window.removeEventListener("beforeunload", prevent);
  }, [dirty, busy]);
  useEffect(() => {
    if (!publication || ["published", "failed"].includes(publication.state))
      return;
    let active = true;
    let attempts = 0;
    let finished = false;
    const poll = async () => {
      if (finished || document.hidden) return;
      if (++attempts > 40) {
        finished = true;
        if (active)
          setPublication((p) => (p ? { ...p, state: "unconfirmed" } : p));
        return;
      }
      try {
        const result = await publicationStatus(publication.sha);
        finished = result.state === "published" || result.state === "failed";
        if (active) setPublication((p) => (p ? { ...p, ...result } : p));
      } catch {
        if (active)
          setNotice(
            "O conteúdo foi salvo. Não foi possível consultar a publicação agora; acompanhe pelo GitHub.",
          );
      }
    };
    void poll();
    const timer = setInterval(poll, 10000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [publication?.sha, checkRound]);
  function set(path: string, value: unknown) {
    setDraft((current) => {
      const next = structuredClone(current);
      let target = next as unknown as Record<string, unknown>;
      const keys = path.split(".");
      for (const key of keys.slice(0, -1))
        target = target[key] as Record<string, unknown>;
      target[keys.at(-1)!] = value;
      return next;
    });
    setError("");
    setNotice("");
  }
  function field(
    path: string,
    label: string,
    hint?: string,
    multiline = false,
    type = "text",
  ) {
    let value: unknown = draft;
    for (const key of path.split("."))
      value = (value as Record<string, unknown>)[key];
    return (
      <Field
        key={path}
        label={label}
        value={String(value ?? "")}
        onChange={(v) => set(path, v)}
        hint={hint}
        multiline={multiline}
        type={type}
      />
    );
  }
  async function connect(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy("Conectando ao GitHub…");
    try {
      const key = keyInput.trim();
      if (!key) throw new Error("Cole sua chave de acesso do GitHub.");
      const current = await connectGithub(key);
      token.current = key;
      setKeyInput("");
      setSnapshot(current);
      setDraft(current.content);
      setDraftBase(current.head);
      setNotice("Conexão confirmada. Escolha o que deseja editar.");
      try {
        const saved = localStorage.getItem(draftKey);
        if (saved) {
          const restored = JSON.parse(saved) as Draft;
          const validated = validateContent(restored.content);
          if (
            typeof restored.base === "string" &&
            Array.isArray(restored.uploads) &&
            restored.uploads.every(
              (u) =>
                /^public\/uploads\/[a-z0-9-]+\.webp$/.test(u.path) &&
                u.preview.startsWith("data:image/webp;base64,"),
            )
          ) {
            setDraft(validated);
            setUploads(restored.uploads);
            setDraftBase(restored.base);
            setNotice(
              restored.base === current.head
                ? "Seu rascunho foi recuperado. Revise antes de publicar."
                : "Seu rascunho foi recuperado, mas o GitHub mudou. Baixe uma cópia e recarregue antes de publicar.",
            );
          }
        }
      } catch {
        setNotice(
          "Não foi possível recuperar o rascunho antigo. O conteúdo atual foi carregado.",
        );
      }
    } catch (e) {
      reportError((e as Error).message);
    } finally {
      setBusy("");
    }
  }
  function disconnect() {
    if (busy) return;
    if (dirty) {
      try {
        localStorage.setItem(
          draftKey,
          JSON.stringify({ base: draftBase, content: draft, uploads }),
        );
      } catch {
        if (
          !window.confirm(
            "Não foi possível guardar o rascunho. Sair mesmo assim? Use Baixar rascunho para preservá-lo.",
          )
        )
          return;
      }
    }
    token.current = "";
    setKeyInput("");
    setSnapshot(null);
    setNotice("Você se desconectou. Sua chave foi removida da memória.");
    setPreview(false);
  }
  async function reload() {
    if (
      dirty &&
      !window.confirm(
        "Descartar o rascunho e carregar a versão atual do GitHub? Baixe uma cópia antes se quiser preservá-lo.",
      )
    )
      return;
    setBusy("Carregando conteúdo…");
    setError("");
    try {
      const current = await connectGithub(token.current);
      setSnapshot(current);
      setDraft(current.content);
      setDraftBase(current.head);
      setUploads([]);
      setNotice("Conteúdo atualizado a partir do GitHub.");
    } catch (e) {
      reportError((e as Error).message);
    } finally {
      setBusy("");
    }
  }
  async function upload(file: File | undefined, path: string) {
    if (!file) return;
    setBusy("Preparando imagem…");
    setError("");
    try {
      const image = await prepareImage(file);
      if (
        uploads.reduce((sum, u) => sum + u.base64.length, 0) +
          image.base64.length >
        3500000
      )
        throw new Error(
          "Publique as imagens já escolhidas antes de enviar outras.",
        );
      setUploads((items) => [...items, image]);
      set(path, image.path.replace(/^public/, ""));
      setNotice(
        "Imagem pronta no rascunho. Ela será enviada junto com a publicação.",
      );
    } catch (e) {
      reportError((e as Error).message);
    } finally {
      setBusy("");
    }
  }
  function imageField(path: string, label: string, fallback = "") {
    let value: unknown = draft;
    for (const key of path.split("."))
      value = (value as Record<string, unknown>)[key];
    const source = String(value || "");
    const queued = uploads.find((u) => u.path === "public" + source);
    const src =
      queued?.preview ||
      (source.startsWith("/") ? publishedUrl + source.slice(1) : source) ||
      sitePath(fallback);
    return (
      <div className="cms-image-editor" key={path}>
        {src && (
          <img
            src={src}
            alt={`Prévia: ${label}`}
            referrerPolicy="no-referrer"
          />
        )}
        <div>
          {field(
            path,
            `Endereço — ${label}`,
            "Envie uma imagem abaixo ou informe seu endereço HTTPS.",
          )}
          <label className="cms-upload">
            Enviar {label.toLowerCase()}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={!!busy}
              onChange={(e) => {
                void upload(e.target.files?.[0], path);
                e.target.value = "";
              }}
            />
          </label>
          <small>
            JPG, PNG ou WebP, até 8 MB. A imagem será otimizada para o site.
          </small>
        </div>
      </div>
    );
  }
  function openReview() {
    setError("");
    try {
      validateContent(draft);
      if (draftBase !== snapshot?.head)
        throw new Error(
          "O rascunho pertence a uma versão anterior. Baixe uma cópia e recarregue o conteúdo antes de publicar.",
        );
      review.current?.showModal();
    } catch (e) {
      reportError((e as Error).message);
    }
  }
  async function publish() {
    if (!snapshot) return;
    setBusy("Salvando alterações no GitHub…");
    setError("");
    setNotice("");
    try {
      const result = await publishContent(
        token.current,
        { ...snapshot, head: draftBase },
        draft,
        uploads,
        commitMessage,
      );
      setSnapshot(result);
      setDraft(result.content);
      setDraftBase(result.head);
      setUploads([]);
      setCommitMessage("");
      setPublication({
        sha: result.head,
        state: "waiting",
        url: `https://github.com/${repository}/actions`,
      });
      setNotice(
        "Alterações salvas no GitHub. A publicação do site será acompanhada abaixo.",
      );
      review.current?.close();
    } catch (e) {
      reportError((e as Error).message);
      review.current?.close();
    } finally {
      setBusy("");
      publishButton.current?.focus();
    }
  }
  async function loadHistory() {
    setBusy("Carregando histórico…");
    setError("");
    try {
      setHistory(await contentHistory(token.current));
    } catch (e) {
      reportError((e as Error).message);
    } finally {
      setBusy("");
    }
  }
  async function restore(sha: string) {
    if (
      !window.confirm(
        "Carregar esta versão como rascunho? O site só muda quando você publicar. Seu rascunho atual será substituído.",
      )
    )
      return;
    setBusy("Recuperando versão…");
    setError("");
    try {
      setDraft(await historicalContent(token.current, sha));
      setDraftBase(snapshot!.head);
      setUploads([]);
      setSection("contacts");
      setNotice(
        "Versão carregada como rascunho. Confira e publique para restaurar no site.",
      );
    } catch (e) {
      reportError((e as Error).message);
    } finally {
      setBusy("");
    }
  }
  async function importDraft(file: File | undefined) {
    if (!file) return;
    setError("");
    try {
      if (file.size > 6000000)
        throw new Error("O arquivo de rascunho é muito grande.");
      const value = JSON.parse(await file.text());
      const data = validateContent(value.content ?? value);
      if (
        !window.confirm(
          "Substituir o rascunho atual pelo conteúdo deste arquivo?",
        )
      )
        return;
      const images = (value.uploads || []) as Upload[];
      if (
        !Array.isArray(images) ||
        images.some(
          (u) =>
            !/^public\/uploads\/[a-z0-9-]+\.webp$/.test(u.path) ||
            !/^data:image\/webp;base64,[A-Za-z0-9+/=]+$/.test(u.preview) ||
            u.base64 !== u.preview.split(",")[1],
        )
      )
        throw new Error("Imagens do rascunho inválidas.");
      setDraft(data);
      setUploads(images);
      setDraftBase(snapshot!.head);
      setNotice("Rascunho importado. Revise os campos antes de publicar.");
    } catch (e) {
      reportError((e as Error).message);
    }
  }
  const activePage = draft.pages[pageIndex];
  return (
    <div className="cms-shell">
      <a className="cms-skip" href="#editor">
        Pular para o editor
      </a>
      <header className="cms-header">
        <a href={sitePath("/")} className="cms-brand">
          <img
            src={sitePath("/brand/olimpus-logo-transparent.webp")}
            alt="Olimpus"
            width="56"
            height="56"
          />
          <span>Administração do site</span>
        </a>
        <Travel
          busy={!!busy}
          view={
            snapshot ? JSON.stringify([section, preview, pageIndex]) : undefined
          }
          restore={(point) => {
            const [id, show, index] = JSON.parse(point);
            if (!sections.some(([key]) => key === id)) return;
            setSection(id);
            setPreview(show);
            setPageIndex(Math.min(index, Math.max(0, draft.pages.length - 1)));
            if (id === "history") void loadHistory();
          }}
        />
        <div>
          <a href={publishedUrl} target="_blank" rel="noopener noreferrer">
            Ver site publicado <Icon kind="external" />
          </a>
          <a
            href={sitePath(
              process.env.NEXT_PUBLIC_STATIC_EXPORT === "1"
                ? "/cursos-demonstracao/?admin=1"
                : "/area/cursos/",
            )}
          >
            {process.env.NEXT_PUBLIC_STATIC_EXPORT === "1"
              ? "Testar cursos"
              : "Gerenciar cursos"}
          </a>
          {connected && (
            <button onClick={disconnect} disabled={!!busy}>
              Sair
            </button>
          )}
        </div>
      </header>
      {!connected ? (
        <main id="editor" className="cms-connect">
          <div>
            <h1>Seu site, do seu jeito.</h1>
            <p>
              Atualize os contatos, apresente novos serviços e cuide das páginas
              da Olimpus. Publique quando estiver tudo pronto.
            </p>
            <ul>
              <li>Telefone e WhatsApp em um só lugar</li>
              <li>Textos, fotos e páginas sem editar código</li>
              <li>Rascunhos e histórico de alterações</li>
            </ul>
          </div>
          <section
            className="cms-connection-form"
            aria-labelledby="connect-title"
          >
            <h2 id="connect-title">Conectar ao GitHub</h2>
            <p>
              Use uma chave restrita ao projeto{" "}
              <strong>olimpus-cerimonial</strong>, da conta Fontenelee.
            </p>
            <details>
              <summary>Como criar minha chave de acesso</summary>
              <ol>
                <li>
                  Abra{" "}
                  <a
                    href="https://github.com/settings/personal-access-tokens/new?name=Painel%20Olimpus&target_name=Fontenelee&contents=write&expires_in=30"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Criar chave no GitHub <Icon kind="external" />
                  </a>{" "}
                  e entre na sua conta.
                </li>
                <li>
                  Em Repository access, escolha{" "}
                  <strong>Only select repositories</strong> e selecione{" "}
                  <strong>olimpus-cerimonial</strong>.
                </li>
                <li>
                  Em Repository permissions, configure{" "}
                  <strong>Contents: Read and write</strong>. Use um prazo de
                  validade curto.
                </li>
                <li>
                  Clique em Generate token e cole a chave abaixo. Guarde-a no
                  seu gerenciador de senhas; não a envie por mensagem.
                </li>
              </ol>
            </details>
            <form onSubmit={connect}>
              <label htmlFor="github-key">Chave de acesso do GitHub</label>
              <input
                id="github-key"
                type="password"
                autoComplete="off"
                spellCheck={false}
                value={keyInput}
                onChange={(e) => setKeyInput(e.target.value)}
                required
                disabled={!!busy}
              />
              <p className="cms-help">
                A chave é enviada somente à API do GitHub. Ela fica na memória
                desta aba e é apagada ao sair ou recarregar.
              </p>
              <button className="cms-primary" disabled={!!busy}>
                {busy || "Conectar e editar"}
              </button>
            </form>
            {hasSavedDraft && (
              <p className="cms-help">
                Há um rascunho neste navegador. Conecte para recuperá-lo.
              </p>
            )}
            {error && (
              <div
                ref={errorRegion}
                tabIndex={-1}
                role="alert"
                className="cms-error"
              >
                {error}
              </div>
            )}
            {notice && (
              <p role="status" className="cms-notice">
                {notice}
              </p>
            )}
          </section>
        </main>
      ) : (
        <div className="cms-workspace">
          <aside className="cms-sidebar">
            <p className="cms-account">
              Conectado como <strong>{snapshot.login}</strong>
            </p>
            <nav aria-label="Seções do painel">
              {sections.map(([id, label]) => (
                <button
                  key={id}
                  aria-current={section === id ? "page" : undefined}
                  onClick={() => {
                    setSection(id);
                    setPreview(false);
                    if (id === "history") void loadHistory();
                  }}
                  disabled={!!busy}
                >
                  {label}
                  {changed.some(([changedId]) => changedId === id) && (
                    <span
                      aria-label="Alterações não publicadas"
                      className="cms-dot"
                    />
                  )}
                </button>
              ))}
            </nav>
            <p>Somente quem tem permissão no GitHub consegue publicar.</p>
            <a
              href={`https://github.com/${repository}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Abrir repositório <Icon kind="external" />
            </a>
          </aside>
          <main id="editor" className="cms-editor" aria-busy={!!busy}>
            <div className="cms-title-row">
              <div>
                <h1>
                  {preview
                    ? "Conferir conteúdo"
                    : sections.find(([id]) => id === section)?.[1]}
                </h1>
                <p>
                  {preview
                    ? "Esta é uma revisão dos textos do rascunho. Confira as imagens nos respectivos editores."
                    : "Edite os campos. O site só muda depois de publicar."}
                </p>
              </div>
              <button onClick={() => setPreview(!preview)} disabled={!!busy}>
                {preview ? "Voltar à edição" : "Conferir conteúdo"}
              </button>
            </div>
            {error && (
              <div
                ref={errorRegion}
                tabIndex={-1}
                role="alert"
                className="cms-error"
              >
                {error}
              </div>
            )}
            {notice && (
              <p role="status" className="cms-notice">
                {notice}
              </p>
            )}
            {publication && (
              <div
                className={`cms-publication ${publication.state === "failed" ? "cms-error" : ""}`}
                role="status"
              >
                <strong>
                  {publication.state === "published"
                    ? dirty
                      ? "Versão anterior publicada. Há novas alterações no rascunho."
                      : "Site publicado com sucesso."
                    : publication.state === "failed"
                      ? "Conteúdo salvo, mas a publicação falhou."
                      : publication.state === "unconfirmed"
                        ? "Conteúdo salvo. Publicação ainda não confirmada."
                        : "Conteúdo salvo. Publicação em andamento…"}
                </strong>
                <p>
                  {publication.state === "published"
                    ? dirty
                      ? "As novas alterações ainda precisam ser publicadas."
                      : "As alterações já estão disponíveis no endereço público."
                    : publication.state === "failed"
                      ? "O site anterior continua no ar. Abra o resultado no GitHub para verificar o erro."
                      : publication.state === "unconfirmed"
                        ? "O acompanhamento automático terminou sem uma confirmação. Consulte o GitHub ou verifique novamente."
                        : "O GitHub está preparando o site. Isso pode levar alguns minutos."}
                </p>
                <a
                  href={
                    publication.state === "published"
                      ? publishedUrl
                      : publication.url
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {publication.state === "published"
                    ? "Abrir site atualizado"
                    : "Acompanhar no GitHub"}{" "}
                  <Icon kind="external" />
                </a>
                {publication.state === "unconfirmed" && (
                  <button
                    onClick={() => {
                      setPublication((p) =>
                        p ? { ...p, state: "waiting" } : p,
                      );
                      setCheckRound((r) => r + 1);
                    }}
                  >
                    Verificar publicação novamente
                  </button>
                )}
              </div>
            )}
            <fieldset className="cms-fields" disabled={!!busy}>
              {preview ? (
                <div className="cms-preview">
                  <h2>{draft.site.hero.title}</h2>
                  <p>{draft.site.hero.description}</p>
                  <h3>Contatos</h3>
                  <p>
                    {draft.site.name} · {draft.site.city}
                  </p>
                  <p>
                    {draft.site.phone || "Telefone não informado"}{" "}
                    {draft.site.email}
                  </p>
                  <p>
                    WhatsApp:{" "}
                    {draft.site.whatsappNumber
                      ? `https://wa.me/${draft.site.whatsappNumber}`
                      : draft.site.links.whatsapp}
                  </p>
                  <h3>Conteúdo da página inicial</h3>
                  {[
                    draft.site.about,
                    draft.site.events,
                    draft.site.wedding,
                    ...(draft.site.graduation.enabled
                      ? [draft.site.graduation]
                      : []),
                    draft.site.process,
                    draft.site.questions,
                  ].map((block, i) => (
                    <section key={i}>
                      <h4>{block.title}</h4>
                      <p>{block.description}</p>
                    </section>
                  ))}
                  <p>{draft.site.about.person}</p>
                  <h3>Serviços</h3>
                  {draft.site.services.map((s, i) => (
                    <section key={i}>
                      <h4>{s.title}</h4>
                      <p>{s.description}</p>
                      <p>{s.detail}</p>
                    </section>
                  ))}
                  <h3>Como funciona</h3>
                  {draft.site.steps.map((item, i) => (
                    <section key={i}>
                      <h4>{item.title}</h4>
                      <p>{item.description}</p>
                    </section>
                  ))}
                  <h3>Perguntas frequentes</h3>
                  {draft.site.faq.map((item, i) => (
                    <section key={i}>
                      <h4>{item.question}</h4>
                      <p>{item.answer}</p>
                    </section>
                  ))}
                  <h3>Privacidade</h3>
                  {draft.privacy.map((item, i) => (
                    <p key={i}>{item.text}</p>
                  ))}
                  <h3>Páginas adicionais</h3>
                  {draft.pages.length === 0 ? (
                    <p>Nenhuma página adicional criada.</p>
                  ) : (
                    draft.pages.map((p) => (
                      <section key={p.id}>
                        <h4>
                          {p.title} · {p.published ? "Publicar" : "Oculta"}
                        </h4>
                        <p className="cms-prewrap">{p.body}</p>
                      </section>
                    ))
                  )}
                </div>
              ) : (
                <>
                  {section === "contacts" && (
                    <>
                      <div className="cms-grid">
                        {field("site.name", "Nome da empresa")}
                        {field("site.city", "Cidade")}
                        {field(
                          "site.phone",
                          "Telefone",
                          "Número exibido no rodapé. Inclua DDD.",
                          false,
                          "tel",
                        )}
                        {field(
                          "site.email",
                          "E-mail de contato",
                          undefined,
                          false,
                          "email",
                        )}
                      </div>
                      <h2>WhatsApp e redes</h2>
                      {field(
                        "site.whatsappNumber",
                        "Número do WhatsApp",
                        "Somente números, com país e DDD. Exemplo: 5561999999999. Deixe vazio para usar o link abaixo.",
                      )}
                      {field(
                        "site.links.whatsapp",
                        "Link alternativo do WhatsApp",
                        "Usado quando o número acima estiver vazio.",
                      )}
                      {draft.site.whatsappNumber && (
                        <p className="cms-help">
                          Link que será publicado: https://wa.me/
                          {draft.site.whatsappNumber}
                        </p>
                      )}
                      {field("site.links.instagram", "Instagram")}
                      {field("site.links.proposal", "Formulário de proposta")}
                    </>
                  )}
                  {section === "home" && (
                    <>
                      {field("site.hero.label", "Identificação no início")}
                      {field("site.hero.title", "Título principal")}
                      {field(
                        "site.hero.description",
                        "Descrição principal",
                        undefined,
                        true,
                      )}
                      {(
                        [
                          ["about", "Quem somos"],
                          ["events", "Eventos"],
                          ["wedding", "Casamentos"],
                          ["graduation", "Formaturas"],
                          ["process", "Como funciona"],
                          ["questions", "Introdução das dúvidas"],
                        ] as const
                      ).map(([key, label]) => (
                        <details className="cms-group" key={key}>
                          <summary>{label}</summary>
                          {key === "graduation" && (
                            <Toggle
                              label="Mostrar seção de formaturas"
                              checked={draft.site.graduation.enabled}
                              onChange={(v) =>
                                set("site.graduation.enabled", v)
                              }
                            />
                          )}{" "}
                          {field(`site.${key}.title`, `${label} — título`)}
                          {field(
                            `site.${key}.description`,
                            `${label} — descrição`,
                            undefined,
                            true,
                          )}
                          {key === "about" &&
                            field(
                              "site.about.person",
                              "Apresentação da cerimonialista",
                              undefined,
                              true,
                            )}
                          {key === "graduation" &&
                            field(
                              "site.graduation.note",
                              "Condições do atendimento",
                              undefined,
                              true,
                            )}
                          {key === "events" && (
                            <>
                              {field("site.events.name", "Nome do evento")}
                              {field("site.events.credit", "Crédito das fotos")}
                              {field(
                                "site.events.creditUrl",
                                "Link do fotógrafo",
                              )}
                            </>
                          )}
                        </details>
                      ))}
                      <details className="cms-group">
                        <summary>
                          Rodapé, menu e apresentação nos buscadores
                        </summary>
                        {field("site.footerLine1", "Primeira frase do rodapé")}
                        {field("site.footerLine2", "Segunda frase do rodapé")}
                        {field("site.seoTitle", "Título do site")}
                        {field(
                          "site.seoDescription",
                          "Descrição do site",
                          undefined,
                          true,
                        )}
                        {draft.navigation.map((n, i) =>
                          field(
                            `navigation.${i}.label`,
                            `Nome no menu: ${n.id}`,
                          ),
                        )}
                        <p className="cms-help">
                          A indexação em buscadores continua conforme a
                          configuração técnica do projeto.
                        </p>
                      </details>
                    </>
                  )}
                  {section === "services" && (
                    <>
                      <p className="cms-help">
                        As três modalidades mantêm a recomendação conforme a
                        etapa do casamento.
                      </p>
                      {draft.site.services.map((s, i) => (
                        <details open={i === 0} className="cms-group" key={i}>
                          <summary>{s.title}</summary>
                          {field(
                            `site.services.${i}.title`,
                            `Serviço ${i + 1} — nome`,
                          )}
                          {field(
                            `site.services.${i}.description`,
                            `Serviço ${i + 1} — descrição`,
                            undefined,
                            true,
                          )}
                          {field(
                            `site.services.${i}.detail`,
                            `Serviço ${i + 1} — detalhe`,
                            undefined,
                            true,
                          )}
                        </details>
                      ))}
                      <h2>Como funciona</h2>
                      {draft.site.steps.map((s, i) => (
                        <details key={i} className="cms-group">
                          <summary>{s.title}</summary>
                          {field(
                            `site.steps.${i}.title`,
                            `Etapa ${i + 1} — título`,
                          )}
                          {field(
                            `site.steps.${i}.description`,
                            `Etapa ${i + 1} — descrição`,
                            undefined,
                            true,
                          )}
                        </details>
                      ))}
                      <h2>Perguntas frequentes</h2>
                      {draft.site.faq.map((f, i) => (
                        <details key={i} className="cms-group">
                          <summary>{f.question}</summary>
                          {field(`site.faq.${i}.question`, `Pergunta ${i + 1}`)}
                          {field(
                            `site.faq.${i}.answer`,
                            `Resposta ${i + 1}`,
                            undefined,
                            true,
                          )}
                          <button
                            disabled={draft.site.faq.length <= 1}
                            onClick={() => {
                              if (
                                window.confirm(
                                  "Remover esta pergunta do rascunho?",
                                )
                              )
                                set(
                                  "site.faq",
                                  draft.site.faq.filter((_, j) => j !== i),
                                );
                            }}
                          >
                            Remover pergunta
                          </button>
                        </details>
                      ))}
                      <button
                        disabled={draft.site.faq.length >= 30}
                        onClick={() =>
                          set("site.faq", [
                            ...draft.site.faq,
                            { question: "Nova pergunta", answer: "" },
                          ])
                        }
                      >
                        Adicionar pergunta
                      </button>
                    </>
                  )}
                  {section === "photos" && (
                    <>
                      {imageField(
                        "site.logo",
                        "Logo",
                        "/brand/olimpus-logo-transparent.webp",
                      )}
                      {(["ceremony", "car", "toast"] as const).map((key, i) => (
                        <section className="cms-photo-section" key={key}>
                          <h2>
                            {
                              [
                                "Foto da cerimônia",
                                "Foto do casal",
                                "Foto de detalhes",
                              ][i]
                            }
                          </h2>
                          {imageField(
                            `photos.${key}.src`,
                            [
                              "Foto da cerimônia",
                              "Foto do casal",
                              "Foto de detalhes",
                            ][i],
                            `/images/${draft.photos[key].name}-${key === "toast" ? 624 : 800}.webp`,
                          )}
                          {field(
                            `photos.${key}.alt`,
                            "Descrição da imagem — " + key,
                            "Descreva o que aparece na foto.",
                          )}
                          {field(
                            `photos.${key}.focal`,
                            "Enquadramento — " + key,
                            "Posição horizontal e vertical. Exemplo: 50% 50%.",
                          )}
                        </section>
                      ))}
                      <h2>Formaturas</h2>
                      {imageField("site.graduation.photo", "Foto de formatura")}
                      <p className="cms-help">
                        Deixe o endereço vazio para manter a composição
                        original. Preserve os créditos das fotos na seção Página
                        inicial.
                      </p>
                    </>
                  )}
                  {section === "pages" && (
                    <>
                      <div className="cms-page-list">
                        <label htmlFor="cms-page-select">Escolher página</label>
                        <select
                          id="cms-page-select"
                          value={pageIndex}
                          onChange={(e) => setPageIndex(Number(e.target.value))}
                        >
                          {draft.pages.length === 0 && (
                            <option value={0}>Nenhuma página adicional</option>
                          )}
                          {draft.pages.map((p, i) => (
                            <option key={p.id} value={i}>
                              {p.title}
                              {p.published ? "" : " (oculta)"}
                            </option>
                          ))}
                        </select>
                        <button
                          disabled={draft.pages.length >= 20}
                          onClick={() => {
                            const index = draft.pages.length;
                            set("pages", [
                              ...draft.pages,
                              {
                                id: crypto.randomUUID(),
                                slug: `nova-pagina-${Date.now().toString(36)}`,
                                title: "Nova página",
                                description: "",
                                body: "",
                                image: "",
                                imageAlt: "",
                                published: false,
                              },
                            ]);
                            setPageIndex(index);
                          }}
                        >
                          Criar página
                        </button>
                      </div>
                      {activePage ? (
                        <>
                          <Toggle
                            label="Publicar página e mostrar no rodapé"
                            checked={activePage.published}
                            onChange={(v) =>
                              set(`pages.${pageIndex}.published`, v)
                            }
                          />
                          {field(
                            `pages.${pageIndex}.title`,
                            "Título da página",
                          )}
                          {field(
                            `pages.${pageIndex}.slug`,
                            "Endereço da página",
                            "Letras minúsculas, números e hífens. Alterar o endereço muda o link compartilhado.",
                          )}
                          <p className="cms-help">
                            {publishedUrl}paginas/{activePage.slug}/
                          </p>
                          {field(
                            `pages.${pageIndex}.description`,
                            "Apresentação da página",
                            undefined,
                            true,
                          )}
                          {field(
                            `pages.${pageIndex}.body`,
                            "Texto da página",
                            "Separe os parágrafos com uma linha vazia. Não é necessário usar HTML.",
                            true,
                          )}
                          {imageField(
                            `pages.${pageIndex}.image`,
                            "Imagem da página",
                          )}
                          {field(
                            `pages.${pageIndex}.imageAlt`,
                            "Descrição da imagem da página",
                          )}
                          <button
                            className="cms-danger"
                            onClick={() => {
                              if (
                                window.confirm(
                                  `Remover “${activePage.title}” do rascunho? Depois de publicar, seu endereço deixará de existir.`,
                                )
                              ) {
                                set(
                                  "pages",
                                  draft.pages.filter((_, i) => i !== pageIndex),
                                );
                                setPageIndex(0);
                              }
                            }}
                          >
                            Remover página
                          </button>
                        </>
                      ) : (
                        <div className="cms-empty">
                          <h2>Uma nova página para sua próxima ideia.</h2>
                          <p>
                            Use Criar página para apresentar um serviço, um
                            evento ou informações da Olimpus. Ela começa oculta
                            e só entra no site quando você decidir.
                          </p>
                        </div>
                      )}
                    </>
                  )}
                  {section === "privacy" && (
                    <>
                      <p className="cms-help">
                        Revise os dados da empresa, da hospedagem e os
                        procedimentos de atendimento. O painel não cria uma
                        política jurídica automaticamente.
                      </p>
                      {draft.privacy.map((block, i) => (
                        <div key={i} className="cms-privacy-block">
                          <label htmlFor={`privacy-kind-${i}`}>
                            Tipo do bloco {i + 1}
                          </label>
                          <select
                            id={`privacy-kind-${i}`}
                            value={block.kind}
                            onChange={(e) =>
                              set(`privacy.${i}.kind`, e.target.value)
                            }
                          >
                            <option value="h1">Título principal</option>
                            <option value="h2">Subtítulo</option>
                            <option value="p">Parágrafo</option>
                          </select>
                          {field(
                            `privacy.${i}.text`,
                            `Texto do bloco ${i + 1}`,
                            undefined,
                            block.kind === "p",
                          )}
                          <button
                            onClick={() => {
                              if (
                                window.confirm(
                                  "Remover este bloco do rascunho?",
                                )
                              )
                                set(
                                  "privacy",
                                  draft.privacy.filter((_, j) => j !== i),
                                );
                            }}
                          >
                            Remover bloco
                          </button>
                        </div>
                      ))}
                      <button
                        onClick={() =>
                          set("privacy", [
                            ...draft.privacy,
                            { kind: "p", text: "" },
                          ])
                        }
                      >
                        Adicionar parágrafo
                      </button>
                    </>
                  )}
                  {section === "history" && (
                    <>
                      <p>
                        Recupere uma versão como rascunho e publique para
                        restaurar o conteúdo. As versões já publicadas
                        permanecem no GitHub.
                      </p>
                      <button onClick={() => void loadHistory()}>
                        Atualizar histórico
                      </button>
                      <ul className="cms-history">
                        {history.map((item) => (
                          <li key={item.sha}>
                            <div>
                              <strong>
                                {item.commit.message.split("\n")[0]}
                              </strong>
                              <p>
                                {new Date(
                                  item.commit.author.date,
                                ).toLocaleString("pt-BR")}{" "}
                                · {item.commit.author.name}
                              </p>
                              <a
                                href={item.html_url}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                Ver alteração
                              </a>
                            </div>
                            <button onClick={() => void restore(item.sha)}>
                              Recuperar versão
                            </button>
                          </li>
                        ))}
                      </ul>
                      {history.length === 0 && !busy && (
                        <p>
                          O histórico aparecerá aqui depois de carregar as
                          versões do conteúdo.
                        </p>
                      )}
                    </>
                  )}
                </>
              )}
            </fieldset>
            <div className="cms-draft-tools">
              <button
                disabled={!!busy}
                onClick={() =>
                  download(
                    { base: draftBase, content: draft, uploads },
                    "olimpus-rascunho.json",
                  )
                }
              >
                Baixar rascunho
              </button>
              <label className="cms-import">
                Importar rascunho
                <input
                  type="file"
                  accept="application/json,.json"
                  disabled={!!busy}
                  onChange={(e) => {
                    void importDraft(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </label>
              <button onClick={() => void reload()} disabled={!!busy}>
                Recarregar do GitHub
              </button>
            </div>
          </main>
          <footer className="cms-savebar">
            <div>
              <strong>
                {busy ||
                  (dirty
                    ? "Alterações ainda não publicadas"
                    : "Conteúdo salvo no GitHub")}
              </strong>
              <span>
                {dirty
                  ? "Rascunho guardado neste navegador, quando há espaço disponível."
                  : "Edite uma seção para preparar uma nova publicação."}
              </span>
            </div>
            <button
              ref={publishButton}
              className="cms-primary"
              onClick={openReview}
              disabled={!dirty || !!busy}
            >
              <Icon kind="save" />
              Revisar e publicar
            </button>
          </footer>
        </div>
      )}
      <dialog
        className="cms-review"
        ref={review}
        aria-labelledby="review-title"
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
        onClose={() => publishButton.current?.focus()}
      >
        <h2 id="review-title">Publicar alterações?</h2>
        <p>Estas seções serão atualizadas no site público:</p>
        <ul>
          {changed.map(([id, label]) => (
            <li key={id}>{label}</li>
          ))}
        </ul>
        <Field
          label="Descrição da alteração (opcional)"
          value={commitMessage}
          onChange={setCommitMessage}
          hint="Exemplo: Atualizar telefone de atendimento"
        />
        <p className="cms-help">
          O GitHub salvará uma versão no histórico e preparará a publicação.
          Aguarde a confirmação de que o site está no ar.
        </p>
        <div className="cms-review-actions">
          <button disabled={!!busy} onClick={() => review.current?.close()}>
            Continuar editando
          </button>
          <button
            className="cms-primary"
            disabled={!!busy}
            onClick={() => void publish()}
          >
            {busy || "Publicar agora"}
          </button>
        </div>
      </dialog>
    </div>
  );
}

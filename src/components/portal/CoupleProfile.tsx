"use client";
import { useEffect, useState, useRef } from "react";
import { Photo } from "@/components/Photo";
import { site } from "@/content/site";
import { Travel } from "@/components/Travel";
import { PortalIcon } from "./PortalIcons";
import { portalFetch, authRequest } from "@/lib/portal-client";
import "./couple.css";

type Portrait = "portrait" | "partnerPortrait";
type Profile = {
  accountId: string;
  displayName: string;
  partnerName: string;
  about: string;
  version: number;
  portrait: string | null;
  partnerPortrait: string | null;
  event: { eventType: string; eventDate: string; city: string; guests: string };
};
const sample: Profile = {
  accountId: "demo",
  displayName: "Marina",
  partnerName: "Rafael",
  about:
    "Nos conhecemos em uma festa de amigos. Queremos uma cerimônia ao ar livre, com a nossa família por perto.",
  version: 0,
  portrait: null,
  partnerPortrait: null,
  event: {
    eventType: "Casamento",
    eventDate: "",
    city: "Brasília, DF",
    guests: "120",
  },
};
const endpoint = "/api/portal/couple";

async function prepare(file: File) {
  if (
    !["image/jpeg", "image/webp", "image/png"].includes(file.type) ||
    file.size > 10 * 1024 * 1024
  )
    throw new Error("Escolha uma foto JPG, PNG ou WebP de até 10 MB.");
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error("Não foi possível abrir esta imagem. Escolha outra foto.");
  });
  try {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 512;
    const side = Math.min(bitmap.width, bitmap.height);
    canvas
      .getContext("2d")!
      .drawImage(
        bitmap,
        (bitmap.width - side) / 2,
        (bitmap.height - side) / 2,
        side,
        side,
        0,
        0,
        512,
        512,
      );
    const url = canvas.toDataURL("image/webp", 0.86);
    if (!url.startsWith("data:image/webp;") || url.length > 360000)
      throw new Error("Tente uma foto menor ou use um navegador atualizado.");
    return url;
  } finally {
    bitmap.close();
  }
}

export function CoupleProfile({ demo = false }: { demo?: boolean }) {
  const [saved, setSaved] = useState<Profile | null>(demo ? sample : null);
  const [profile, setProfile] = useState(saved);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [retry, setRetry] = useState(0);
  const notice = useRef<HTMLParagraphElement>(null);
  const dirty = JSON.stringify(profile) !== JSON.stringify(saved);
  useEffect(() => {
    if (demo) return;
    let stopped = false;
    portalFetch<Profile>(endpoint)
      .then((data) => {
        if (!stopped) {
          setSaved(data);
          setProfile(data);
        }
      })
      .catch((e) => {
        if (!stopped) setError(e.message);
      });
    return () => {
      stopped = true;
    };
  }, [demo, retry]);
  useEffect(() => {
    if (!dirty || demo) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = true;
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, demo]);
  function change(update: Partial<Profile>) {
    setProfile((old) => old && { ...old, ...update });
    setStatus("");
    setError("");
  }
  function event(key: keyof Profile["event"], value: string) {
    if (profile) change({ event: { ...profile.event, [key]: value } });
  }
  async function upload(key: Portrait, file: File) {
    setBusy(true);
    setError("");
    setStatus("");
    try {
      change({ [key]: await prepare(file) });
    } catch (err) {
      setError((err as Error).message);
      requestAnimationFrame(() => notice.current?.focus());
    } finally {
      setBusy(false);
    }
  }
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!saved || !profile || busy) return;
    setError("");
    setStatus("");
    const next = {
      ...profile,
      displayName: profile.displayName.trim(),
      partnerName: profile.partnerName.trim(),
      about: profile.about.trim(),
    };
    if (!next.displayName) {
      setError("Informe seu nome.");
      return;
    }
    setBusy(true);
    try {
      const result = demo
        ? next
        : await portalFetch<Profile>(endpoint, {
            method: "PUT",
            body: JSON.stringify({
              ...next,
              originalEvent: saved.event,
              portrait:
                next.portrait === saved.portrait ? undefined : next.portrait,
              partnerPortrait:
                next.partnerPortrait === saved.partnerPortrait
                  ? undefined
                  : next.partnerPortrait,
            }),
          });
      setSaved(result);
      setProfile(result);
      setStatus(
        demo
          ? "Prévia atualizada. Recarregar a página restaura o exemplo."
          : "Perfil salvo.",
      );
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function person(key: Portrait) {
    if (!profile) return null;
    const self = key === "portrait",
      name = self ? "displayName" : "partnerName",
      picture = profile[key],
      label = self ? "Sua foto" : "Foto do cônjuge";
    return (
      <div className="cp-person">
        <input
          hidden
          type="file"
          aria-label={label}
          id={key}
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void upload(key, file);
          }}
        />
        <button
          type="button"
          className="cp-photo"
          aria-label={
            label + " · " + (picture ? "Trocar foto" : "Adicionar foto")
          }
          onClick={() => document.getElementById(key)?.click()}
        >
          {picture ? (
            <img src={picture} alt={label} />
          ) : (
            profile[name].trim().slice(0, 1).toLocaleUpperCase("pt-BR") || (
              <PortalIcon name="profile" size={31} />
            )
          )}
          <span aria-hidden="true">
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
            >
              <path d="M2 8h5l2-3h6l2 3h5v12H2Z" />
              <circle cx="12" cy="14" r="3.5" />
            </svg>
          </span>
        </button>
        <button
          type="button"
          className="cp-text"
          aria-label={
            (picture ? "Remover foto" : "Adicionar foto") +
            (self ? " do titular" : " do cônjuge")
          }
          onClick={() =>
            picture
              ? change({ [key]: null })
              : document.getElementById(key)?.click()
          }
        >
          {picture ? "Remover foto" : "Adicionar foto"}
        </button>
        <label className="cp-field">
          {self ? "Seu nome" : "Nome do cônjuge"}
          <input
            autoComplete="off"
            maxLength={100}
            placeholder={self ? "Como prefere ser chamado?" : "Opcional"}
            required={self}
            value={profile[name]}
            onChange={(e) => change({ [name]: e.target.value })}
          />
        </label>
      </div>
    );
  }
  return (
    <div className="cp-shell">
      <header className="cp-head">
        <div>
          <a href="/">
            <img
              width="78"
              height="60"
              src={site.logo}
              alt="Olimpus Cerimonial — início"
            />
          </a>
          <Travel fallback="/" />
          <nav aria-label="Minha conta">
            {!demo && (
              <a href="/area/">
                <PortalIcon name="chat" size={17} />
                Conversas
              </a>
            )}
            <a href={demo ? "/cursos-demonstracao/" : "/area/cursos/"}>
              Meus cursos
            </a>
            {demo ? (
              <a href="/">Voltar ao site</a>
            ) : (
              <button
                type="button"
                aria-label="Sair da conta"
                onClick={async () => {
                  if (dirty && !confirm("Sair sem salvar as alterações?"))
                    return;
                  try {
                    await authRequest("sign-out", {});
                    setProfile(saved);
                    setTimeout(() => location.replace("/entrar/"), 50);
                  } catch (e) {
                    setError((e as Error).message);
                  }
                }}
              >
                <PortalIcon name="logout" size={17} />
                <span>Sair</span>
              </button>
            )}
          </nav>
        </div>
      </header>
      <main>
        <div className="cp-title">
          <h1>Meu perfil</h1>
          {demo && (
            <p>
              Demonstração · Use dados fictícios. As alterações duram até sair
              da página.
            </p>
          )}
        </div>
        {!profile ? (
          <div role="status">
            {error || "Carregando seu perfil…"}
            {error && (
              <button
                onClick={() => {
                  setError("");
                  setRetry((n) => n + 1);
                }}
              >
                Tentar novamente
              </button>
            )}
          </div>
        ) : (
          <form onSubmit={save}>
            <fieldset disabled={busy} className="cp-grid">
              <section className="cp-card cp-couple">
                <h2>Sobre nós</h2>
                <div className="cp-people">
                  {person("portrait")}
                  <span className="cp-amp" aria-hidden="true">
                    &amp;
                  </span>
                  {person("partnerPortrait")}
                </div>
                <p className="cp-hint">
                  Fotos em JPG, PNG ou WebP de até 10 MB. Os dados do cônjuge
                  são opcionais.
                </p>
                <label className="cp-field">
                  Nossa história
                  <textarea
                    rows={3}
                    maxLength={800}
                    value={profile.about}
                    onChange={(e) => change({ about: e.target.value })}
                    placeholder="Como vocês se conheceram? O que torna esse momento especial?"
                  />
                </label>
                <p className="cp-private">
                  <PortalIcon name="lock" size={15} />
                  {demo
                    ? "Nesta prévia, as fotos ficam apenas nesta página."
                    : "Só você vê estas fotos, nomes de exibição e história."}
                </p>
              </section>
              <section className="cp-card cp-event">
                <div className="cp-cover">
                  <Photo photo="toast" priority />
                  <h2>Nosso evento</h2>
                </div>
                <div className="cp-fields">
                  <label className="cp-field">
                    Tipo de evento
                    <select
                      value={profile.event.eventType}
                      onChange={(e) => event("eventType", e.target.value)}
                    >
                      <option value="">A definir</option>
                      <option>Casamento</option>
                      <option>Formatura</option>
                      <option>Outro evento</option>
                    </select>
                  </label>
                  <label className="cp-field">
                    Data prevista
                    <input
                      type="date"
                      value={profile.event.eventDate}
                      onChange={(e) => event("eventDate", e.target.value)}
                    />
                  </label>
                  <label className="cp-field">
                    Cidade e estado
                    <input
                      maxLength={120}
                      placeholder="Brasília, DF"
                      value={profile.event.city}
                      onChange={(e) => event("city", e.target.value)}
                    />
                  </label>
                  <label className="cp-field">
                    Previsão de convidados
                    <input
                      maxLength={60}
                      placeholder="A definir"
                      value={profile.event.guests}
                      onChange={(e) => event("guests", e.target.value)}
                    />
                  </label>
                  <p className="cp-hint">
                    {demo
                      ? "Na sua conta, os dados do evento aparecem na conversa com a equipe."
                      : "A equipe Olimpus também vê estes dados na conversa sobre o evento."}
                  </p>
                </div>
              </section>
            </fieldset>
            <footer className="cp-actions">
              <p tabIndex={-1} ref={notice} role={error ? "alert" : "status"}>
                {error ||
                  status ||
                  (busy
                    ? "Aguarde…"
                    : dirty
                      ? "Alterações ainda não salvas."
                      : "")}
              </p>
              {dirty && (
                <button
                  className="cp-text"
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setProfile(saved);
                    setError("");
                    setStatus("");
                  }}
                >
                  Desfazer
                </button>
              )}
              <button
                className="cp-save"
                disabled={busy || !dirty}
                type="submit"
              >
                <PortalIcon name="check" size={18} />
                {demo ? "Atualizar prévia" : "Salvar perfil"}
              </button>
            </footer>
          </form>
        )}
      </main>
    </div>
  );
}

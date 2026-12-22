"use client";
import { Travel } from "@/components/Travel";
import { useEffect, useState, useRef } from "react";
import { site, photos } from "@/content/site";
import { sitePath } from "@/lib/cms-path";
import { portalFetch } from "@/lib/portal-client";
import {
  money,
  type AcademyData,
  type Lesson,
  type Course,
  type Asset,
  type Offer,
} from "@/lib/academy";
import { Payments, PaymentChoice, type Method } from "./Payments";
import { CourseFiles, FileIcon } from "./CourseFiles";
import { Book } from "./Book";
import { sample, simulate } from "./demo";

const url = "/api/portal/academy";
const newLesson = (): Lesson => ({
  id: crypto.randomUUID(),
  title: "",
  text: "",
  caption: "",
  media: [],
  links: [],
});
const emptyCourse = (): Course => ({
  id: crypto.randomUUID(),
  version: 0,
  title: "",
  intro: "",
  published: false,
  lessons: [newLesson()],
  done: [],
  access: false,
  count: 0,
});
const emptyOffer = (): Offer => ({
  id: crypto.randomUUID(),
  version: 0,
  title: "",
  price: 0,
  courses: [],
  active: true,
});
function cents(value: string) {
  if (!/^\d{1,6}([,.]\d{1,2})?$/.test(value.trim()))
    throw new Error("Informe um valor em reais, por exemplo 120,00.");
  return Math.round(Number(value.replace(",", ".")) * 100);
}
function Field({
  label,
  value,
  on,
  long = false,
  required = false,
  max = 140,
}: {
  label: string;
  value: string;
  on: (s: string) => void;
  long?: boolean;
  required?: boolean;
  max?: number;
}) {
  return (
    <label>
      {label}
      {long ? (
        <textarea
          rows={5}
          maxLength={max}
          required={required}
          value={value}
          onChange={(e) => on(e.target.value)}
        />
      ) : (
        <input
          required={required}
          maxLength={max}
          value={value}
          onChange={(e) => on(e.target.value)}
        />
      )}
    </label>
  );
}
function Materials({ lesson, course }: { lesson: Lesson; course: string }) {
  const source = (a: Asset) =>
    a.id === "example-video"
      ? sitePath("/aulas/cortejo.mp4")
      : a.id.startsWith("blob:")
        ? a.id
        : url + "/media?course=" + course + "&id=" + a.id;
  const subtitles = lesson.media.filter((a) => a.type === "text/vtt");
  return (
    <>
      {lesson.media
        .filter((a) => a.type !== "text/vtt")
        .map((a) =>
          a.type.startsWith("video/") ? (
            <video
              key={a.id}
              controls
              preload="metadata"
              playsInline
              aria-label={a.name}
              src={source(a)}
            >
              {subtitles.map((s, i) => (
                <track
                  key={s.id}
                  kind="captions"
                  srcLang="pt-BR"
                  label={s.name}
                  src={source(s)}
                  default={!i}
                />
              ))}
            </video>
          ) : (
            <img key={a.id} src={source(a)} alt={lesson.caption || a.name} />
          ),
        )}
      {lesson.caption && <p className="ac-caption">{lesson.caption}</p>}
    </>
  );
}
function Mark({ kind = "next" }: { kind?: "next" | "link" | "done" }) {
  return (
    <svg
      aria-hidden="true"
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
    >
      <path
        d={
          kind === "done"
            ? "M4 12l5 5 11-11"
            : kind === "link"
              ? "M5 19 19 5M6 5h13v13"
              : "M2 12h19m-8-8 8 8-8 8"
        }
      />
    </svg>
  );
}
const adminTabs = ["Cursos", "Ofertas", "Liberar acesso", "Pagamentos"];
const studentTabs = ["Meus cursos", "Catálogo", "Pagamentos"];
export function Academy({
  demo = false,
  previewAdmin = false,
}: {
  demo?: boolean;
  previewAdmin?: boolean;
}) {
  const [data, setData] = useState<AcademyData | null>(null),
    [tab, setTab] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [note, setNote] = useState("");
  const [edit, setEdit] = useState<Course | null>(null),
    [active, setActive] = useState(""),
    [index, setIndex] = useState(0),
    [offer, setOffer] = useState<Offer | null>(null),
    [price, setPrice] = useState("");
  const [student, setStudent] = useState(""),
    [query, setQuery] = useState(""),
    [ids, setIds] = useState<string[]>([]),
    [paid, setPaid] = useState(false),
    [receipt, setReceipt] = useState(""),
    [grantTitle, setGrantTitle] = useState(""),
    [amount, setAmount] = useState("");
  const [asking, setAsking] = useState(""),
    [message, setMessage] = useState(""),
    [buy, setBuy] = useState<Offer | null>(null);
  const requestId = useRef(""),
    questionId = useRef(""),
    alert = useRef<HTMLDivElement>(null),
    blobs = useRef<string[]>([]);
  const admin = data?.admin || false;
  const [method, setMethod] = useState<Method>("PIX");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [removing, setRemoving] = useState<Course | null>(null);
  const confirmDelete = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (removing) confirmDelete.current?.showModal();
  }, [removing]);
  const [expanded, setExpanded] = useState("");
  const [reading, setReading] = useState(false);
  useEffect(() => {
    requestId.current = "";
  }, [student, ids, grantTitle, paid, amount, receipt]);
  const dirty = !!(edit || offer || message || ids.length);
  const load = async () => {
    const d = await portalFetch<AcademyData>(url);
    setData(d);
    return d;
  };
  useEffect(() => {
    let stopped = false;
    const params = new URLSearchParams(location.search);
    async function start() {
      try {
        const d = demo
          ? { ...sample(), admin: previewAdmin && params.get("admin") === "1" }
          : await portalFetch<AcademyData>(url);
        if (stopped) return;
        setData(d);
        const user = params.get("cliente");
        if (d.admin && user && d.clients.some((c) => c.id === user)) {
          setStudent(user);
          setTab("Liberar acesso");
        } else
          setTab(
            params.has("pagamentos")
              ? "Pagamentos"
              : d.admin
                ? "Cursos"
                : "Meus cursos",
          );
        const direct = d.courses.find(
          (c) =>
            c.id === params.get("curso") &&
            c.lessons.length &&
            (d.admin || c.access),
        );
        if (direct && !user && !params.has("pagamentos")) setActive(direct.id);
        if (params.has("pagamentos"))
          setNote(
            "Consulte o status do pedido abaixo. O acesso é liberado após a confirmação do Asaas.",
          );
      } catch (e) {
        if (!stopped) setError((e as Error).message);
      }
    }
    void start();
    return () => {
      stopped = true;
      blobs.current.forEach((b) => URL.revokeObjectURL(b));
    };
  }, [demo, previewAdmin]);
  useEffect(() => {
    if (!dirty || demo) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, demo]);
  useEffect(() => {
    if (
      !demo &&
      tab === "Pagamentos" &&
      data?.orders.some((o) => o.status === "pending")
    ) {
      const t = setInterval(() => {
        if (!document.hidden)
          void load().catch(() =>
            setError("Falha ao atualizar. Tente novamente."),
          );
      }, 12000);
      return () => clearInterval(t);
    }
  }, [tab, demo, data]);
  function tell(msg: string, failed = false) {
    setNote(failed ? "" : msg);
    setError(failed ? msg : "");
    requestAnimationFrame(() => {
      alert.current?.focus({ preventScroll: true });
      alert.current?.scrollIntoView({ block: "center" });
    });
  }
  function navigate(next: string, force = false) {
    if (
      !force &&
      dirty &&
      !confirm("Descartar as alterações ainda não salvas?")
    )
      return false;
    setTab(next);
    if (force) {
      setFilter("all");
    }
    setReading(false);
    setEdit(null);
    setActive("");
    setIndex(0);
    setOffer(null);
    setError("");
    setNote("");
    setBuy(null);
    setAsking("");
    setMessage("");
    setIds([]);
    setReceipt("");
    setGrantTitle("");
    setAmount("");
    setPaid(false);
    setQuery("");
    setStudent("");
    requestId.current = "";
    window.scrollTo({ top: 0, behavior: "instant" });
    return true;
  }
  async function run(fn: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError("");
    setNote("");
    try {
      await fn();
    } catch (e) {
      tell((e as Error).message, true);
    } finally {
      setBusy(false);
    }
  }
  async function save(
    action: string,
    value: Record<string, unknown>,
    success: string,
    next?: string,
  ) {
    await run(async () => {
      if (demo) setData(simulate(data!, action, value));
      else {
        await portalFetch(url, {
          method: "POST",
          body: JSON.stringify({ action, ...value }),
        });
        if (next) navigate(next, true);
        try {
          await load();
        } catch {
          tell(
            "Alteração salva. Recarregue a página para ver a versão atual.",
            true,
          );
          return;
        }
      }
      if (demo && next) navigate(next, true);
      if (next === "Cursos") {
        setSearch("");
        setExpanded("");
      }
      tell((demo ? "Demonstração · " : "") + success);
    });
  }
  if (!data)
    return (
      <main className="ac-shell ac-wait">
        <p role="status">{error || "Abrindo a biblioteca…"}</p>
        <a href={demo ? sitePath("/") : "/area/"}>
          {demo ? "Voltar ao site" : "Voltar ao atendimento"}
        </a>
      </main>
    );
  const list = data.courses.filter((c) => admin || c.published);
  const bin = data.trash || [];
  const library = list.filter((c) => admin || c.access);
  const matches = library
    .filter(
      (c) =>
        !admin ||
        filter === "all" ||
        (filter === "published" && c.published) ||
        (filter === "draft" && !c.published),
    )
    .filter((c) =>
      [c.title, c.intro, ...c.lessons.map((l) => l.title)]
        .join(" ")
        .toLocaleLowerCase("pt-BR")
        .includes(search.toLocaleLowerCase("pt-BR").trim()),
    );
  const cover =
    tab === "Catálogo"
      ? photos.car
      : tab === "Pagamentos"
        ? photos.toast
        : photos.ceremony;
  const current = list.find((c) => c.id === active);
  const lesson = current?.lessons[index];
  const topics = edit?.lessons || [];
  const title = buy
    ? "Finalizar pedido"
    : edit
      ? edit.version
        ? "Editar curso"
        : "Criar curso"
      : current?.title || offer
        ? current?.title || (offer?.version ? "Editar oferta" : "Nova oferta")
        : tab;
  const selection = (keys: string[], setKeys: (a: string[]) => void) => (
    <fieldset className="ac-select">
      <legend>Cursos incluídos</legend>
      {list
        .filter((c) => c.published || keys.includes(c.id))
        .map((c) => (
          <label key={c.id}>
            <input
              type="checkbox"
              checked={keys.includes(c.id)}
              onChange={(e) =>
                setKeys(
                  e.target.checked
                    ? [...keys, c.id]
                    : keys.filter((id) => id !== c.id),
                )
              }
            />
            {c.title}
            {!c.published && " · despublicado"}
          </label>
        ))}
      {!list.some((c) => c.published) && (
        <p>Publique um curso para poder incluí-lo aqui.</p>
      )}
    </fieldset>
  );
  function changeTopic(i: number, patch: Partial<Lesson>) {
    setEdit(
      (c) =>
        c && {
          ...c,
          lessons: c.lessons.map((l, j) => (i === j ? { ...l, ...patch } : l)),
        },
    );
  }
  function move(i: number, target: number) {
    const lessons = [...topics];
    lessons.splice(target, 0, ...lessons.splice(i, 1));
    setEdit({ ...edit!, lessons });
  }
  function upload(i: number, file: File) {
    void run(async () => {
      const type = file.name.toLowerCase().endsWith(".vtt")
        ? "text/vtt"
        : file.type;
      if (
        ![
          "image/jpeg",
          "image/webp",
          "image/png",
          "video/mp4",
          "video/webm",
          "text/vtt",
        ].includes(type) ||
        file.size >
          (type.startsWith("video/") ? 300 : type === "text/vtt" ? 1 : 12) *
            1048576
      )
        throw Error("Confira o formato e o tamanho do arquivo.");
      let asset: Asset;
      if (demo) {
        const id = URL.createObjectURL(file);
        blobs.current.push(id);
        asset = { id, type, name: file.name };
      } else
        asset = await portalFetch<Asset>(
          url + "/media?name=" + encodeURIComponent(file.name),
          { method: "POST", headers: { "Content-Type": type }, body: file },
        );
      changeTopic(i, { media: [...topics[i].media, asset] });
    });
  }
  function focusFiles() {
    requestAnimationFrame(() => {
      const section = document.getElementById("course-files");
      section?.focus({ preventScroll: true });
      section?.scrollIntoView({ block: "start", behavior: "instant" });
    });
  }
  function focusTopic() {
    requestAnimationFrame(() => {
      const h = document.getElementById("ac-lesson");
      h?.focus({ preventScroll: true });
      h?.scrollIntoView({ block: "start", behavior: "instant" });
    });
  }
  function showCourse(c: Course, at?: number) {
    setActive(c.id);
    setIndex(
      at ??
        Math.max(
          0,
          c.lessons.findIndex((l) => !c.done.includes(l.id)),
        ),
    );
    setNote("");
    window.scrollTo(0, 0);
  }
  function question(subject: string) {
    setAsking(subject);
    setMessage("");
    questionId.current = crypto.randomUUID();
    requestAnimationFrame(() =>
      document.getElementById("ac-question")?.focus(),
    );
  }
  const ask = asking && (
    <form
      className="ac-question"
      onSubmit={(e) => {
        e.preventDefault();
        void run(async () => {
          if (!message.trim()) throw Error("Escreva sua dúvida.");
          if (!demo)
            await portalFetch(
              "/api/portal/conversations/" + data.conversation + "/messages",
              {
                method: "POST",
                body: JSON.stringify({
                  body: asking + "\n" + message.trim(),
                  clientId: questionId.current,
                }),
              },
            );
          setAsking("");
          setMessage("");
          tell(
            demo
              ? "Demonstração concluída. Nenhuma mensagem foi enviada."
              : "Pergunta enviada. Acompanhe a resposta em Conversas.",
          );
        });
      }}
    >
      <h3>{asking}</h3>
      <label>
        Mensagem para a equipe Olimpus
        <textarea
          id="ac-question"
          required
          rows={3}
          maxLength={3400}
          value={message}
          onChange={(e) => {
            setMessage(e.target.value);
            questionId.current = crypto.randomUUID();
          }}
        />
      </label>
      <div className="ac-flex">
        <button className="ink">
          {demo ? "Simular envio" : "Enviar na conversa privada"}
        </button>
        <button
          type="button"
          onClick={() => {
            setAsking("");
            setMessage("");
          }}
        >
          Cancelar
        </button>
      </div>
    </form>
  );
  function removeButton(c: Course) {
    return (
      <button
        type="button"
        className="ac-remove"
        onClick={() => setRemoving(c)}
      >
        <svg
          width="17"
          height="17"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          aria-hidden="true"
        >
          <path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7" />
        </svg>
        Excluir curso
      </button>
    );
  }
  const blocked =
    removing &&
    data.orders.some(
      (o) =>
        o.courseIds.includes(removing.id) &&
        !o.revoked &&
        ["pending", "approved", "in_mediation"].includes(o.status),
    );
  const affected = removing
    ? data.offers.filter((o) => o.courses.includes(removing.id))
    : [];
  const screen = JSON.stringify([
    admin,
    tab,
    active,
    index,
    edit?.version === 0 ? "new" : edit?.id,
    offer?.version === 0 ? "new" : offer?.id,
    buy?.id,
    filter,
    reading,
  ]);
  function restore(point: string) {
    const [wasAdmin, section, id, at, edited, offered, purchase, status, read] =
      JSON.parse(point);
    if (wasAdmin !== admin) return;
    if (!(wasAdmin ? adminTabs : studentTabs).includes(section)) return;
    navigate(section, true);
    setFilter(status);
    const c = data!.courses.find((item) => item.id === id);
    if (c && c.lessons.length && (wasAdmin || c.access)) {
      setActive(c.id);
      setIndex(Math.min(at, c.lessons.length - 1));
      setReading(read);
    }
    if (edited && wasAdmin) {
      const course = data!.courses.find((item) => item.id === edited);
      if (course) setEdit(course);
      else if (edited === "new") setEdit(emptyCourse());
    }
    if (offered && wasAdmin) {
      const o = data!.offers.find((item) => item.id === offered);
      if (o || offered === "new") {
        setOffer(o || emptyOffer());
        setPrice(o ? (o.price / 100).toFixed(2).replace(".", ",") : "");
      }
    }
    if (purchase && !wasAdmin)
      setBuy(data!.offers.find((o) => o.id === purchase && o.active) || null);
  }
  return (
    <div className="ac-shell">
      {removing && (
        <dialog
          className="ac-delete-dialog"
          ref={confirmDelete}
          aria-labelledby="delete-name"
          aria-describedby="delete-info"
          onClose={() => setRemoving(null)}
        >
          <h2 id="delete-name">
            {blocked ? "Curso em uso" : "Excluir curso?"}
          </h2>
          <p>
            <strong>{removing.title}</strong>
          </p>
          <p id="delete-info">
            {blocked
              ? "Há alunos com acesso ou pedidos em andamento. Confira a aba Pagamentos antes de excluir."
              : "O curso e seus tópicos vão para a lixeira. Você pode restaurá-lo como rascunho."}
          </p>
          {!blocked && !!affected.length && (
            <p>
              Estas ofertas ficarão pausadas até você reativá-las após a
              restauração. {affected.map((o) => o.title).join(", ")}.
            </p>
          )}
          <div className="ac-flex">
            <button
              type="button"
              onClick={() => confirmDelete.current?.close()}
            >
              {blocked ? "Fechar" : "Cancelar"}
            </button>
            {!blocked && (
              <button
                type="button"
                className="ac-confirm"
                onClick={() => {
                  confirmDelete.current?.close();
                  void save(
                    "deleteCourse",
                    { courseId: removing.id, version: removing.version },
                    "Curso movido para a lixeira.",
                    "Cursos",
                  );
                }}
              >
                Mover para a lixeira
              </button>
            )}
          </div>
        </dialog>
      )}
      <header className="ac-top">
        <a href={sitePath("/")}>
          <img src={site.logo} width="72" height="72" alt="Olimpus · início" />
        </a>
        <Travel
          view={screen}
          restore={restore}
          busy={busy}
          fallback={demo ? sitePath("/") : "/area/"}
          previous={current ? () => navigate(tab, true) : undefined}
          guard={() =>
            !dirty || confirm("Descartar as alterações ainda não salvas?")
          }
          next={
            current && index + 1 < current.count
              ? () => {
                  setIndex(index + 1);
                  setMessage("");
                  setAsking("");
                  focusTopic();
                }
              : undefined
          }
        />
        <strong>
          {admin ? "Administração de cursos" : "Biblioteca Olimpus"}
        </strong>
        <a href={demo ? sitePath("/") : admin ? "/area/" : "/area/perfil/"}>
          {demo ? "Voltar ao site" : admin ? "Conversas" : "Meu perfil"}
        </a>
      </header>
      {demo && (
        <div
          className="ac-demo"
          role="region"
          aria-label="Sobre a demonstração"
        >
          <span>
            <strong>Demonstração</strong> · Dados fictícios, sem cobrança.
            Recarregar reinicia o teste.
          </span>
          {admin && (
            <button
              disabled={busy}
              onClick={() => {
                if (navigate("Meus cursos")) setData({ ...data, admin: false });
              }}
            >
              Ver como aluna
            </button>
          )}
        </div>
      )}
      <main className={"ac-main" + (reading ? " ac-reading" : "")}>
        <div
          className={
            "ac-stage" + (active || edit || offer || buy ? " ac-compact" : "")
          }
        >
          <img
            className="ac-photo"
            alt=""
            src={
              cover.src ||
              sitePath(
                "/images/" +
                  cover.name +
                  (cover === photos.toast ? "-624" : "-1200") +
                  ".webp",
              )
            }
          />

          <nav aria-label="Cursos e pagamentos">
            {(admin ? adminTabs : studentTabs).map((t) => (
              <button
                key={t}
                disabled={busy}
                aria-current={t === tab ? "page" : undefined}
                onClick={() => navigate(t)}
              >
                {t}
              </button>
            ))}
          </nav>
          <div className="ac-title">
            <div>
              {(active || edit || offer || buy) && (
                <button
                  className="ac-back"
                  disabled={busy}
                  onClick={() => navigate(tab)}
                >
                  Voltar a {tab.toLowerCase()}
                </button>
              )}
              <h1>{title}</h1>
              {!active && !edit && !offer && !buy && (
                <p>
                  {tab === "Meus cursos"
                    ? "Olá, " +
                      data.name.split(" ")[0] +
                      ". Continue de onde parou."
                    : tab === "Cursos"
                      ? "Organize os tópicos e publique quando estiver tudo pronto."
                      : tab === "Ofertas"
                        ? "Venda um curso avulso ou reúna vários em um pacote."
                        : tab === "Liberar acesso"
                          ? "Selecione a conta que receberá os cursos."
                          : tab === "Catálogo"
                            ? "Conheça os cursos e pacotes disponíveis."
                            : "Consulte as confirmações e o histórico de acesso."}
                </p>
              )}
            </div>
            {!edit &&
              !buy &&
              !offer &&
              !active &&
              (tab === "Meus cursos" || tab === "Catálogo" ? null : tab ===
                "Cursos" ? (
                <button className="ink" onClick={() => setEdit(emptyCourse())}>
                  Criar curso
                </button>
              ) : tab === "Ofertas" ? (
                <button
                  className="ink"
                  onClick={() => {
                    setOffer(emptyOffer());
                    setPrice("");
                  }}
                >
                  Nova oferta
                </button>
              ) : !demo ? (
                <button
                  disabled={busy}
                  onClick={() =>
                    void run(async () => {
                      await load();
                      tell("Dados atualizados.");
                    })
                  }
                >
                  Atualizar
                </button>
              ) : null)}
          </div>
        </div>
        <div
          tabIndex={-1}
          ref={alert}
          className={error ? "ac-error" : note ? "ac-ok" : ""}
          role={error ? "alert" : "status"}
        >
          {error || note}
        </div>
        <fieldset className="ac-body" disabled={busy}>
          {data.sandbox && (
            <p className="ac-notice" role="status">
              Asaas em ambiente de testes. Use apenas dados de teste. As
              cobranças on-line são simuladas.
            </p>
          )}
          {edit ? (
            <form
              className="ac-editor"
              onSubmit={(e) => {
                e.preventDefault();
                if (
                  edit.published &&
                  (!topics.length ||
                    topics.some(
                      (l) =>
                        !l.text.trim() &&
                        !l.media.some((a) => a.type !== "text/vtt") &&
                        !l.links.length,
                    ))
                )
                  return tell(
                    "Adicione conteúdo a cada tópico para publicar.",
                    true,
                  );
                if (
                  topics.some((l) =>
                    l.links.some((link) => !/^https:\/\//i.test(link.url)),
                  )
                )
                  return tell("Os links precisam começar por https://.", true);
                if (
                  edit.version &&
                  data.courses.find((c) => c.id === edit.id)?.published &&
                  !edit.published &&
                  !confirm(
                    "Ao despublicar, todos os alunos perdem temporariamente o acesso ao curso. Continuar?",
                  )
                )
                  return;
                void save(
                  "course",
                  { course: edit },
                  edit.published ? "Curso publicado." : "Rascunho salvo.",
                  "Cursos",
                );
              }}
            >
              <Field
                label="Nome do curso"
                required
                value={edit.title}
                on={(title) => setEdit({ ...edit, title })}
              />
              <Field
                label="Apresentação do curso"
                long
                max={2000}
                value={edit.intro}
                on={(intro) => setEdit({ ...edit, intro })}
              />
              <CourseFiles
                course={edit}
                run={run}
                change={(documents) => setEdit((c) => c && { ...c, documents })}
                register={demo ? (src) => blobs.current.push(src) : undefined}
              />
              {topics.length > 1 && (
                <div className="ac-chapters">
                  <strong>Ir para o tópico</strong>
                  {topics.map((l, i) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => {
                        const el = document.getElementById("topic-" + i);
                        el?.focus({ preventScroll: true });
                        el?.scrollIntoView({ block: "start" });
                      }}
                    >
                      {String(i + 1).padStart(2, "0")} ·{" "}
                      {l.title || "Sem título"}
                    </button>
                  ))}
                </div>
              )}
              {topics.map((l, i) => (
                <section
                  id={"topic-" + i}
                  tabIndex={-1}
                  className="ac-topic"
                  key={l.id}
                >
                  <div className="ac-flex">
                    <h2>Tópico {i + 1}</h2>
                    <button
                      type="button"
                      disabled={!i}
                      onClick={() => move(i, i - 1)}
                    >
                      Subir
                    </button>
                    <button
                      type="button"
                      disabled={i === topics.length - 1}
                      onClick={() => move(i, i + 1)}
                    >
                      Descer
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (confirm("Remover este tópico ao salvar?"))
                          setEdit({
                            ...edit,
                            lessons: topics.filter((t) => t.id !== l.id),
                          });
                      }}
                    >
                      Remover tópico
                    </button>
                  </div>
                  <Field
                    label="Título do tópico"
                    required
                    value={l.title}
                    on={(title) => changeTopic(i, { title })}
                  />
                  <Field
                    label="Explicação"
                    long
                    max={30000}
                    value={l.text}
                    on={(text) => changeTopic(i, { text })}
                  />
                  <label>
                    Imagens, vídeos e legendas
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,.vtt"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) upload(i, file);
                        e.target.value = "";
                      }}
                    />
                  </label>
                  <small>
                    JPG, PNG ou WebP até 12 MB. MP4 ou WebM até 300 MB. Legendas
                    WebVTT até 1 MB para os vídeos deste tópico.
                  </small>
                  {l.media.map((a) => (
                    <div key={a.id} className="ac-flex">
                      {a.name}
                      <button
                        type="button"
                        onClick={() =>
                          changeTopic(i, {
                            media: l.media.filter((m) => m.id !== a.id),
                          })
                        }
                      >
                        Retirar arquivo
                      </button>
                    </div>
                  ))}
                  <Field
                    label="Legenda ou descrição das imagens e vídeos"
                    max={2000}
                    value={l.caption}
                    on={(caption) => changeTopic(i, { caption })}
                  />
                  {!!l.media.length && (
                    <Materials lesson={l} course={edit.id} />
                  )}
                  {l.links.map((link, n) => (
                    <div key={n} className="ac-link">
                      <Field
                        label="Nome do link"
                        required
                        value={link.title}
                        on={(title) =>
                          changeTopic(i, {
                            links: l.links.map((k, j) =>
                              j === n ? { ...k, title } : k,
                            ),
                          })
                        }
                      />
                      <Field
                        label="Endereço HTTPS"
                        required
                        max={1500}
                        value={link.url}
                        on={(url) =>
                          changeTopic(i, {
                            links: l.links.map((k, j) =>
                              j === n ? { ...k, url } : k,
                            ),
                          })
                        }
                      />
                      <button
                        type="button"
                        onClick={() =>
                          changeTopic(i, {
                            links: l.links.filter((_, j) => j !== n),
                          })
                        }
                      >
                        Remover link
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      changeTopic(i, {
                        links: [...l.links, { title: "", url: "" }],
                      })
                    }
                  >
                    Adicionar link externo
                  </button>
                </section>
              ))}
              <button
                type="button"
                onClick={() =>
                  setEdit({ ...edit, lessons: [...topics, newLesson()] })
                }
              >
                Adicionar tópico
              </button>
              <label className="ac-check">
                <input
                  type="checkbox"
                  checked={edit.published}
                  onChange={(e) =>
                    setEdit({ ...edit, published: e.target.checked })
                  }
                />
                Publicar para clientes com acesso
              </label>
              <button className="ink">
                {edit.published ? "Salvar e publicar" : "Salvar rascunho"}
              </button>
              {!!edit.version && removeButton(edit)}
            </form>
          ) : current && lesson ? (
            <div className="ac-reader">
              <aside>
                <h3>Conteúdo do curso</h3>
                {!admin && (
                  <>
                    <progress
                      aria-label="Progresso do curso"
                      value={current.done.length}
                      max={current.count}
                    />
                    <small>
                      {current.done.length} de {current.count} concluídos
                    </small>
                  </>
                )}
                {!!current.documents?.length && (
                  <button
                    type="button"
                    className="pdf-shortcut"
                    onClick={focusFiles}
                  >
                    <FileIcon />
                    Arquivos ({current.documents.length})
                  </button>
                )}
                {current.lessons.map((l, i) => (
                  <button
                    key={l.id}
                    aria-label={
                      i +
                      1 +
                      " " +
                      l.title +
                      (current.done.includes(l.id) ? " · concluído" : "")
                    }
                    aria-current={index === i ? "step" : undefined}
                    onClick={() => {
                      if (
                        i === index
                          ? (focusTopic(), true)
                          : message && !confirm("Descartar sua pergunta?")
                      )
                        return;
                      setAsking("");
                      setMessage("");
                      setNote("");
                      setIndex(i);
                      focusTopic();
                    }}
                  >
                    {current.done.includes(l.id) ? (
                      <Mark kind="done" />
                    ) : (
                      String(i + 1).padStart(2, "0")
                    )}
                    　{l.title}
                  </button>
                ))}
              </aside>
              <article key={lesson.id}>
                <button
                  className="ac-focus"
                  aria-pressed={reading}
                  onClick={() => {
                    setReading(!reading);
                    focusTopic();
                  }}
                >
                  {reading ? "Mostrar índice" : "Modo leitura"}
                </button>
                <h2 tabIndex={-1} id="ac-lesson">
                  {lesson.title}
                </h2>
                <small>
                  Tópico {index + 1} de {current.count}
                </small>
                <Materials lesson={lesson} course={current.id} />
                <p>{lesson.text}</p>
                {lesson.links.map((k, n) => (
                  <p key={n}>
                    <a href={k.url} target="_blank" rel="noopener noreferrer">
                      {k.title} <Mark kind="link" />
                    </a>
                  </p>
                ))}
                <CourseFiles course={current} />
                {!admin && (
                  <>
                    <div className="ac-flex">
                      <button
                        className="ink"
                        onClick={() =>
                          void save(
                            "progress",
                            {
                              courseId: current.id,
                              lessonId: lesson.id,
                              done: !current.done.includes(lesson.id),
                            },
                            "Progresso atualizado.",
                          )
                        }
                      >
                        {current.done.includes(lesson.id)
                          ? "Desmarcar conclusão"
                          : "Concluir tópico"}
                      </button>
                      <button
                        disabled={!!asking}
                        onClick={() =>
                          question(
                            "Dúvida sobre " +
                              current.title +
                              " · " +
                              lesson.title,
                          )
                        }
                      >
                        Tirar dúvida
                      </button>
                    </div>
                    {ask}
                  </>
                )}
                {index > 0 && (
                  <button
                    className="ac-next ac-prev"
                    onClick={() => {
                      if (message && !confirm("Descartar sua pergunta?"))
                        return;
                      setAsking("");
                      setMessage("");
                      setIndex(index - 1);
                      setNote("");
                      focusTopic();
                    }}
                  >
                    <span className="ol-prev-icon">
                      <Mark />
                    </span>{" "}
                    Tópico anterior
                  </button>
                )}
                {index + 1 < current.count && (
                  <button
                    className="ac-next"
                    onClick={() => {
                      if (message && !confirm("Descartar sua pergunta?"))
                        return;
                      setAsking("");
                      setMessage("");
                      setIndex(index + 1);
                      setNote("");
                      focusTopic();
                    }}
                  >
                    Próximo tópico <Mark />
                  </button>
                )}
                {index + 1 === current.count && (
                  <button className="ac-next" onClick={() => navigate(tab)}>
                    <span className="ol-prev-icon">
                      <Mark />
                    </span>{" "}
                    Voltar a {tab.toLowerCase()}
                  </button>
                )}
              </article>
            </div>
          ) : offer ? (
            <form
              className="ac-editor"
              onSubmit={(e) => {
                e.preventDefault();
                try {
                  if (!offer.courses.length)
                    throw Error("Selecione pelo menos um curso.");
                  void save(
                    "offer",
                    { offer: { ...offer, price: cents(price) } },
                    "Oferta salva.",
                    "Ofertas",
                  );
                } catch (e) {
                  tell((e as Error).message, true);
                }
              }}
            >
              <Field
                required
                label="Nome da oferta"
                value={offer.title}
                on={(title) => setOffer({ ...offer, title })}
              />
              <Field
                required
                label="Preço total em reais (use 0 para combinar em particular)"
                value={price}
                on={setPrice}
              />
              {selection(offer.courses, (courses) =>
                setOffer({ ...offer, courses }),
              )}
              <label className="ac-check">
                <input
                  type="checkbox"
                  checked={offer.active}
                  onChange={(e) =>
                    setOffer({ ...offer, active: e.target.checked })
                  }
                />
                Exibir no catálogo
              </label>
              <button className="ink">Salvar oferta</button>
            </form>
          ) : tab === "Cursos" || tab === "Meus cursos" ? (
            <>
              {(library.length > 1 ||
                (admin && (!!library.length || !!bin.length))) && (
                <div className="ac-search">
                  <label>
                    Buscar por curso ou tópico
                    <input
                      type="search"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="O que você quer encontrar?"
                    />
                  </label>
                  {admin && (
                    <label className="ac-filter">
                      Mostrar
                      <select
                        value={filter}
                        onChange={(e) => setFilter(e.target.value)}
                      >
                        <option value="all">Todos os cursos</option>
                        <option value="published">Publicados</option>
                        <option value="draft">Rascunhos</option>
                        <option value="trash">Lixeira ({bin.length})</option>
                      </select>
                    </label>
                  )}
                  {filter !== "trash" && (
                    <small aria-live="polite">
                      {matches.length} de {library.length}{" "}
                      {library.length === 1 ? "curso" : "cursos"}
                    </small>
                  )}
                </div>
              )}
              {admin && filter === "trash" && (
                <>
                  {!bin.length && <p>A lixeira está vazia.</p>}
                  {bin
                    .filter((c) =>
                      c.title
                        .toLocaleLowerCase("pt-BR")
                        .includes(search.toLocaleLowerCase("pt-BR").trim()),
                    )
                    .map((c) => (
                      <section key={c.id} className="ac-row">
                        <div>
                          <h2>{c.title}</h2>
                          <small>
                            Na lixeira · {c.count}{" "}
                            {c.count === 1 ? "tópico" : "tópicos"}
                          </small>
                        </div>
                        <button
                          onClick={() =>
                            void save(
                              "restoreCourse",
                              { courseId: c.id, version: c.version },
                              "Curso restaurado como rascunho. As ofertas continuam pausadas.",
                              "Cursos",
                            )
                          }
                        >
                          Restaurar curso
                        </button>
                      </section>
                    ))}
                </>
              )}
              {filter !== "trash" &&
                matches.length === 0 &&
                library.length > 0 && (
                  <p>
                    Nenhum curso encontrado.{" "}
                    <button
                      onClick={() => {
                        setSearch("");
                        setFilter("all");
                      }}
                    >
                      Limpar busca
                    </button>
                  </p>
                )}
              {filter !== "trash" && !library.length && (
                <section className="ac-empty">
                  <h2>
                    {admin
                      ? "Crie o primeiro curso"
                      : "Sua biblioteca está vazia"}
                  </h2>
                  <p>
                    {admin
                      ? "Adicione os tópicos e salve um rascunho para revisar."
                      : "Quando a equipe liberar seu acesso, os cursos aparecerão aqui."}
                  </p>
                </section>
              )}
              {matches.map((c, n) => (
                <section className="ac-row ac-course" key={c.id}>
                  {!admin && (
                    <div className="ac-jacket">
                      {n === 0 ? (
                        <Book />
                      ) : (
                        <span className="ac-print">
                          <img alt="" src={site.logo} />
                        </span>
                      )}
                    </div>
                  )}
                  <div>
                    <h2>{c.title}</h2>
                    <small>
                      {admin
                        ? (c.published ? "Publicado" : "Rascunho") + " · "
                        : ""}
                      {admin
                        ? c.count + " " + (c.count === 1 ? "tópico" : "tópicos")
                        : c.done.length +
                          " de " +
                          c.count +
                          " tópicos concluídos"}
                    </small>
                    <p>{c.intro}</p>
                    {(admin || !!c.documents?.length) && (
                      <button
                        className="pdf-shortcut"
                        type="button"
                        onClick={() => {
                          if (admin) setEdit(c);
                          else showCourse(c);
                          focusFiles();
                        }}
                      >
                        <FileIcon />
                        Arquivos do curso
                        {c.documents?.length
                          ? " (" + c.documents.length + ")"
                          : ""}
                      </button>
                    )}
                    {!admin && (
                      <div className="ac-track">
                        <progress
                          aria-label={"Progresso de " + c.title}
                          max={c.count}
                          value={c.done.length}
                        />
                        <small>
                          {Math.round((c.done.length * 100) / c.count)}%
                        </small>
                      </div>
                    )}
                  </div>
                  <div className="ac-flex">
                    {admin && (
                      <button className="ink" onClick={() => setEdit(c)}>
                        Editar curso
                      </button>
                    )}
                    <button
                      className={admin ? "" : "ink"}
                      disabled={!c.count}
                      onClick={() => showCourse(c)}
                    >
                      {admin
                        ? "Visualizar"
                        : !c.done.length
                          ? "Iniciar curso"
                          : c.done.length === c.count
                            ? "Rever curso"
                            : "Continuar"}{" "}
                      <Mark />
                    </button>
                    {c.count > 0 && (
                      <button
                        aria-expanded={expanded === c.id}
                        onClick={() =>
                          setExpanded(expanded === c.id ? "" : c.id)
                        }
                      >
                        {expanded === c.id ? "Ocultar tópicos" : "Ver tópicos"}
                      </button>
                    )}
                    {admin && removeButton(c)}
                  </div>
                  {expanded === c.id && (
                    <div className="ac-outline">
                      {c.lessons.map((l, i) => (
                        <button
                          key={l.id}
                          onClick={() => {
                            showCourse(c, i);
                            focusTopic();
                          }}
                        >
                          <span>
                            {String(i + 1).padStart(2, "0")}　{l.title}
                          </span>
                          {c.done.includes(l.id) ? (
                            <span>
                              Concluído <Mark kind="done" />
                            </span>
                          ) : (
                            <Mark />
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </section>
              ))}
              {!admin && (
                <button
                  className="ac-next"
                  onClick={() => navigate("Catálogo")}
                >
                  Explorar catálogo <Mark />
                </button>
              )}
            </>
          ) : tab === "Ofertas" || tab === "Catálogo" ? (
            <>
              {buy ? (
                <section className="ac-checkout">
                  <PaymentChoice
                    offer={buy}
                    courses={list}
                    method={method}
                    change={setMethod}
                    demo={demo}
                  />
                  <div className="ac-flex">
                    <button
                      className="ink"
                      onClick={() =>
                        demo
                          ? void save(
                              "grant",
                              {
                                courseIds: buy.courses,
                                title: buy.title,
                                amount: buy.price,
                                userId: "aluna",
                                online: true,
                                method,
                              },
                              "Compra simulada. Nenhum valor foi cobrado.",
                              "Meus cursos",
                            )
                          : void run(async () => {
                              const result = await portalFetch<{ url: string }>(
                                url,
                                {
                                  method: "POST",
                                  body: JSON.stringify({
                                    action: "checkout",
                                    offerId: buy.id,
                                    version: buy.version,
                                    method,
                                  }),
                                },
                              );
                              location.assign(result.url);
                            })
                      }
                    >
                      {demo ? "Simular confirmação" : "Ir para o Asaas"}
                    </button>
                    <button onClick={() => setBuy(null)}>Cancelar</button>
                  </div>
                </section>
              ) : (
                <>
                  {ask}
                  {!data.offers.some(
                    (o) =>
                      admin ||
                      (o.active &&
                        o.courses.every((id) => list.some((c) => c.id === id))),
                  ) && <p>Ainda não há ofertas disponíveis.</p>}
                  {data.offers.map((o) => {
                    if (o.courses.some((id) => bin.some((c) => c.id === id)))
                      return null;
                    const courses = o.courses.map((id) =>
                      list.find((c) => c.id === id),
                    );
                    const available =
                      o.active && courses.every((c) => c?.published);
                    if (!admin && !available) return null;
                    const owned = courses.every((c) => c?.access);
                    return (
                      <section key={o.id} className="ac-row ac-offer">
                        <div>
                          <h2>{o.title}</h2>
                          <small>
                            {courses.length === 1
                              ? "Avulso"
                              : "Pacote · " + courses.length + " cursos"}
                            {admin
                              ? available
                                ? " · No catálogo"
                                : " · Oculto"
                              : ""}
                          </small>
                          {courses.map(
                            (c) =>
                              c && (
                                <p key={c.id}>
                                  {c.title !== o.title ? c.title + " · " : ""}
                                  {c.intro}
                                  {!admin && c.access ? " (já liberado)" : ""}
                                </p>
                              ),
                          )}
                          <strong>
                            {o.price ? money(o.price) : "Valor a combinar"}
                          </strong>
                        </div>
                        <div className="ac-flex">
                          {admin ? (
                            <button
                              onClick={() => {
                                setOffer(o);
                                setPrice(
                                  (o.price / 100).toFixed(2).replace(".", ","),
                                );
                              }}
                            >
                              Editar oferta
                            </button>
                          ) : owned ? (
                            <button onClick={() => navigate("Meus cursos")}>
                              Já liberado
                            </button>
                          ) : (
                            <>
                              {!!o.price && (demo || data.online) && (
                                <button
                                  className="ink"
                                  disabled={!!asking}
                                  onClick={() => {
                                    setMethod("PIX");
                                    setBuy(o);
                                    window.scrollTo(0, 0);
                                  }}
                                >
                                  {demo ? "Simular compra" : "Pagar pelo Asaas"}
                                </button>
                              )}
                              <button
                                disabled={!!asking}
                                onClick={() =>
                                  question(
                                    "Quero combinar o pagamento de " + o.title,
                                  )
                                }
                              >
                                Combinar com a equipe
                              </button>
                            </>
                          )}
                        </div>
                      </section>
                    );
                  })}
                </>
              )}
            </>
          ) : tab === "Liberar acesso" ? (
            <form
              className="ac-editor"
              onSubmit={(e) => {
                e.preventDefault();
                try {
                  if (!student || !ids.length)
                    throw Error("Escolha um cliente e ao menos um curso.");
                  const total = paid ? cents(amount) : 0;
                  if (paid && !total) throw Error("Informe o valor recebido.");
                  const client = data.clients.find((c) => c.id === student)!;
                  if (
                    !confirm(
                      "Liberar " +
                        ids.length +
                        " curso(s) para " +
                        client.name +
                        " (" +
                        client.email +
                        ")" +
                        (paid
                          ? " e registrar o recebimento de " + money(total)
                          : "") +
                        "?",
                    )
                  )
                    return;
                  requestId.current ||= crypto.randomUUID();
                  void save(
                    "grant",
                    {
                      requestId: requestId.current,
                      userId: student,
                      courseIds: ids,
                      title:
                        grantTitle.trim() ||
                        (ids.length === 1
                          ? list.find((c) => c.id === ids[0])!.title
                          : "Pacote personalizado"),
                      amount: total,
                      note: receipt,
                    },
                    "Acesso liberado para " + client.name + ".",
                    "Pagamentos",
                  );
                } catch (e) {
                  tell((e as Error).message, true);
                }
              }}
            >
              {!data.clients.length ? (
                <p>Os clientes aparecerão aqui quando concluírem o cadastro.</p>
              ) : (
                <>
                  <Field
                    label="Buscar por nome ou e-mail"
                    value={query}
                    on={(v) => {
                      setQuery(v);
                      setStudent("");
                    }}
                  />
                  <label>
                    Cliente
                    <select
                      required
                      value={student}
                      onChange={(e) => setStudent(e.target.value)}
                    >
                      <option value="">Selecione uma conta</option>
                      {data.clients
                        .filter((c) =>
                          (c.name + " " + c.email)
                            .toLowerCase()
                            .includes(query.toLowerCase()),
                        )
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name} · {c.email}
                          </option>
                        ))}
                    </select>
                  </label>
                  {data.offers.length > 0 && (
                    <label>
                      Usar uma oferta como base
                      <select
                        value=""
                        onChange={(e) => {
                          const o = data.offers.find(
                            (o) => o.id === e.target.value,
                          );
                          if (o) {
                            setIds(o.courses);
                            setGrantTitle(o.title);
                            setAmount(
                              (o.price / 100).toFixed(2).replace(".", ","),
                            );
                          }
                        }}
                      >
                        <option value="">
                          Escolha uma oferta ou marque os cursos abaixo
                        </option>
                        {data.offers
                          .filter((o) =>
                            o.courses.every((id) =>
                              list.some((c) => c.id === id && c.published),
                            ),
                          )
                          .map((o) => (
                            <option key={o.id} value={o.id}>
                              {o.title}
                            </option>
                          ))}
                      </select>
                    </label>
                  )}
                  {selection(ids, setIds)}
                  <Field
                    label="Nome da liberação (opcional)"
                    value={grantTitle}
                    on={setGrantTitle}
                  />
                  <label className="ac-check">
                    <input
                      type="checkbox"
                      checked={paid}
                      onChange={(e) => setPaid(e.target.checked)}
                    />
                    Já recebi o pagamento por fora
                  </label>
                  {paid ? (
                    <Field
                      required
                      label="Valor recebido em reais"
                      value={amount}
                      on={setAmount}
                    />
                  ) : (
                    <p>
                      O acesso será registrado sem cobrança, como cortesia ou
                      parte do contrato.
                    </p>
                  )}
                  <Field
                    label="Observação interna (opcional)"
                    max={500}
                    value={receipt}
                    on={setReceipt}
                  />
                  <button className="ink">Confirmar liberação</button>
                </>
              )}
            </form>
          ) : (
            <Payments
              data={data}
              demo={demo}
              go={(next) => {
                if (navigate(next) && next === "Liberar acesso") setPaid(true);
              }}
              revoke={(id) =>
                void save(
                  "revoke",
                  { orderId: id },
                  "Acesso deste pedido revogado.",
                )
              }
            />
          )}
        </fieldset>
      </main>
    </div>
  );
}

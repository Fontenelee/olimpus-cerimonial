"use client";
import { useRef, useState } from "react";
import { sitePath } from "@/lib/cms-path";
import type { Course, CourseDocument } from "@/lib/academy";
import { portalFetch } from "@/lib/portal-client";
import "./files.css";

const icons = {
  paper: "M6 2h8l5 5v15H5V2h1M14 2v6h5M9 12h6M9 16h4",
  download: "M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5",
  add: "M12 5v14M5 12h14",
  up: "M12 20V4m-6 6 6-6 6 6",
  down: "M12 4v16m-6-6 6 6 6-6",
  remove: "M6 6l12 12M6 18 18 6",
};
export function FileIcon({ name = "paper" }: { name?: keyof typeof icons }) {
  return (
    <svg
      aria-hidden="true"
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={icons[name]} />
    </svg>
  );
}
function downloadPath(course: string, id: string) {
  if (id === "sample-guide") return sitePath("/aulas/guia-do-cortejo.pdf");
  if (id.startsWith("blob:")) return id;
  return "/api/portal/academy/media?" + new URLSearchParams({ course, id });
}
export function CourseFiles({
  course,
  change,
  run,
  register,
}: {
  course: Course;
  change?: (items: CourseDocument[]) => void;
  run?: (f: () => Promise<void>) => Promise<void>;
  register?: (url: string) => void;
}) {
  const items = course.documents || [];
  const picker = useRef<HTMLInputElement>(null);
  const [notice, setNotice] = useState("");
  const [warning, setWarning] = useState("");
  const [drag, setDrag] = useState(false);
  const pending = useRef(false);
  if (!change && !items.length) return null;
  const reorder = (i: number, by: number) => {
    const next = [...items];
    next.splice(i + by, 0, ...next.splice(i, 1));
    change?.(next);
    setNotice("Ordem alterada. Salve o curso para confirmar.");
  };
  function upload(files: File[]) {
    if (
      !change ||
      !files.length ||
      !run ||
      pending.current ||
      picker.current?.matches(":disabled")
    )
      return;
    setWarning("");
    setNotice("");
    if (items.length + files.length > 20)
      return setWarning(
        "O curso comporta até 20 PDFs. Selecione menos arquivos.",
      );
    void run(async () => {
      pending.current = true;
      const next = [...items];
      try {
        for (const [n, file] of files.entries()) {
          setNotice("Enviando " + (n + 1) + " de " + files.length + "…");
          if (
            !/\.pdf$/i.test(file.name) ||
            file.name.length > 150 ||
            file.size > 25 * 1048576 ||
            !file.size
          )
            throw Error(
              "Escolha PDFs de até 25 MB, com nomes de até 150 caracteres.",
            );
          const head = await file.slice(0, 12).text(),
            tail = await file.slice(-2048).text();
          if (
            !/^%PDF-(1\.[0-7]|2\.0)(?:\r|\n)/.test(head) ||
            !tail.includes("%%EOF")
          )
            throw Error(
              "PDF inválido ou incompleto. Exporte o arquivo novamente.",
            );
          if (
            next.some((f) => f.name.toLowerCase() === file.name.toLowerCase())
          )
            throw Error(
              "Já existe um PDF com este nome. Renomeie o arquivo ou retire a versão anterior.",
            );
          let id: string;
          if (register) {
            id = URL.createObjectURL(
              new Blob([file], { type: "application/pdf" }),
            );
            register(id);
          } else {
            const result = await portalFetch<{ id: string }>(
              "/api/portal/academy/media?name=" + encodeURIComponent(file.name),
              {
                method: "POST",
                headers: { "Content-Type": "application/pdf" },
                body: file,
              },
            );
            id = result.id;
          }
          next.push({
            id,
            name: file.name,
            title:
              file.name
                .slice(0, -4)
                .replace(/[_-]+/g, " ")
                .trim()
                .slice(0, 140) || "Material do curso",
          });
        }
      } catch (e) {
        setWarning((e as Error).message);
      } finally {
        pending.current = false;
        if (next.length > items.length) change([...next]);
        setNotice(
          next.length > items.length
            ? "Salve o curso para confirmar os anexos."
            : "",
        );
      }
    });
  }
  return (
    <section
      className="pdf-shelf"
      id="course-files"
      tabIndex={-1}
      aria-labelledby="pdf-title"
    >
      <div className="pdf-top">
        <h2 id="pdf-title">Arquivos do curso</h2>
        <span>
          {items.length}
          {change ? " / 20" : items.length === 1 ? " PDF" : " PDFs"}
        </span>
      </div>
      {change && (
        <>
          <p>
            Alunos com acesso ao curso podem baixar estes materiais em qualquer
            aula.
          </p>
          <input
            type="file"
            accept=".pdf,application/pdf"
            ref={picker}
            hidden
            aria-label="Selecionar PDFs"
            multiple
            onChange={(e) => {
              upload(Array.from(e.target.files || []));
              e.target.value = "";
            }}
          />
          <button
            type="button"
            className={"pdf-picker" + (drag ? " dragging" : "")}
            onClick={() => picker.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDrag(true);
            }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDrag(false);
              upload(Array.from(e.dataTransfer.files));
            }}
          >
            <FileIcon name="add" />
            <span>
              <strong>Adicionar PDFs</strong>
              <small>
                Escolha ou arraste os arquivos aqui. Até 25 MB por PDF.
              </small>
            </span>
          </button>
          {warning && (
            <div className="pdf-warning" role="alert">
              {warning}
            </div>
          )}
          <div role="status">{notice}</div>
        </>
      )}
      {items.map((doc, i) => (
        <div className="pdf-entry" key={doc.id}>
          <span className="pdf-icon">
            <FileIcon />
            PDF
          </span>
          <div className="pdf-meta">
            {change ? (
              <label>
                Título do arquivo {i + 1}
                <input
                  required
                  maxLength={140}
                  pattern={".*\\S.*"}
                  value={doc.title}
                  onChange={(e) =>
                    change(
                      items.map((f, j) =>
                        i === j ? { ...f, title: e.target.value } : f,
                      ),
                    )
                  }
                />
              </label>
            ) : (
              <strong>{doc.title}</strong>
            )}
            <small>{doc.name}</small>
          </div>
          <div className="pdf-tools">
            <a
              href={downloadPath(course.id, doc.id)}
              download={doc.name}
              aria-label={"Baixar PDF de " + doc.title}
            >
              <FileIcon name="download" />
              Baixar PDF
            </a>
            {change && (
              <>
                <button
                  disabled={i === 0}
                  aria-label={"Mover para cima " + doc.title}
                  title="Mover para cima"
                  type="button"
                  onClick={() => reorder(i, -1)}
                >
                  <FileIcon name="up" />
                </button>
                <button
                  disabled={i === items.length - 1}
                  aria-label={"Mover para baixo " + doc.title}
                  title="Mover para baixo"
                  type="button"
                  onClick={() => reorder(i, 1)}
                >
                  <FileIcon name="down" />
                </button>
                <button
                  aria-label={"Retirar PDF " + doc.title}
                  title="Retirar PDF"
                  type="button"
                  onClick={() => {
                    if (
                      confirm(
                        "Retirar “" + doc.title + "” deste curso ao salvar?",
                      )
                    ) {
                      change(items.filter((f) => f.id !== doc.id));
                      setWarning("");
                      setNotice("Salve o curso para confirmar a remoção.");
                    }
                  }}
                >
                  <FileIcon name="remove" />
                </button>
              </>
            )}
          </div>
        </div>
      ))}
    </section>
  );
}

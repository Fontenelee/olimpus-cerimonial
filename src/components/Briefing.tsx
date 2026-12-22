"use client";
import { useEffect, useRef, useState } from "react";
import { site } from "@/content/site";
import {
  buildSummary,
  changeType,
  emptyBriefing,
  interestOptions,
  localToday,
  validateStep,
  type BriefingData,
  type EventType,
} from "@/lib/briefing";
import { Arrow } from "./Icons";
export function Briefing() {
  const [data, setData] = useState<BriefingData>(emptyBriefing);
  const [step, setStep] = useState(1);
  const [ready, setReady] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    function select(e: Event) {
      const value = (e as CustomEvent).detail;
      if (["Casamento", "Formatura", "Outro evento"].includes(value)) {
        setData((old) => changeType(old, value));
        setStep(1);
        setReady(false);
        setErrors({});
        setStatus("");
      }
    }
    window.addEventListener("olimpus:event-type", select);
    return () => window.removeEventListener("olimpus:event-type", select);
  }, []);
  const update = <K extends keyof BriefingData>(
    key: K,
    value: BriefingData[K],
  ) => {
    setData((old) =>
      key === "type"
        ? changeType(old, value as EventType)
        : { ...old, [key]: value },
    );
    setErrors((old) => {
      const next = { ...old };
      delete next[key];
      return next;
    });
    setStatus("");
  };
  function go(next: number) {
    setStep(next);
    setReady(false);
    setErrors({});
    setStatus("");
    requestAnimationFrame(() => heading.current?.focus());
  }
  function submit(e: React.FormEvent) {
    e.preventDefault();
    const found = validateStep(data, step);
    setErrors(found);
    if (Object.keys(found).length) {
      requestAnimationFrame(() =>
        document.getElementById(`brief-${Object.keys(found)[0]}`)?.focus(),
      );
      return;
    }
    if (step < 3) go(step + 1);
    else {
      setReady(true);
      setStatus("Resumo preparado. Você pode copiá-lo e abrir a conversa.");
    }
  }
  const summary = buildSummary(data);
  async function copy() {
    try {
      if (!navigator.clipboard?.writeText) throw new Error();
      await navigator.clipboard.writeText(summary);
      setStatus("Resumo copiado. Agora você pode colá-lo na conversa.");
    } catch {
      setStatus(
        "Não foi possível copiar automaticamente. Selecione o texto do resumo e use a opção Copiar do seu dispositivo.",
      );
      document.getElementById("summary")?.focus();
    }
  }
  const attributes = (key: keyof BriefingData) => ({
    id: `brief-${key}`,
    "aria-invalid": !!errors[key],
    "aria-describedby": errors[key] ? `error-${key}` : undefined,
  });
  const error = (key: keyof BriefingData) =>
    errors[key] && (
      <span className="field-error" id={`error-${key}`}>
        {errors[key]}
      </span>
    );
  return (
    <section id="contato" tabIndex={-1} className="contact section">
      <div className="container contact-layout">
        <div className="contact-intro">
          <h2>Qual será o seu próximo grande momento?</h2>
          <p>
            Conte como imagina esse dia. Organize suas ideias em um briefing
            curto ou comece uma conversa agora.
          </p>
          <a
            className="text-link"
            href={site.links.whatsapp}
            target="_blank"
            rel="noopener noreferrer"
          >
            Falar direto no WhatsApp
            <Arrow diagonal />
          </a>
          <a
            className="external-alternative"
            href={site.links.proposal}
            target="_blank"
            rel="noopener noreferrer"
          >
            Preencher o formulário de proposta
            <Arrow diagonal />
          </a>
          <a className="external-alternative" href="/cadastro/">
            Criar conta e conversar pelo site
            <Arrow diagonal />
          </a>
          <p className="privacy-note">
            O briefing é opcional. Suas respostas ficam apenas na memória desta
            página e são apagadas ao recarregar. Você as compartilha quando
            envia no canal escolhido.{" "}
            <a href="/privacidade/">Sobre sua privacidade</a>.
          </p>
        </div>
        <div className="briefing">
          <noscript>
            <style>{`.briefing form,.briefing .progress,.briefing .progress-label,.menu-toggle{display:none}`}</style>
            <p>
              O briefing interativo precisa de JavaScript. Você pode falar
              diretamente com a equipe pelos links oficiais ao lado.
            </p>
          </noscript>
          <div className="progress-label">
            <span>Seu evento, do seu jeito</span>
            <span>Etapa {step} de 3</span>
          </div>
          <ol className="progress" aria-label="Progresso do briefing">
            {["Seu evento", "O apoio", "Revisão"].map((label, i) => (
              <li
                key={label}
                className={step >= i + 1 ? "is-current" : ""}
                aria-current={step === i + 1 ? "step" : undefined}
              >
                <span>{i + 1}</span>
                {label}
              </li>
            ))}
          </ol>
          <form onSubmit={submit} noValidate>
            <h3 ref={heading} tabIndex={-1}>
              {step === 1
                ? "Vamos começar pelo seu evento"
                : step === 2
                  ? "Como podemos ajudar?"
                  : "Revise antes de conversar"}
            </h3>
            {step === 1 && (
              <div className="form-fields">
                <fieldset>
                  <legend>Qual é o tipo de evento?</legend>
                  <div className="event-choices">
                    {["Casamento", "Formatura", "Outro evento"].map(
                      (type, i) => (
                        <label key={type}>
                          <input
                            {...(i === 0 ? attributes("type") : {})}
                            type="radio"
                            name="event-type"
                            value={type}
                            checked={data.type === type}
                            onChange={() => update("type", type as EventType)}
                          />
                          <span>{type}</span>
                        </label>
                      ),
                    )}
                  </div>
                  {error("type")}
                </fieldset>
                {data.type === "Formatura" && (
                  <label>
                    Você representa <span className="optional">(opcional)</span>
                    <select
                      value={data.role}
                      onChange={(e) => update("role", e.target.value)}
                    >
                      <option value="">Selecione</option>
                      {[
                        "Comissão de formatura",
                        "Turma",
                        "Formando ou formanda",
                      ].map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  </label>
                )}
                <div className="form-row">
                  <div>
                    <label htmlFor="brief-date">Data prevista</label>
                    <input
                      {...attributes("date")}
                      type="date"
                      min={localToday()}
                      value={data.date}
                      disabled={data.undecided}
                      onChange={(e) => update("date", e.target.value)}
                    />
                    <label className="checkbox">
                      <input
                        type="checkbox"
                        checked={data.undecided}
                        onChange={(e) => {
                          update("undecided", e.target.checked);
                          setErrors((old) => ({ ...old, date: "" }));
                        }}
                      />
                      Ainda não defini
                    </label>
                    {error("date")}
                  </div>
                  <div>
                    <label htmlFor="brief-guests">Faixa de convidados</label>
                    <select
                      {...attributes("guests")}
                      value={data.guests}
                      onChange={(e) => update("guests", e.target.value)}
                    >
                      <option value="">Selecione</option>
                      {site.guests.map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                    {error("guests")}
                  </div>
                </div>
                <div>
                  <label htmlFor="brief-city">Cidade e estado</label>
                  <input
                    {...attributes("city")}
                    autoComplete="off"
                    maxLength={100}
                    placeholder="Ex.: Brasília, DF"
                    value={data.city}
                    onChange={(e) => update("city", e.target.value)}
                  />
                  {error("city")}
                </div>
              </div>
            )}
            {step === 2 && (
              <div className="form-fields">
                <div>
                  <label htmlFor="brief-stage">
                    Em que etapa está o planejamento?
                  </label>
                  <select
                    {...attributes("stage")}
                    value={data.stage}
                    onChange={(e) => update("stage", e.target.value)}
                  >
                    <option value="">Selecione</option>
                    {[
                      "Começando",
                      "Organização em andamento",
                      "Preparação para o dia",
                    ].map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                  {error("stage")}
                </div>
                <div>
                  <label htmlFor="brief-interest">Qual apoio procura?</label>
                  <select
                    {...attributes("interest")}
                    value={data.interest}
                    onChange={(e) => update("interest", e.target.value)}
                  >
                    <option value="">Selecione</option>
                    {interestOptions(data.type).map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                  {error("interest")}
                </div>
                <label>
                  Qual parte mais precisa de apoio?{" "}
                  <span className="optional">(opcional)</span>
                  <textarea
                    rows={3}
                    maxLength={1500}
                    value={data.need}
                    onChange={(e) => update("need", e.target.value)}
                    placeholder="Conte um pouco do que você imagina."
                  />
                </label>
                <label>
                  Orçamento para assessoria e cerimonial{" "}
                  <span className="optional">(opcional)</span>
                  <select
                    value={data.budget}
                    onChange={(e) => update("budget", e.target.value)}
                  >
                    <option value="">Selecione, se quiser</option>
                    <option>Ainda estou definindo</option>
                    <option>Prefiro conversar</option>
                    <option>Quero informar um valor</option>
                  </select>
                  <span className="field-help">
                    Este valor se refere à assessoria e ao cerimonial, não ao
                    custo total da festa.
                  </span>
                </label>
                {data.budget === "Quero informar um valor" && (
                  <div>
                    <label htmlFor="brief-amount">
                      Valor previsto em reais (R$)
                    </label>
                    <input
                      {...attributes("amount")}
                      type="number"
                      inputMode="decimal"
                      min="0.01"
                      step="0.01"
                      value={data.amount}
                      onChange={(e) => update("amount", e.target.value)}
                    />
                    {error("amount")}
                  </div>
                )}
              </div>
            )}
            {step === 3 && (
              <div className="form-fields">
                <div>
                  <label htmlFor="brief-name">Seu primeiro nome</label>
                  <input
                    {...attributes("name")}
                    autoComplete="given-name"
                    maxLength={60}
                    value={data.name}
                    onChange={(e) => {
                      update("name", e.target.value);
                      setReady(false);
                    }}
                  />
                  {error("name")}
                </div>
                <div className="review-actions">
                  <button type="button" onClick={() => go(1)}>
                    Editar evento
                  </button>
                  <button type="button" onClick={() => go(2)}>
                    Editar apoio
                  </button>
                </div>
                <label htmlFor="summary">Seu resumo</label>
                <textarea
                  id="summary"
                  className="summary"
                  readOnly
                  value={summary}
                  rows={12}
                />
                <p className="field-help">
                  Copie o resumo e cole na conversa para a equipe conhecer seu
                  evento.
                </p>
              </div>
            )}
            <div className="form-navigation">
              {step > 1 && (
                <button
                  type="button"
                  className="back-button"
                  onClick={() => go(step - 1)}
                >
                  <span className="ol-prev-icon"><Arrow /></span> Voltar
                </button>
              )}
              {!ready && (
                <button className="button button-dark" type="submit">
                  {step < 3 ? "Continuar" : "Preparar resumo"}
                  <Arrow />
                </button>
              )}
            </div>
            {ready && (
              <div className="completion">
                <button
                  type="button"
                  className="button button-dark"
                  onClick={copy}
                >
                  Copiar resumo
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    aria-hidden="true"
                  >
                    <rect x="8" y="8" width="12" height="13" rx="1" />
                    <path d="M16 8V3H3v13h5" />
                  </svg>
                </button>
                <a
                  className="button button-outline"
                  href={site.links.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Abrir WhatsApp
                  <Arrow diagonal />
                </a>
                <p>
                  Abrir a conversa não envia a mensagem, não reserva uma data e
                  não confirma atendimento.
                </p>
              </div>
            )}
            <p className="status" role="status">
              {status}
            </p>
          </form>
        </div>
      </div>
    </section>
  );
}

"use client";
import { useState } from "react";
import { site } from "@/content/site";
import { PlanLink } from "./PlanLink";
export function Services() {
  const [choice, setChoice] = useState<number | null>(null);
  return (
    <div className="container services">
      <div className="service-list">
        {site.services.map((s, i) => (
          <article key={s.title}>
            <span className="service-mark" aria-hidden="true">
              {["I", "II", "III"][i]}
            </span>
            <h3>{s.title}</h3>
            <p>{s.description}</p>
            <p className="service-detail">{s.detail}</p>
          </article>
        ))}
      </div>
      <div className="stage-picker">
        <h3>Em que etapa está o seu casamento?</h3>
        <fieldset>
          <legend className="sr-only">
            Etapa do planejamento do casamento
          </legend>
          {[
            "Estou começando",
            "Já comecei a organizar",
            "Estou preparando o dia",
          ].map((label, i) => (
            <label key={label}>
              <input
                type="radio"
                name="wedding-stage"
                checked={choice === i}
                onChange={() => setChoice(i)}
              />
              <span>{label}</span>
            </label>
          ))}
        </fieldset>
        <div className="suggestion" aria-live="polite">
          {choice === null ? (
            <p>Escolha seu momento para conhecer uma possibilidade de apoio.</p>
          ) : (
            <p>
              Pode fazer sentido conhecer{" "}
              <strong>{site.services[2 - choice].title}</strong>. A equipe pode
              orientar a escolha em uma conversa.
            </p>
          )}
        </div>
        <PlanLink type="Casamento" className="text-link">
          Conversar sobre meu casamento
        </PlanLink>
      </div>
    </div>
  );
}

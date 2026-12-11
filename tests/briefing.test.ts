import { test } from "node:test";
import assert from "node:assert/strict";
import {
  emptyBriefing,
  validateStep,
  changeType,
  buildSummary,
} from "../src/lib/briefing.ts";
test("data indefinida dispensa data e mantém cidade e convidados", () => {
  const data = {
    ...emptyBriefing,
    type: "Casamento" as const,
    undecided: true,
    city: "Brasília, DF",
    guests: "Ainda não sei",
  };
  assert.deepEqual(validateStep(data, 1), {});
  assert.match(buildSummary(data), /Data prevista: Ainda não defini/);
});
test("rejeita dados ausentes e data passada", () => {
  assert.deepEqual(Object.keys(validateStep(emptyBriefing, 1)), [
    "type",
    "date",
    "city",
    "guests",
  ]);
  assert.match(
    validateStep({ ...emptyBriefing, date: "2020-01-01" }, 1, "2026-12-09")
      .date,
    /hoje em diante/,
  );
});
test("trocar tipo preserva respostas e remove modalidade incompatível", () => {
  const data = {
    ...emptyBriefing,
    type: "Casamento" as const,
    interest: "Assessoria Completa",
    city: "Brasília",
    need: "Condução da cerimônia",
    name: "Ana",
    date: "2027-10-01",
  };
  const next = changeType(data, "Formatura");
  assert.equal(next.city, data.city);
  assert.equal(next.name, "Ana");
  assert.equal(next.date, data.date);
  assert.equal(next.need, data.need);
  assert.equal(next.interest, "");
  assert.equal(next.type, "Formatura");
});
test("orientação da equipe é compatível com ambos os eventos", () => {
  assert.equal(
    changeType(
      { ...emptyBriefing, interest: "Orientação da equipe" },
      "Formatura",
    ).interest,
    "Orientação da equipe",
  );
});
test("resumo não confunde orçamento do serviço com valor da festa", () => {
  const summary = buildSummary({
    ...emptyBriefing,
    type: "Casamento",
    date: "2027-05-18",
    budget: "Prefiro conversar",
    name: " Ana ",
  });
  assert.match(summary, /Sou Ana/);
  assert.match(summary, /18\/05\/2027/);
  assert.match(
    summary,
    /Orçamento para assessoria e cerimonial: Prefiro conversar/,
  );
  assert.doesNotMatch(summary, /undefined|NaN/);
});
test("valida etapa de apoio e nome sem pedir telefone ou e-mail", () => {
  assert.ok(validateStep(emptyBriefing, 2).interest);
  assert.ok(validateStep(emptyBriefing, 2).stage);
  assert.deepEqual(validateStep({ ...emptyBriefing, name: "Ana" }, 3), {});
  assert.ok(validateStep(emptyBriefing, 3).name);
});
test("orçamento livre requer valor positivo e formata reais", () => {
  assert.ok(
    validateStep(
      { ...emptyBriefing, budget: "Quero informar um valor", amount: "-1" },
      2,
    ).amount,
  );
  assert.match(
    buildSummary({
      ...emptyBriefing,
      budget: "Quero informar um valor",
      amount: "2500",
    }),
    /2\.500,00/,
  );
});

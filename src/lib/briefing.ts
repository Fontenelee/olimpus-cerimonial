export type EventType = "" | "Casamento" | "Formatura" | "Outro evento";
export type BriefingData = {
  type: EventType;
  date: string;
  undecided: boolean;
  city: string;
  guests: string;
  stage: string;
  interest: string;
  need: string;
  budget: string;
  amount: string;
  name: string;
  role: string;
};
export const emptyBriefing: BriefingData = {
  type: "",
  date: "",
  undecided: false,
  city: "",
  guests: "",
  stage: "",
  interest: "",
  need: "",
  budget: "",
  amount: "",
  name: "",
  role: "",
};
export function interestOptions(type: EventType) {
  return type === "Casamento"
    ? [
        "Cerimonial do Dia",
        "Assessoria Parcial",
        "Assessoria Completa",
        "Orientação da equipe",
      ]
    : ["Cerimonial para o evento, sob consulta", "Orientação da equipe"];
}
export function changeType(data: BriefingData, type: EventType): BriefingData {
  return {
    ...data,
    type,
    interest: interestOptions(type).includes(data.interest)
      ? data.interest
      : "",
    role: type === "Formatura" ? data.role : "",
  };
}
export function localToday() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}
export function validateStep(
  data: BriefingData,
  step: number,
  today = localToday(),
): Record<string, string> {
  const errors: Record<string, string> = {};
  if (step === 1) {
    if (!data.type) errors.type = "Escolha o tipo de evento.";
    if (!data.undecided && !data.date)
      errors.date = "Informe a data prevista ou marque “Ainda não defini”.";
    else if (!data.undecided && data.date < today)
      errors.date =
        "Escolha uma data de hoje em diante ou marque “Ainda não defini”.";
    if (!data.city.trim())
      errors.city = "Informe a cidade e o estado do evento.";
    if (!data.guests)
      errors.guests = "Escolha uma faixa ou selecione “Ainda não sei”.";
  }
  if (step === 2) {
    if (!data.stage) errors.stage = "Escolha em que etapa está o planejamento.";
    if (!interestOptions(data.type).includes(data.interest))
      errors.interest =
        "Escolha o apoio que procura ou a orientação da equipe.";
    if (
      data.budget === "Quero informar um valor" &&
      (!data.amount.trim() || Number(data.amount) <= 0)
    )
      errors.amount =
        "Informe um valor maior que zero ou escolha outra opção de investimento.";
  }
  if (step === 3 && !data.name.trim())
    errors.name = "Informe seu primeiro nome para personalizar o resumo.";
  return errors;
}
export function buildSummary(data: BriefingData) {
  const date = data.undecided
    ? "Ainda não defini"
    : data.date
      ? data.date.split("-").reverse().join("/")
      : "A conversar";
  return [
    data.name.trim()
      ? `Olá! Sou ${data.name.trim()} e gostaria de conversar sobre meu evento.`
      : "Olá! Gostaria de conversar sobre meu evento.",
    "",
    `Tipo de evento: ${data.type || "A conversar"}`,
    data.type === "Formatura" && data.role ? `Represento: ${data.role}` : "",
    `Data prevista: ${date}`,
    `Cidade/estado: ${data.city.trim() || "A conversar"}`,
    `Convidados: ${data.guests || "Ainda não sei"}`,
    `Etapa do planejamento: ${data.stage || "A conversar"}`,
    `Apoio procurado: ${data.interest || "Orientação da equipe"}`,
    data.need.trim() ? `Principal necessidade: ${data.need.trim()}` : "",
    data.budget
      ? `Orçamento para assessoria e cerimonial: ${data.budget === "Quero informar um valor" ? Number(data.amount).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }) : data.budget}`
      : "",
    "",
    "Gostaria de conhecer as possibilidades de atendimento.",
  ]
    .filter(
      (x, i, all) =>
        x || (i > 0 && all[i - 1] && i === all.length - 2) || i === 1,
    )
    .join("\n");
}

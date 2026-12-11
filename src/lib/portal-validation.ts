import { z } from "zod";
export const digits = (value: string) => value.replace(/\D/g, "");
export function validCPF(value: string) {
  const cpf = digits(value);
  if (!/^\d{11}$/.test(cpf) || /^(\d)\1{10}$/.test(cpf)) return false;
  for (let length = 9; length < 11; length++) {
    let sum = 0;
    for (let i = 0; i < length; i++) sum += Number(cpf[i]) * (length + 1 - i);
    let digit = (sum * 10) % 11;
    if (digit === 10) digit = 0;
    if (digit !== Number(cpf[length])) return false;
  }
  return true;
}
export function normalizePhone(value: string) {
  const n = digits(value);
  return n.length === 10 || n.length === 11 ? `55${n}` : n;
}
export function validPhone(value: string) {
  return /^55[1-9]\d(?:9\d{8}|[2-8]\d{7})$/.test(normalizePhone(value));
}
export const profileSchema = z.object({
  name: z.string().trim().min(2, "Informe seu nome.").max(100),
  cpf: z.string().max(20).refine(validCPF, "Confira o CPF informado."),
  phone: z
    .string()
    .max(22)
    .refine(validPhone, "Informe um telefone brasileiro com DDD."),
});
export const registrationSchema = profileSchema.extend({
  email: z.email("Informe um e-mail válido.").max(254),
  password: z
    .string()
    .min(12, "Use pelo menos 12 caracteres.")
    .max(128, "Use até 128 caracteres."),
  privacyAccepted: z.literal(true, {
    error: "Leia o aviso de privacidade para continuar.",
  }),
});
export const stages = [
  "novo",
  "em_conversa",
  "proposta",
  "cliente",
  "concluido",
] as const;
export const stageLabels: Record<(typeof stages)[number], string> = {
  novo: "Novo interessado",
  em_conversa: "Em conversa",
  proposta: "Proposta em conversa",
  cliente: "Cliente",
  concluido: "Concluído",
};
export const messageSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, "Escreva uma mensagem.")
    .max(4000, "Use até 4.000 caracteres."),
  clientId: z.uuid(),
});
export const eventSchema = z.object({
  eventType: z.enum(["", "Casamento", "Formatura", "Outro evento"]),
  eventDate: z
    .string()
    .max(10)
    .refine(
      (v) => !v || /^\d{4}-\d{2}-\d{2}$/.test(v),
      "Informe uma data válida.",
    ),
  city: z.string().trim().max(120),
  guests: z.string().trim().max(60),
});

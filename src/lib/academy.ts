export type Asset = { id: string; type: string; name: string };
export type CourseDocument = { id: string; name: string; title: string };
export type Lesson = {
  id: string;
  title: string;
  text: string;
  caption: string;
  media: Asset[];
  links: { title: string; url: string }[];
};
export type Course = {
  id: string;
  title: string;
  intro: string;
  published: boolean;
  version: number;
  lessons: Lesson[];
  documents?: CourseDocument[];
  count: number;
  done: string[];
  access: boolean;
};
export type Offer = {
  id: string;
  title: string;
  price: number;
  courses: string[];
  active: boolean;
  version: number;
};
export type Order = {
  id: string;
  userId: string;
  title: string;
  amount: number;
  source: string;
  status: string;
  created: number;
  courseIds: string[];
  note?: string;
  revoked: number | null;
  checkout?: string;
  method?: "PIX"|"CREDIT_CARD"|null;
};
export type AcademyData = {
  admin: boolean;
  name: string;
  courses: Course[];
  trash?: Pick<Course,"id"|"title"|"version"|"count">[];
  offers: Offer[];
  orders: Order[];
  clients: { id: string; name: string; email: string }[];
  online: boolean;
  sandbox?: boolean;
  conversation: string;
};
export const money = (amount: number) =>
  (amount / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
export const statusNames: Record<string, string> = {
  pending: "Aguardando pagamento",
  approved: "Confirmado",
  refunded: "Estornado",
  charged_back: "Contestado",
  in_mediation: "Em análise",
  rejected: "Recusado",
  cancelled: "Cancelado",
  failed: "Falha ao abrir pagamento",
  expired: "Expirado",
};

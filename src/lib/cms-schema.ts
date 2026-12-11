import { z } from "zod";
const text = (max = 2000) => z.string().trim().max(max);
const required = (max = 160) => text(max).min(1, "Preencha este campo.");
const https = text(1500).refine((value) => {
  try {
    const u = new URL(value);
    return u.protocol === "https:" && !u.username && !u.password;
  } catch {
    return false;
  }
}, "Use um endereço completo começando por https://.");
const image = text(1500).refine(
  (value) =>
    !value ||
    (/^\/(?:images|brand|uploads)\/[a-zA-Z0-9_./-]+\.(?:webp|png|jpe?g)$/i.test(
      value,
    ) &&
      !value.includes("..")) ||
    (() => {
      try {
        const u = new URL(value);
        return u.protocol === "https:" && !u.username && !u.password;
      } catch {
        return false;
      }
    })(),
  "Use uma imagem enviada pelo painel ou um endereço HTTPS.",
);
const block = z
  .object({ title: required(240), description: required(4000) })
  .strict();
const photo = z
  .object({
    name: required(100),
    src: image,
    alt: required(400),
    width: z.number().int().min(1).max(10000),
    height: z.number().int().min(1).max(10000),
    focal: text(50).regex(/^\d{1,3}% \d{1,3}%$/),
  })
  .strict();
export const pageSchema = z
  .object({
    id: z.string().regex(/^[a-zA-Z0-9-]{1,64}$/),
    slug: z
      .string()
      .regex(
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
        "Use letras minúsculas, números e hífens.",
      )
      .max(80),
    title: required(160),
    description: text(600),
    body: required(30000),
    image,
    imageAlt: text(400),
    published: z.boolean(),
  })
  .strict();
export const siteContentSchema = z
  .object({
    version: z.literal(1),
    site: z
      .object({
        name: required(),
        city: required(),
        phone: text(40).refine(
          (v) => !v || /^\+?[\d\s().-]{8,30}$/.test(v),
          "Informe um telefone válido com DDD.",
        ),
        email: z.union([z.literal(""), z.email().max(200)]),
        whatsappNumber: text(20).refine(
          (v) => !v || /^\d{10,15}$/.test(v),
          "Use apenas números, com código do país e DDD. Exemplo: 5561999999999.",
        ),
        links: z
          .object({ whatsapp: https, proposal: https, instagram: https })
          .strict(),
        logo: image,
        seoTitle: required(200),
        seoDescription: required(600),
        footerLine1: required(160),
        footerLine2: required(160),
        hero: z
          .object({
            label: required(180),
            title: required(240),
            description: required(4000),
          })
          .strict(),
        about: block.extend({ person: required(4000) }),
        wedding: block,
        graduation: block.extend({
          enabled: z.boolean(),
          note: required(2000),
          photo: image,
        }),
        guests: z.array(required(100)).min(1).max(15),
        services: z.array(block.extend({ detail: required(2000) })).length(3),
        faq: z
          .array(
            z
              .object({ question: required(300), answer: required(4000) })
              .strict(),
          )
          .min(1)
          .max(30),
        steps: z.array(block).min(1).max(6),
        events: block.extend({
          name: required(180),
          credit: required(180),
          creditUrl: https,
        }),
        process: block,
        questions: block,
      })
      .strict(),
    photos: z.object({ ceremony: photo, car: photo, toast: photo }).strict(),
    navigation: z
      .array(
        z
          .object({
            id: z.enum([
              "inicio",
              "quem-somos",
              "eventos",
              "casamentos",
              "formaturas",
              "contato",
            ]),
            label: required(50),
          })
          .strict(),
      )
      .length(6),
    privacy: z
      .array(
        z
          .object({ kind: z.enum(["h1", "h2", "p"]), text: required(6000) })
          .strict(),
      )
      .min(1)
      .max(50),
    pages: z.array(pageSchema).max(20),
  })
  .strict()
  .superRefine((data, ctx) => {
    const slugs = new Set<string>();
    const ids = new Set<string>();
    data.pages.forEach((p, i) => {
      if (slugs.has(p.slug) || ids.has(p.id))
        ctx.addIssue({
          code: "custom",
          path: ["pages", i, "slug"],
          message: "Cada página precisa de um endereço exclusivo.",
        });
      slugs.add(p.slug);
      ids.add(p.id);
      if (p.image && !p.imageAlt)
        ctx.addIssue({
          code: "custom",
          path: ["pages", i, "imageAlt"],
          message: "Descreva a imagem para quem usa leitor de tela.",
        });
    });
    if (data.privacy.filter((p) => p.kind === "h1").length !== 1)
      ctx.addIssue({
        code: "custom",
        path: ["privacy"],
        message:
          "A página de privacidade precisa de exatamente um título principal.",
      });
    if (new Set(data.navigation.map((n) => n.id)).size !== 6)
      ctx.addIssue({
        code: "custom",
        path: ["navigation"],
        message: "Mantenha as seis seções da navegação.",
      });
  });
export type SiteContent = z.infer<typeof siteContentSchema>;
export function validateContent(value: unknown): SiteContent {
  const result = siteContentSchema.safeParse(value);
  if (!result.success)
    throw new Error(
      result.error.issues
        .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
        .slice(0, 8)
        .join("\n"),
    );
  return result.data;
}

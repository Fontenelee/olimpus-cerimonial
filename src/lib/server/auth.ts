import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { getMigrations } from "better-auth/db/migration";
import { username } from "better-auth/plugins";
import nodemailer from "nodemailer";
import { database, initializePortal } from "./database";
import { protectCPF } from "./private-data";
import { normalizePhone, registrationSchema } from "../portal-validation";
export function localMode() {
  return (
    process.env.OLIMPUS_LOCAL_MODE === "true" &&
    ["localhost", "127.0.0.1"].includes(
      new URL(process.env.BETTER_AUTH_URL || "http://127.0.0.1:3000").hostname,
    )
  );
}
export function googleReady() {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
  );
}
export function mailReady() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_FROM);
}
async function mail(to: string, subject: string, text: string) {
  if (!mailReady()) throw new Error("O envio de e-mail não está configurado.");
  await nodemailer
    .createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_PORT === "465",
      auth: process.env.SMTP_USER
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD }
        : undefined,
    })
    .sendMail({ from: process.env.SMTP_FROM, to, subject, text });
}
function createAuth() {
  if (
    !process.env.BETTER_AUTH_SECRET ||
    process.env.BETTER_AUTH_SECRET.length < 32
  )
    throw new Error("Execute npm run configurar:local antes de iniciar.");
  return betterAuth({
    appName: "Olimpus Cerimonial",
    baseURL: process.env.BETTER_AUTH_URL,
    secret: process.env.BETTER_AUTH_SECRET,
    database: database(),
    trustedOrigins: [process.env.BETTER_AUTH_URL || "http://127.0.0.1:3000"],
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 12,
      maxPasswordLength: 128,
      requireEmailVerification: !localMode(),
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: mailReady()
        ? async ({ user, url }) => {
            await mail(
              user.email,
              "Redefinir sua senha — Olimpus",
              `Para redefinir sua senha, abra: ${url}\nSe não foi você, ignore esta mensagem.`,
            );
          }
        : undefined,
    },
    emailVerification: {
      sendOnSignUp: !localMode(),
      autoSignInAfterVerification: true,
      sendVerificationEmail: async ({ user, url }) => {
        await mail(
          user.email,
          "Confirme seu e-mail — Olimpus",
          `Confirme seu endereço para acessar a Olimpus: ${url}`,
        );
      },
    },
    socialProviders: googleReady()
      ? {
          google: {
            clientId: process.env.GOOGLE_CLIENT_ID!,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
            prompt: "select_account",
          },
        }
      : {},
    account: { accountLinking: { enabled: false } },
    user: {
      additionalFields: {
        role: { type: "string", input: false, defaultValue: "client" },
        phone: {
          type: "string",
          required: false,
          input: false,
          returned: false,
        },
        cpfEncrypted: {
          type: "string",
          required: false,
          input: false,
          returned: false,
        },
        cpfHash: {
          type: "string",
          required: false,
          input: false,
          returned: false,
          unique: true,
        },
        cpfLastTwo: {
          type: "string",
          required: false,
          input: false,
          returned: false,
        },
        privacyAcceptedAt: {
          type: "number",
          required: false,
          input: false,
          returned: false,
        },
      },
    },
    session: {
      expiresIn: 60 * 60 * 24 * 7,
      updateAge: 60 * 60 * 24,
      cookieCache: { enabled: false },
    },
    advanced: {
      useSecureCookies: !localMode(),
      ipAddress: {
        ipAddressHeaders: process.env.TRUSTED_IP_HEADER
          ? [process.env.TRUSTED_IP_HEADER]
          : [],
      },
    },
    rateLimit: {
      enabled: true,
      storage: "database",
      window: 60,
      max: 100,
      customRules: {
        "/sign-in/email": { window: 60, max: 10 },
        "/sign-in/username": { window: 60, max: 10 },
        "/sign-up/email": { window: 60, max: 5 },
        "/request-password-reset": { window: 60, max: 3 },
      },
    },
    disabledPaths: ["/is-username-available"],
    plugins: [
      username({
        displayUsername: false,
        immutableUsername: true,
        usernameValidator: (value) => /^55\d{10,11}$/.test(value),
      }),
    ],
    databaseHooks: {
      user: {
        create: {
          before: async (user, context) => {
            if (context?.path === "/sign-up/email") {
              if (!localMode() && !mailReady())
                throw new APIError("SERVICE_UNAVAILABLE", {
                  message: "Cadastro indisponível temporariamente.",
                });
              const parsed = registrationSchema.safeParse({
                ...context.body,
                phone: context.body?.contactPhone,
              });
              if (!parsed.success)
                throw new APIError("BAD_REQUEST", {
                  message: parsed.error.issues[0].message,
                });
              const privateData = protectCPF(parsed.data.cpf);
              if (
                database()
                  .prepare("SELECT id FROM user WHERE cpfHash=?")
                  .get(privateData.cpfHash)
              )
                throw new APIError("BAD_REQUEST", {
                  message:
                    "Não foi possível cadastrar esses dados. Entre na sua conta ou fale com a equipe.",
                });
              return {
                data: {
                  ...user,
                  ...privateData,
                  name: parsed.data.name,
                  phone: normalizePhone(parsed.data.phone),
                  username: normalizePhone(parsed.data.phone),
                  role: "client",
                  privacyAcceptedAt: Date.now(),
                },
              };
            }
            return { data: { ...user, role: "client" } };
          },
        },
      },
    },
  });
}
type Auth = ReturnType<typeof createAuth>;
const globalAuth = globalThis as typeof globalThis & {
  olimpusAuth?: Promise<Auth>;
};
export async function getAuth() {
  if (!globalAuth.olimpusAuth)
    globalAuth.olimpusAuth = (async () => {
      const auth = createAuth();
      await (await getMigrations(auth.options)).runMigrations();
      initializePortal();
      return auth;
    })();
  return globalAuth.olimpusAuth;
}

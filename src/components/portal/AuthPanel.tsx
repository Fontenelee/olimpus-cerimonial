"use client";
import { site, photos } from "@/content/site";
import { useState } from "react";
import { authRequest } from "@/lib/portal-client";
import { registrationSchema, normalizePhone } from "@/lib/portal-validation";
import { PortalIcon } from "./PortalIcons";
import { AuthFrame } from "./AuthFrame";

type Props = {
  mode: "login" | "register" | "recover" | "reset" | "setup";
  google: boolean;
  mail: boolean;
  local: boolean;
  token?: string;
  error?: string;
  onClose?: () => void;
  preview?: boolean;
};
export function AuthPanel({
  mode: initialMode,
  google,
  mail,
  local,
  token,
  error: initialError,
  onClose,
  preview = false,
}: Props) {
  const [mode, setMode] = useState(initialMode);
  const [steps, setSteps] = useState([initialMode]);
  const [cursor, setCursor] = useState(0);
  function moveTo(index: number) {
    setMode(steps[index]);
    setCursor(index);
    setError("");
    setSuccess("");
    setShow(false);
  }
  const portal = preview ? process.env.NEXT_PUBLIC_PORTAL_URL : undefined;
  function navigate(event: React.MouseEvent, next: Props["mode"]) {
    event.preventDefault();
    setSteps([...steps.slice(0, cursor + 1), next]);
    setCursor(cursor + 1);
    setMode(next);
    setError("");
    setSuccess("");
    setShow(false);
  }
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(initialError || "");
  const [success, setSuccess] = useState("");
  const [show, setShow] = useState(false);
  const registering = mode === "register" || mode === "setup";
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (preview) return;
    setError("");
    setSuccess("");
    const fields = new FormData(e.currentTarget);
    const destination =
      new URLSearchParams(location.search).get("destino") === "cursos"
        ? "/area/cursos/"
        : "/area/perfil/";
    const value = (key: string) => String(fields.get(key) || "");
    setBusy(true);
    try {
      if (registering) {
        const data = {
          name: value("name"),
          email: value("email"),
          cpf: value("cpf"),
          phone: value("phone"),
          password: value("password"),
          privacyAccepted: fields.get("privacy") === "on",
        };
        const result = registrationSchema.safeParse(data);
        if (!result.success) throw new Error(result.error.issues[0].message);
        const { phone, ...registration } = result.data;
        const response = await authRequest("sign-up/email", {
          ...registration,
          contactPhone: phone,
          username: normalizePhone(data.phone),
          callbackURL: destination,
        });
        if (local || response.token) {
          location.assign(
            mode === "setup" ? "/configurar-equipe/" : destination,
          );
        } else
          setSuccess(
            "Conta criada. Confira seu e-mail para confirmar o acesso.",
          );
      } else if (mode === "login") {
        const login = value("login").trim();
        await authRequest(
          login.includes("@") ? "sign-in/email" : "sign-in/username",
          login.includes("@")
            ? { email: login, password: value("password"), rememberMe: true }
            : {
                username: normalizePhone(login),
                password: value("password"),
                rememberMe: true,
              },
        );
        location.assign(destination);
      } else if (mode === "recover") {
        await authRequest("request-password-reset", {
          email: value("email"),
          redirectTo: "/redefinir-senha/",
        });
        setSuccess(
          "Se houver uma conta com esse e-mail, você receberá as instruções para redefinir a senha.",
        );
      } else {
        if (value("password").length < 12)
          throw new Error("Use pelo menos 12 caracteres.");
        await authRequest("reset-password", {
          newPassword: value("password"),
          token,
        });
        setSuccess("Senha alterada. Você já pode entrar com a nova senha.");
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Tente novamente.";
      setError(
        /Invalid username or password|Invalid email or password|INVALID_PASSWORD|User not found/i.test(
          message,
        )
          ? "Confira seu e-mail ou telefone e sua senha."
          : /already|exist/i.test(message)
            ? "Não foi possível cadastrar esses dados. Entre na sua conta ou recupere o acesso."
            : message,
      );
    } finally {
      setBusy(false);
    }
  }
  async function googleLogin() {
    if (preview) return;
    setBusy(true);
    setError("");
    try {
      const courses =
        new URLSearchParams(location.search).get("destino") === "cursos";
      const data = await authRequest("sign-in/social", {
        provider: "google",
        callbackURL: courses ? "/area/cursos" : "/area/perfil/",
        newUserCallbackURL: courses ? "/area?destino=cursos" : "/area/perfil/",
        errorCallbackURL: courses
          ? "/entrar?erro=google&destino=cursos"
          : "/entrar?erro=google",
        disableRedirect: true,
      });
      if (typeof data.url === "string") location.assign(data.url);
      else throw new Error("Não foi possível iniciar o acesso com Google.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Tente novamente.");
      setBusy(false);
    }
  }
  return (
    <AuthFrame
      mode={mode}
      onClose={onClose}
      back={cursor > 0 ? () => moveTo(cursor - 1) : undefined}
      forward={cursor < steps.length - 1 ? () => moveTo(cursor + 1) : undefined}
      busy={busy}
    >
      <div className="auth-page">
        <div className="auth-main">
          <img
            className="auth-mark"
            src={site.logo}
            width="96"
            height="96"
            alt="Olimpus Cerimonial"
          />
          <div className="auth-card">
            {preview ? (
              <>
                <h1 id="auth-title" tabIndex={-1}>
                  {portal ? "Acessar o portal" : "Conheça a área do cliente"}
                </h1>
                <p className="auth-intro">
                  {portal
                    ? "Continue no portal privado da Olimpus para entrar ou criar sua conta."
                    : "Conheça o perfil do casal e os cursos com dados de exemplo. As alterações são temporárias."}
                </p>
                {!portal && (
                  <a
                    className="portal-button primary"
                    href="/perfil-demonstracao/"
                  >
                    Experimentar meu perfil
                  </a>
                )}
                {portal && (
                  <a
                    className="portal-button primary"
                    href={
                      new URL(
                        mode === "register"
                          ? "cadastro"
                          : mode === "recover"
                            ? "recuperar-acesso"
                            : "entrar",
                        portal,
                      ).href
                    }
                  >
                    Abrir portal privado
                  </a>
                )}
                <a className="auth-switch" href="/cursos-demonstracao/">
                  Experimentar os cursos
                </a>
              </>
            ) : (
              <>
                <h1 id="auth-title" tabIndex={-1}>
                  {mode === "login"
                    ? "Que bom ter você aqui."
                    : mode === "setup"
                      ? "Vamos preparar sua equipe."
                      : mode === "register"
                        ? "Seu momento começa aqui."
                        : mode === "recover"
                          ? "Vamos recuperar seu acesso."
                          : "Escolha uma nova senha."}
                </h1>
                <p className="auth-intro">
                  {mode === "login"
                    ? "Entre para conversar com a equipe e acompanhar os próximos passos do seu evento."
                    : mode === "setup"
                      ? "Crie sua conta para configurar o atendimento da Olimpus neste computador."
                      : mode === "register"
                        ? "Crie sua conta e tenha um espaço só seu para conversar com a Olimpus."
                        : mode === "recover"
                          ? "Informe o e-mail da sua conta para receber as instruções."
                          : "Use uma senha exclusiva com pelo menos 12 caracteres."}
                </p>
                {!preview && (mode === "login" || mode === "register") && (
                  <>
                    <button
                      type="button"
                      className="google-button"
                      disabled={preview || !google || busy}
                      onClick={googleLogin}
                    >
                      <svg
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                      >
                        <path
                          fill="currentColor"
                          d="M21.8 12.2c0-.7-.1-1.5-.2-2.2H12v4h5.5a4.7 4.7 0 0 1-2 3.1c-1 .7-2.1 1-3.5 1-2.8 0-5.1-1.9-5.9-4.5a6.1 6.1 0 0 1 0-3.2A6.2 6.2 0 0 1 12 5.9c1.6 0 3 .5 4.1 1.6l3-3A10.2 10.2 0 0 0 12 1.8 10.2 10.2 0 1 0 12 22c5.9 0 9.8-4.1 9.8-9.8Z"
                        />
                      </svg>
                      Continuar com Google
                    </button>
                    {!google && (
                      <p className="auth-help">
                        {local
                          ? "O Google ainda não foi configurado neste computador. Você pode usar e-mail e senha."
                          : "O acesso pelo Google ainda não está disponível. Use seu e-mail e senha."}
                      </p>
                    )}
                    <div className="auth-divider">
                      <span>
                        ou{" "}
                        {registering
                          ? "cadastre seus dados"
                          : "entre com sua senha"}
                      </span>
                    </div>
                  </>
                )}
                <form key={mode} onSubmit={submit} className="auth-form">
                  {registering && (
                    <>
                      <label>
                        Nome completo
                        <input
                          disabled={preview}
                          name="name"
                          autoComplete="name"
                          required
                          maxLength={100}
                        />
                      </label>
                      <div className="auth-fields-row">
                        <label>
                          CPF
                          <input
                            disabled={preview}
                            name="cpf"
                            inputMode="numeric"
                            autoComplete="off"
                            placeholder="000.000.000-00"
                            required
                            maxLength={14}
                          />
                        </label>
                        <label>
                          Telefone com DDD
                          <input
                            disabled={preview}
                            name="phone"
                            type="tel"
                            autoComplete="tel"
                            placeholder="(61) 99999-9999"
                            required
                            maxLength={22}
                          />
                        </label>
                      </div>
                    </>
                  )}
                  {(registering || mode === "recover") && (
                    <label>
                      E-mail
                      <input
                        disabled={preview}
                        type="email"
                        name="email"
                        autoComplete="email"
                        required
                        maxLength={254}
                      />
                      {registering && (
                        <span className="auth-help">
                          Para entrar e recuperar seu acesso.
                        </span>
                      )}
                    </label>
                  )}
                  {mode === "login" && (
                    <label>
                      E-mail ou telefone
                      <input
                        disabled={preview}
                        name="login"
                        autoComplete="username"
                        required
                      />
                    </label>
                  )}
                  {mode !== "recover" && (
                    <label>
                      {mode === "reset" ? "Nova senha" : "Senha"}
                      <div className="password-field">
                        <input
                          disabled={preview}
                          name="password"
                          type={show ? "text" : "password"}
                          autoComplete={
                            registering || mode === "reset"
                              ? "new-password"
                              : "current-password"
                          }
                          required
                          minLength={registering || mode === "reset" ? 12 : 1}
                          maxLength={128}
                        />
                        <button
                          type="button"
                          onClick={() => setShow(!show)}
                          aria-label={show ? "Ocultar senha" : "Mostrar senha"}
                        >
                          {show ? "Ocultar" : "Mostrar"}
                        </button>
                      </div>
                      {registering && (
                        <span className="auth-help">
                          Pelo menos 12 caracteres. Você pode usar uma frase.
                        </span>
                      )}
                    </label>
                  )}
                  {mode === "login" && (
                    <a
                      href="/recuperar-acesso/"
                      className="forgot-link"
                      onClick={(e) => navigate(e, "recover")}
                    >
                      Esqueci minha senha
                    </a>
                  )}
                  {registering && (
                    <label className="auth-consent">
                      <input
                        disabled={preview}
                        type="checkbox"
                        name="privacy"
                        required
                      />
                      <span>
                        Li o{" "}
                        <a
                          href="/privacidade/"
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          aviso de privacidade
                        </a>{" "}
                        e entendo como meus dados e conversas serão usados no
                        atendimento.
                      </span>
                    </label>
                  )}
                  {error && (
                    <p className="auth-error" role="alert">
                      {error}
                    </p>
                  )}
                  {success && (
                    <p className="auth-success" role="status">
                      {success}
                    </p>
                  )}
                  <button
                    type="submit"
                    className="portal-button primary"
                    disabled={
                      preview ||
                      busy ||
                      (mode === "recover" && !mail) ||
                      (mode === "reset" && !token)
                    }
                  >
                    {busy
                      ? "Aguarde…"
                      : mode === "login"
                        ? "Entrar"
                        : registering
                          ? "Criar minha conta"
                          : mode === "recover"
                            ? "Enviar instruções"
                            : "Salvar nova senha"}
                    <PortalIcon
                      name={mode === "login" ? "chat" : "check"}
                      size={18}
                    />
                  </button>
                  {mode === "recover" && !mail && (
                    <p className="auth-help">
                      A recuperação por e-mail está indisponível no momento.
                    </p>
                  )}
                </form>
                <p className="auth-switch">
                  {mode === "login" ? (
                    <>
                      Ainda não tem conta?{" "}
                      <a
                        href="/cadastro/"
                        onClick={(e) => navigate(e, "register")}
                      >
                        Criar minha conta
                      </a>
                    </>
                  ) : (
                    <>
                      Já tem uma conta?{" "}
                      <a href="/entrar/" onClick={(e) => navigate(e, "login")}>
                        Entrar
                      </a>
                    </>
                  )}
                </p>
                <p className="auth-discretion">
                  <PortalIcon name="lock" size={14} />
                  Suas conversas são privadas com a equipe da Olimpus.
                </p>
              </>
            )}
          </div>
          <footer className="auth-footer">
            <span>
              {site.name} · {site.city}
            </span>
            <a href="/privacidade/" target="_blank" rel="noopener noreferrer">
              Privacidade
            </a>
          </footer>
        </div>
      </div>
    </AuthFrame>
  );
}

"use client";
import { Travel } from "@/components/Travel";
import { useState } from "react";
import { portalFetch } from "@/lib/portal-client";
export function SetupOwner({ name }: { name: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <main className="setup-owner">
      <a href="/">Olimpus Cerimonial</a>
      <Travel fallback="/area/" />
      <h1>Seu atendimento começa aqui.</h1>
      <p>
        {name}, sua conta será a administradora. Você poderá acompanhar as
        conversas, organizar os interessados e adicionar integrantes ao grupo
        interno da equipe.
      </p>
      <button
        className="portal-button primary"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          try {
            await portalFetch("/api/portal/setup", {
              method: "POST",
              body: "{}",
            });
            location.assign("/area/");
          } catch (e) {
            setError(e instanceof Error ? e.message : "Tente novamente.");
            setBusy(false);
          }
        }}
      >
        {busy ? "Preparando…" : "Configurar minha conta como administradora"}
      </button>
      {error && <p role="alert">{error}</p>}
      <p className="auth-help">
        Esta configuração inicial funciona apenas nesta instalação local e só
        pode ser feita uma vez.
      </p>
    </main>
  );
}

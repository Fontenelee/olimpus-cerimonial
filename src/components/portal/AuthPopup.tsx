"use client";
import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
const AuthPanel = dynamic(() => import("./AuthPanel").then((m) => m.AuthPanel));
type Options = {
  google: boolean;
  mail: boolean;
  local: boolean;
  preview?: boolean;
};
type Mode = "login" | "register" | "recover";
export function AuthPopup() {
  const [popup, setPopup] = useState<(Options & { mode: Mode }) | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const pending = useRef(false);
  useEffect(() => {
    const open = async (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const anchor = (event.target as Element).closest<HTMLAnchorElement>(
        "a[href]",
      );
      if (
        !anchor ||
        anchor.target === "_blank" ||
        anchor.closest(".auth-dialog")
      )
        return;
      const url = new URL(anchor.href);
      const modes: Record<string, Mode> = {
        "/entrar": "login",
        "/cadastro": "register",
        "/recuperar-acesso": "recover",
      };
      const mode = modes[url.pathname.replace(/\/$/, "")];
      if (url.origin !== location.origin || !mode) return;
      event.preventDefault();
      if (pending.current) return;
      pending.current = true;
      opener.current = anchor;
      anchor.setAttribute("aria-busy", "true");
      try {
        const response = await fetch("/api/auth-options", {
          cache: "no-store",
        });
        if (!response.ok) throw new Error("Configuração indisponível");
        if (
          mode === "login" &&
          response.headers.get("x-olimpus-account") === "active"
        ) {
          location.assign("/area/perfil/");
          return;
        }
        setPopup({ ...(await response.json()), mode });
      } catch {
        location.assign(anchor.href);
      } finally {
        pending.current = false;
        anchor.removeAttribute("aria-busy");
      }
    };
    document.addEventListener("click", open);
    return () => document.removeEventListener("click", open);
  }, []);
  if (!popup) return null;
  return (
    <AuthPanel
      {...popup}
      onClose={() => {
        setPopup(null);
        requestAnimationFrame(() => {
          const element = opener.current;
          if (element?.getClientRects().length)
            element.focus({ preventScroll: true });
          else
            [
              ...document.querySelectorAll<HTMLElement>(
                ".menu-toggle, .account-entry",
              ),
            ]
              .find((candidate) => candidate.getClientRects().length)
              ?.focus({ preventScroll: true });
        });
      }}
    />
  );
}

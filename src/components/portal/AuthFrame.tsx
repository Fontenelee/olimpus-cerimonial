"use client";
import { Travel } from "@/components/Travel";
import { site, photos } from "@/content/site";
import { useEffect, useRef } from "react";
import { PortalIcon } from "./PortalIcons";

export function AuthFrame({
  children,
  back,
  forward,
  busy,
  mode,
  onClose,
}: {
  back?: () => void;
  forward?: () => void;
  busy?: boolean;
  children: React.ReactNode;
  mode: string;
  onClose?: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => (onClose ? onClose() : location.assign("/"));
  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
    return () => element?.close();
  }, []);
  useEffect(() => {
    dialog.current?.scrollTo({ top: 0 });
    dialog.current
      ?.querySelector<HTMLElement>("#auth-title")
      ?.focus({ preventScroll: true });
  }, [mode]);
  return (
    <>
      {!onClose && (
        <div className="auth-route-scene" aria-hidden="true">
          <img
            className="auth-scene-photo"
            src={
              photos.car.src || "/images/casamento-gustavo-rafa-02-1200.webp"
            }
            alt=""
          />
          <div className="auth-scene-copy">
            <img src={site.logo} width="140" height="140" alt="" />
            <p>
              Mais perto
              <br />
              do seu <em>grande dia.</em>
            </p>
          </div>
          <span className="auth-scene-credit">
            {site.events.name} · Fotografia: {site.events.credit}
          </span>
        </div>
      )}
      <dialog
        ref={dialog}
        className="auth-dialog"
        aria-labelledby="auth-title"
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            const box = e.currentTarget.getBoundingClientRect();
            if (
              e.clientX < box.left ||
              e.clientX > box.right ||
              e.clientY < box.top ||
              e.clientY > box.bottom
            )
              close();
          }
        }}
      >
        <div className="auth-dialog-tools">
          <Travel
            isolated={!!onClose || !!back || !!forward}
            previous={back || onClose}
            next={forward}
            busy={busy}
          />
          <button
            type="button"
            className="auth-close"
            aria-label="Fechar login"
            onClick={close}
          >
            <PortalIcon name="close" />
          </button>
        </div>
        {children}
      </dialog>
    </>
  );
}

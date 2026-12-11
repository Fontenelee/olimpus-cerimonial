"use client";
import { useEffect, useRef } from "react";
import { PortalIcon } from "./PortalIcons";

export function AuthFrame({
  children,
  mode,
  onClose,
}: {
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
            src="/images/casamento-gustavo-rafa-02-1200.webp"
            alt=""
          />
          <div className="auth-scene-copy">
            <img
              src="/brand/olimpus-logo-transparent.webp"
              width="140"
              height="140"
              alt=""
            />
            <p>
              Mais perto
              <br />
              do seu <em>grande dia.</em>
            </p>
          </div>
          <span className="auth-scene-credit">
            Gustavo &amp; Rafa · Fotografia: @fotosrapha_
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

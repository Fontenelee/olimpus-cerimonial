"use client";
import { Travel } from "@/components/Travel";
import { useEffect, useRef, useState } from "react";
import { navigation, site } from "@/content/site";
import { Arrow } from "./Icons";
export function Header() {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [onHome, setOnHome] = useState(false);
  const [active, setActive] = useState("inicio");
  useEffect(() => {
    const sections = navigation
      .map(([id]) => document.getElementById(id))
      .filter((el): el is HTMLElement => !!el);
    setOnHome(!!sections.length);
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id);
      },
      { rootMargin: "-15% 0px -55% 0px" },
    );
    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!open) return;
    const mq = matchMedia("(min-width: 1100px)");
    const close = () => {
      if (mq.matches) {
        dialog.current?.close();
        setOpen(false);
      }
    };
    mq.addEventListener("change", close);
    return () => mq.removeEventListener("change", close);
  }, [open]);
  function closeMenu(id?: string) {
    dialog.current?.close();
    setOpen(false);
    if (id)
      requestAnimationFrame(() => {
        document.getElementById(id)?.focus({ preventScroll: true });
        document.getElementById(id)?.scrollIntoView();
      });
    else trigger.current?.focus();
  }
  return (
    <>
      <header className="header">
        <div className="header-inner">
          <a
            href="/#inicio"
            className="brand"
            aria-label="Olimpus Cerimonial — início"
          >
            <img
              src={site.logo}
              width="90"
              height="90"
              alt="Olimpus Cerimonial"
            />
          </a>
          <Travel
            sections={onHome ? navigation.map(([id]) => id) : undefined}
            active={active}
          />
          <nav className="desktop-nav" aria-label="Navegação principal">
            {navigation.map(([id, label]) => (
              <a
                key={id}
                href={`/#${id}`}
                aria-current={active === id ? "location" : undefined}
              >
                {label}
              </a>
            ))}
          </nav>
          <a className="account-entry" href="/entrar/">
            Minha área
          </a>
          <a className="header-cta" href="/#contato">
            Planejar meu evento
            <Arrow diagonal />
          </a>
          <button
            ref={trigger}
            className="menu-toggle"
            aria-label="Abrir menu"
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => {
              dialog.current?.showModal();
              setOpen(true);
            }}
          >
            <span />
            <span />
          </button>
          <dialog
            ref={dialog}
            id="mobile-menu"
            className="mobile-menu"
            onCancel={(e) => {
              e.preventDefault();
              closeMenu();
            }}
            onClose={() => setOpen(false)}
            aria-label="Menu principal"
          >
            <div className="menu-top">
              <img
                src={site.logo}
                width="90"
                height="90"
                alt="Olimpus Cerimonial"
              />
              <button className="text-button" onClick={() => closeMenu()}>
                Fechar menu <span aria-hidden="true">×</span>
              </button>
            </div>
            <nav aria-label="Navegação mobile">
              {navigation.map(([id, label]) => (
                <a key={id} href={`/#${id}`} onClick={() => closeMenu(id)}>
                  {label}
                  <Arrow diagonal />
                </a>
              ))}
            </nav>
            <a
              className="text-link"
              href="/entrar/"
              onClick={() => closeMenu()}
            >
              Entrar na minha área
              <Arrow diagonal />
            </a>
            <p>Seu próximo grande momento começa com uma conversa.</p>
          </dialog>
        </div>
      </header>
      <noscript>
        <nav className="no-js-navigation" aria-label="Navegação sem JavaScript">
          {navigation.map(([id, label]) => (
            <a href={`/#${id}`} key={id}>
              {label}
            </a>
          ))}
        </nav>
      </noscript>
    </>
  );
}

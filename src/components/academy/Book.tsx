"use client";
import { useState } from "react";
import { site } from "@/content/site";
export function Book() {
  const [open, setOpen] = useState(false);
  return (
    <button
      type="button"
      className="ac-art"
      aria-pressed={open}
      aria-label={
        open
          ? "Fechar livro 3D Olimpus Cerimonial Cursos"
          : "Abrir livro 3D Olimpus Cerimonial Cursos"
      }
      onClick={() => setOpen(!open)}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        const r = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty(
          "--turn",
          ((e.clientX - r.x) / r.width - 0.5) * 28 + "deg",
        );
        e.currentTarget.style.setProperty(
          "--tilt",
          ((e.clientY - r.y) / r.height - 0.5) * -26 + "deg",
        );
      }}
      onPointerLeave={(e) => {
        e.currentTarget.style.removeProperty("--turn");
        e.currentTarget.style.removeProperty("--tilt");
      }}
    >
      <span className="ac-model" aria-hidden>
        <span className="ac-pages">
          <i />
          <small />
        </span>
        <span className="ac-spine" />
        <span className="ac-edge" />
        <span className="ac-cover ac-inside" />
        <span className="ac-cover ac-front">
          <img alt="" src={site.logo} />
          <span />
        </span>
      </span>
    </button>
  );
}

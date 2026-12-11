"use client";
import type { ReactNode } from "react";
import { Arrow } from "./Icons";
export function PlanLink({
  type,
  children,
  className = "button",
}: {
  type?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <a
      href="#contato"
      className={className}
      onClick={() => {
        if (type)
          window.dispatchEvent(
            new CustomEvent("olimpus:event-type", { detail: type }),
          );
      }}
    >
      {children}
      <Arrow />
    </a>
  );
}

"use client";
import { useEffect, useRef, useState } from "react";
import { site } from "@/content/site";
import { ChatIcon } from "./Icons";
// Show the shortcut only in free space. Inline contact links remain available.
export function FloatingContact() {
  const ref = useRef<HTMLAnchorElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const link = ref.current;
      if (!link) return;
      const r = link.getBoundingClientRect();
      const occupied = [
        ...document.querySelectorAll<HTMLElement>(
          "main h1, main h2, main h3, main p, main a, main button, main input, main select, main textarea, main summary, main img, footer a, footer p",
        ),
      ].some((el) => {
        const style = getComputedStyle(el);
        if (style.visibility === "hidden" || style.display === "none")
          return false;
        return [...el.getClientRects()].some(
          (b) =>
            b.width > 0 &&
            b.bottom > r.top - 8 &&
            b.top < r.bottom + 8 &&
            b.right > r.left - 8 &&
            b.left < r.right + 8,
        );
      });
      setVisible(!occupied && !document.querySelector("dialog[open]"));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    document.addEventListener("focusin", schedule);
    document.addEventListener("focusout", schedule);
    const observer = new ResizeObserver(schedule);
    observer.observe(document.body);
    document.fonts.ready.then(schedule);
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      document.removeEventListener("focusin", schedule);
      document.removeEventListener("focusout", schedule);
    };
  }, []);
  return (
    <a
      ref={ref}
      className="floating-contact"
      style={{ visibility: visible ? "visible" : "hidden" }}
      href={site.links.whatsapp}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Falar com a Olimpus no WhatsApp"
    >
      <ChatIcon />
    </a>
  );
}

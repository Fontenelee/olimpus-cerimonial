"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { sitePath } from "@/lib/cms-path";

type Point = { id: string; view: string; step: number };
type HistoryList = {
  currentEntry?: { index: number };
  entries: () => { index: number; url?: string }[];
};
function adjacent(direction: number) {
  const nav = (window as Window & { navigation?: HistoryList }).navigation;
  if (!nav?.currentEntry)
    return (
      direction < 0 &&
      !!document.referrer &&
      new URL(document.referrer).origin === location.origin
    );
  const item = nav
    .entries()
    .find((x) => x.index === nav.currentEntry!.index + direction);
  if (!item?.url) return false;
  const url = new URL(item.url);
  const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
  return (
    url.origin === location.origin &&
    (!base || url.pathname === base || url.pathname.startsWith(base + "/")) &&
    !url.pathname.includes("/api/") &&
    !url.pathname.includes("redefinir-senha")
  );
}
type Props = {
  view?: string;
  restore?: (view: string) => void;
  guard?: () => boolean;
  busy?: boolean;
  fallback?: string;
  next?: () => void;
  previous?: () => void;
  sections?: readonly string[];
  active?: string;
  isolated?: boolean;
  backLabel?: string;
};
export function Travel({
  view,
  restore,
  guard,
  busy,
  fallback,
  next,
  previous,
  sections,
  active,
  isolated,
  backLabel,
}: Props) {
  const [arrows, setArrows] = useState([false, false]);
  const restoring = useRef(false);
  const current = useRef<Point | null>(null),
    last = useRef(0),
    ignore = useRef(false),
    approved = useRef(false);
  const props = useRef({ restore, guard, busy });
  useLayoutEffect(() => {
    props.current = { restore, guard, busy };
  });
  function refresh() {
    setArrows([
      adjacent(-1) || !!current.current?.step,
      adjacent(1) || (current.current?.step ?? 0) < last.current,
    ]);
  }
  function remember(p: Point) {
    try {
      sessionStorage.setItem("ol-scroll-" + p.id, String(window.scrollY));
    } catch {}
  }
  function open(p: Point) {
    current.current = p;
    last.current = Math.max(last.current, p.step);
    let y = 0;
    try {
      y = Number(sessionStorage.getItem("ol-scroll-" + p.id) || 0);
    } catch {}
    restoring.current = true;
    props.current.restore?.(p.view);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (current.current?.id !== p.id) return;
        window.scrollTo({ top: y, behavior: "instant" });
        restoring.current = false;
      }),
    );
  }
  useLayoutEffect(() => {
    if (isolated || view === undefined) return;
    const point = current.current;
    if (!point) {
      const initial = history.state?.olPoint;
      if (initial && typeof initial.view === "string") {
        open(initial);
        refresh();
        return;
      }
    } else if (point.view === view) return;
    const fresh = {
      id: crypto.randomUUID(),
      view,
      step: point ? point.step + 1 : 0,
    };
    if (point) history.pushState({ ...history.state, olPoint: fresh }, "");
    else history.replaceState({ ...history.state, olPoint: fresh }, "");
    restoring.current = false;
    current.current = fresh;
    last.current = fresh.step;
    remember(fresh);
    window.dispatchEvent(new Event("ol-view"));
    refresh();
  }, [view, isolated]);
  useEffect(() => {
    if (isolated) return;
    const scroll = () => {
      if (current.current && !restoring.current) remember(current.current);
    };
    const pop = (e: PopStateEvent) => {
      const target = e.state?.olPoint;
      if (!target || !current.current) {
        refresh();
        return;
      }
      if (target.id === current.current.id) {
        ignore.current = false;
        refresh();
        return;
      }
      if (ignore.current) {
        ignore.current = false;
        refresh();
        return;
      }
      if (
        !approved.current &&
        (props.current.busy || props.current.guard?.() === false)
      ) {
        ignore.current = true;
        history.go(current.current.step - target.step);
        return;
      }
      approved.current = false;
      open(target);
      refresh();
    };
    refresh();
    window.addEventListener("popstate", pop);
    window.addEventListener("ol-view", refresh);
    window.addEventListener("hashchange", refresh);
    window.addEventListener("pageshow", refresh);
    window.addEventListener("scroll", scroll, { passive: true });
    return () => {
      window.removeEventListener("popstate", pop);
      window.removeEventListener("ol-view", refresh);
      window.removeEventListener("hashchange", refresh);
      window.removeEventListener("pageshow", refresh);
      window.removeEventListener("scroll", scroll);
    };
  }, [isolated]);
  const at = sections?.indexOf(active || "") ?? -1;
  return (
    <span
      className="ol-travel"
      role="group"
      aria-label="Histórico de navegação"
    >
      {[-1, 1].map((dir, i) => {
        const go = i ? next : previous;
        const section = at >= 0 ? sections?.[at + dir] : undefined;
        const back =
          i === 0 && (fallback || (!sections ? sitePath("/") : undefined));
        const native =
          !isolated &&
          arrows[i] &&
          !(!i && (backLabel || previous) && !history.state?.olPoint?.step);
        const label = i ? "Avançar" : "Voltar";
        return (
          <button
            key={dir}
            type="button"
            aria-label={(!i && backLabel) || label + " no histórico"}
            title={label}
            disabled={busy || !(native || go || section || back)}
            onClick={() => {
              if (guard?.() === false) return;
              if (native) {
                approved.current = true;
                history.go(dir);
                return;
              }
              if (go) {
                go();
                return;
              }
              if (section) {
                location.hash = section;
                return;
              }
              if (back) location.assign(back);
            }}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d={i ? "M4 12h16m-7-7 7 7-7 7" : "M20 12H4m7-7-7 7 7 7"} />
            </svg>
          </button>
        );
      })}
    </span>
  );
}

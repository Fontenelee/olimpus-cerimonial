"use client";
import dynamic from "next/dynamic";
import { Component, useEffect, useState, type ReactNode } from "react";
const Scene = dynamic(() => import("./ColumnScene"), { ssr: false });
class SceneBoundary extends Component<
  { children: ReactNode; onFailure: () => void },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFailure();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
export function Column() {
  const [enabled, setEnabled] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const mq = matchMedia(
      "(min-width: 1100px) and (prefers-reduced-motion: no-preference)",
    );
    const connection = (
      navigator as Navigator & { connection?: { saveData?: boolean } }
    ).connection;
    const start = () => {
      if (!mq.matches || connection?.saveData) {
        setEnabled(false);
        return;
      }
      try {
        const canvas = document.createElement("canvas");
        const gl = canvas.getContext("webgl2");
        if (gl) {
          gl.getExtension("WEBGL_lose_context")?.loseContext();
          setEnabled(true);
        }
      } catch {
        setEnabled(false);
      }
    };
    const timer = setTimeout(start, 1800);
    mq.addEventListener("change", start);
    return () => {
      clearTimeout(timer);
      mq.removeEventListener("change", start);
    };
  }, []);
  return (
    <div className="column-art" aria-hidden="true">
      <img
        className={
          enabled && !failed
            ? "column-fallback hidden-fallback"
            : "column-fallback"
        }
        src="/images/column-static.webp"
        width="300"
        height="360"
        alt=""
      />
      {enabled && !failed && (
        <SceneBoundary onFailure={() => setFailed(true)}>
          <Scene onFailure={() => setFailed(true)} />
        </SceneBoundary>
      )}
    </div>
  );
}

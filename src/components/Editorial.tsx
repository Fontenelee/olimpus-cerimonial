import type { ReactNode } from "react";
export function Editorial({
  id,
  image,
  children,
  reverse = false,
  className = "",
}: {
  id: string;
  image: ReactNode;
  children: ReactNode;
  reverse?: boolean;
  className?: string;
}) {
  return (
    <section
      id={id}
      tabIndex={-1}
      className={`editorial section ${reverse ? "editorial-reverse" : ""} ${className}`}
    >
      <div className="container editorial-grid">
        <div className="editorial-media">{image}</div>
        <div className="editorial-copy">{children}</div>
      </div>
    </section>
  );
}

import { photos } from "@/content/site";
export function Photo({
  photo,
  priority = false,
  sizes = "(max-width: 767px) 90vw, 45vw",
  className = "",
}: {
  photo: keyof typeof photos;
  priority?: boolean;
  sizes?: string;
  className?: string;
}) {
  const p = photos[photo];
  const widths = photo === "toast" ? [360, 624] : [480, 800, 1200];
  return (
    <img
      className={className}
      src={p.src || `/images/${p.name}-${widths[1]}.webp`}
      srcSet={p.src ? undefined : widths.map((w) => `/images/${p.name}-${w}.webp ${w}w`).join(", ")}
      sizes={sizes}
      width={p.width}
      height={p.height}
      alt={p.alt}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      decoding="async"
      style={{ objectPosition: p.focal }}
    />
  );
}

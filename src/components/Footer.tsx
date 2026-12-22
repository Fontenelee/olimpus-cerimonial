import { site, content } from "@/content/site";
import { Arrow } from "./Icons";
import { FloatingContact } from "./FloatingContact";
export function Footer() {
  return (
    <>
      <footer className="footer">
        <div className="container">
          <div className="footer-main">
            <a href="/#inicio" className="footer-brand">
              <img
                src={site.logo}
                width="125"
                height="125"
                alt="Olimpus Cerimonial — início"
              />
            </a>
            <p>
              {site.footerLine1}
              <br />
              <span>{site.footerLine2}</span>
            </p>
            <div>
              <a
                href={site.links.instagram}
                target="_blank"
                rel="noopener noreferrer"
              >
                Instagram
                <Arrow diagonal />
              </a>
              <a
                href={site.links.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
              >
                WhatsApp
                <Arrow diagonal />
              </a>
            </div>
          </div>
          {(site.phone || site.email) && (
            <div className="footer-contact-details">
              {site.phone && (
                <a href={"tel:" + site.phone.replace(/[^+0-9]/g, "")}>
                  {site.phone}
                </a>
              )}
              {site.email && <a href={"mailto:" + site.email}>{site.email}</a>}
            </div>
          )}
          <div className="footer-bottom">
            <span>
              {site.name} · {site.city}
            </span>
            <nav aria-label="Links complementares">
              <a href="/#como-funciona">Como funciona</a>
              <a href="/#perguntas-frequentes">Dúvidas frequentes</a>
              <a href="/privacidade/">Privacidade</a>
              <a
                href={
                  process.env.NEXT_PUBLIC_STATIC_EXPORT === "1"
                    ? "/cursos-demonstracao/"
                    : "/area/cursos/"
                }
              >
                {process.env.NEXT_PUBLIC_STATIC_EXPORT === "1"
                  ? "Cursos · demonstração"
                  : "Cursos"}
              </a>
              {content.pages
                .filter((p) => p.published)
                .map((p) => (
                  <a key={p.id} href={`/paginas/${p.slug}/`}>
                    {p.title}
                  </a>
                ))}
              <a href="/admin/">Administrar site</a>
            </nav>
            <span>Feito para celebrar.</span>
          </div>
        </div>
      </footer>
      <FloatingContact />
    </>
  );
}

import { site } from "@/content/site";
import { Arrow } from "./Icons";
import { FloatingContact } from "./FloatingContact";
export function Footer() {
  return (
    <>
      <footer className="footer">
        <div className="container">
          <div className="footer-main">
            <a href="#inicio" className="footer-brand">
              <img
                src="/brand/olimpus-logo-transparent.webp"
                width="125"
                height="125"
                alt="Olimpus Cerimonial — início"
              />
            </a>
            <p>
              Presença nos detalhes.
              <br />
              <span>Leveza para viver.</span>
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
          <div className="footer-bottom">
            <span>Olimpus Cerimonial · Brasília</span>
            <nav aria-label="Links complementares">
              <a href="#como-funciona">Como funciona</a>
              <a href="#perguntas-frequentes">Dúvidas frequentes</a>
              <a href="/privacidade/">Privacidade</a>
            </nav>
            <span>Feito para celebrar.</span>
          </div>
        </div>
      </footer>
      <FloatingContact />
    </>
  );
}

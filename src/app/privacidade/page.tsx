import { Travel } from "@/components/Travel";
import type { Metadata } from "next";
import { content, site } from "@/content/site";
export const metadata: Metadata = {
  title: `Privacidade | ${site.name}`,
  alternates: { canonical: "/privacidade/" },
};
export default function Privacy() {
  return (
    <main className="privacy-page container">
      <Travel />
      <a className="text-link" href="/">
        Voltar ao site
      </a>
      {content.privacy.map((block, i) =>
        block.kind === "h1" ? (
          <h1 key={i}>{block.text}</h1>
        ) : block.kind === "h2" ? (
          <h2 key={i}>{block.text}</h2>
        ) : (
          <p key={i}>{block.text}</p>
        ),
      )}
      <a href={site.links.whatsapp} target="_blank" rel="noopener noreferrer">
        WhatsApp oficial da Olimpus
      </a>
    </main>
  );
}

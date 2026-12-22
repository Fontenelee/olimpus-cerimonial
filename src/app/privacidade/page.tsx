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
      <h2>Perfil do casal</h2>
      <p>
        O segundo nome, as fotos e a história do casal são opcionais e ficam
        disponíveis apenas na sua conta. Use fotos com autorização das pessoas
        retratadas. Você pode substituir ou remover as imagens no perfil. Os
        dados do evento também aparecem na conversa privada com a equipe da
        Olimpus.
      </p>
      <a href={site.links.whatsapp} target="_blank" rel="noopener noreferrer">
        WhatsApp oficial da Olimpus
      </a>
    </main>
  );
}

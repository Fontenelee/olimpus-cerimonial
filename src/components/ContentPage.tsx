import { notFound } from "next/navigation";
import { content, site } from "@/content/site";
import { sitePath } from "@/lib/cms-path";
import { Header } from "./Header";
import { Footer } from "./Footer";
export function pageMetadata(slug: string) {
  const page = content.pages.find((p) => p.slug === slug && p.published);
  return page
    ? {
        title: `${page.title} | ${site.name}`,
        description: page.description,
        alternates: { canonical: sitePath(`/paginas/${page.slug}/`) },
      }
    : {};
}
export function ContentPage({ slug }: { slug: string }) {
  const page = content.pages.find((p) => p.slug === slug && p.published);
  if (!page) notFound();
  return (
    <>
      <Header />
      <main className="content-page">
        <a href={sitePath("/")} className="text-link">
          Voltar ao início
        </a>
        <h1>{page.title}</h1>
        {page.description && (
          <p className="content-description">{page.description}</p>
        )}
        {page.image && (
          <img
            src={sitePath(page.image)}
            alt={page.imageAlt}
            width="1200"
            height="800"
          />
        )}
        {page.body.split(/\n\s*\n/).map((paragraph, i) => (
          <p key={i}>{paragraph}</p>
        ))}
      </main>
      <Footer />
    </>
  );
}

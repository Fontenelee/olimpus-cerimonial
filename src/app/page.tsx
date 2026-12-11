import { Header } from "@/components/Header";
import { Editorial } from "@/components/Editorial";
import { Photo } from "@/components/Photo";
import { PlanLink } from "@/components/PlanLink";
import { Services } from "@/components/Services";
import { Column } from "@/components/Column";
import { Briefing } from "@/components/Briefing";
import { Footer } from "@/components/Footer";
import { Arrow } from "@/components/Icons";
import { site } from "@/content/site";
export default function Home() {
  const schema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: site.name,
    description: "Assessoria e cerimonial de eventos em Brasília",
    sameAs: [site.links.instagram],
    ...(site.domain ? { url: site.domain } : {}),
  };
  return (
    <>
      <a className="skip-link" href="#conteudo">
        Pular para o conteúdo
      </a>
      <Header />
      <main id="conteudo">
        <section id="inicio" tabIndex={-1} className="hero">
          <div className="container hero-grid">
            <div className="hero-copy">
              <p className="hero-label">{site.hero.label}</p>
              <h1>
                {site.hero.title.replace("à altura.", "")}
                <em>à altura.</em>
              </h1>
              <p className="hero-description">{site.hero.description}</p>
              <div className="hero-actions-wrap">
                <img
                  className="mobile-column"
                  src="/images/column-static.webp"
                  width="80"
                  height="96"
                  alt=""
                  aria-hidden="true"
                />
                <div className="hero-actions">
                  <PlanLink>Planejar meu evento</PlanLink>
                  <a className="text-link" href="#eventos">
                    Conhecer nossos eventos
                    <Arrow diagonal />
                  </a>
                </div>
              </div>
              <div className="hero-footnote">
                <span className="fine-line" />
                <span>
                  Você vive o momento.
                  <br />
                  Nós cuidamos dos detalhes.
                </span>
              </div>
            </div>
            <figure className="hero-photo">
              <Photo
                photo="ceremony"
                priority
                sizes="(max-width: 767px) 90vw, 43vw"
              />
              <figcaption>
                <span>Histórias que merecem ser vividas.</span>
                <span>Gustavo &amp; Rafa</span>
              </figcaption>
            </figure>
            <Column />
          </div>
          <div className="container hero-bottom">
            <span>ASSESSORIA &amp; CERIMONIAL</span>
            <a href="#quem-somos">
              Conheça a Olimpus
              <svg
                width="16"
                height="20"
                viewBox="0 0 20 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
                aria-hidden="true"
              >
                <path d="M10 3v17m-6-6 6 6 6-6" />
              </svg>
            </a>
          </div>
        </section>
        <Editorial
          id="quem-somos"
          className="about-section"
          image={
            <figure className="about-image">
              <Photo photo="toast" sizes="(max-width: 767px) 80vw, 390px" />
              <figcaption>O cuidado está nos detalhes.</figcaption>
              <span className="frame-corner corner-top" aria-hidden="true" />
              <span className="frame-corner corner-bottom" aria-hidden="true" />
            </figure>
          }
        >
          <h2>{site.about.title}</h2>
          <p>{site.about.description}</p>
          <p>{site.about.person}</p>
          <PlanLink className="text-link">Vamos nos conhecer</PlanLink>
        </Editorial>
        <Editorial
          id="eventos"
          reverse
          className="events-section"
          image={
            <figure className="event-gallery">
              <div className="diptych">
                <Photo photo="ceremony" sizes="(max-width:767px) 44vw, 25vw" />
                <Photo photo="car" sizes="(max-width:767px) 44vw, 25vw" />
              </div>
              <figcaption>
                <span>Um casamento. Diferentes instantes.</span>
                <span>
                  Fotografia:{" "}
                  <a
                    href="https://www.instagram.com/fotosrapha_/"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    @fotosrapha_
                  </a>
                </span>
              </figcaption>
            </figure>
          }
        >
          <span className="section-caption">Eventos</span>
          <h2>
            O que fica é<br />
            <em>o que se vive.</em>
          </h2>
          <h3 className="event-name">Gustavo &amp; Rafa</h3>
          <p>
            O encontro no altar, o abraço, a celebração. Dois registros de uma
            mesma história, com toda a emoção de um dia que pertence a eles.
          </p>
          <PlanLink className="text-link">
            Quero conversar sobre meu evento
          </PlanLink>
        </Editorial>
        <div className="wedding-wrap">
          <Editorial
            id="casamentos"
            reverse
            className="wedding-section"
            image={
              <figure className="wedding-image">
                <Photo photo="car" sizes="(max-width:767px) 90vw, 40vw" />
                <figcaption>
                  Gustavo &amp; Rafa · Fotografia: @fotosrapha_
                </figcaption>
              </figure>
            }
          >
            <h2>{site.wedding.title}</h2>
            <p>{site.wedding.description}</p>
            <p className="serif-note">
              Você já começou a organizar
              <br />
              ou está dando o primeiro passo?
            </p>
            <PlanLink type="Casamento" className="text-link">
              Conversar sobre meu casamento
            </PlanLink>
          </Editorial>
          <Services />
        </div>
        {site.graduation.enabled && (
          <Editorial
            id="formaturas"
            className="graduation-section"
            image={
              site.graduation.photo ? (
                <img
                  src={site.graduation.photo}
                  alt="Celebração de formatura da Olimpus Cerimonial"
                  width="800"
                  height="800"
                />
              ) : (
                <div
                  className="graduation-art"
                  aria-label="Composição editorial sobre a conquista de uma turma"
                >
                  <span className="grad-orbit orbit-one" aria-hidden="true" />
                  <span className="grad-orbit orbit-two" aria-hidden="true" />
                  <div>
                    <span>UM CICLO SE COMPLETA.</span>
                    <p>
                      O próximo
                      <br />
                      capítulo é <em>seu.</em>
                    </p>
                    <span>UMA CONQUISTA SE CELEBRA.</span>
                  </div>
                  <span className="grad-line" aria-hidden="true" />
                </div>
              )
            }
          >
            <span className="section-caption">Formaturas</span>
            <h2>{site.graduation.title}</h2>
            <p>{site.graduation.description}</p>
            <p className="consult-note">{site.graduation.note}</p>
            <PlanLink type="Formatura" className="text-link">
              Planejar nossa formatura
            </PlanLink>
          </Editorial>
        )}
        <section id="como-funciona" tabIndex={-1} className="process section">
          <div className="container">
            <div className="section-intro">
              <h2>
                O primeiro passo
                <br />é uma boa conversa.
              </h2>
              <p>
                Escutar, entender e organizar.
                <br />É assim que começamos.
              </p>
            </div>
            <ol className="process-steps">
              {site.steps.map((s, i) => (
                <li key={s.title}>
                  <span className="step-number">0{i + 1}</span>
                  <h3>{s.title}</h3>
                  <p>{s.description}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
        <section
          id="perguntas-frequentes"
          tabIndex={-1}
          className="faq section"
        >
          <div className="container faq-layout">
            <div>
              <h2>
                Antes de
                <br />
                começarmos.
              </h2>
              <p>
                Algumas respostas para
                <br />
                dar o próximo passo.
              </p>
            </div>
            <div className="faq-list">
              {site.faq.map((f) => (
                <details key={f.question}>
                  <summary>
                    {f.question}
                    <span className="faq-plus" aria-hidden="true" />
                  </summary>
                  <p>{f.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
        <Briefing />
      </main>
      <Footer />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(schema).replace(/</g, "\\u003c"),
        }}
      />
    </>
  );
}

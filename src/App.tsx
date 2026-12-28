import { lazy, Suspense, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import CookiePreferences from "./pingo/CookiePreferences";
import { contactClick, whatsappUrl } from "./contact";
import { projects } from "./projects";

// The analytics experiment only exists in the local workspace. A clean checkout
// must also type-check and build without that private preview module.
const loadPreview = import.meta.env.DEV && ["localhost", "127.0.0.1"].includes(location.hostname)
  ? import.meta.glob<{ AnalyticsPreview: React.ComponentType }>("./AnalyticsPreview.tsx")["./AnalyticsPreview.tsx"]
  : undefined;
const AnalyticsPreview = loadPreview
  ? lazy(() => loadPreview().then(module => ({ default: module.AnalyticsPreview })))
  : null;

const socialLinks = [
  {
    name: "Facebook",
    url: "https://www.facebook.com/inovawebdesigns",
    icon: <path fill="currentColor" d="M14 21v-8h3l.5-3H14V8.2c0-.9.3-1.2 1.3-1.2H18V4h-2.4C12.6 4 11 5.7 11 8.4V10H8v3h3v8z" />,
  },
  {
    name: "Instagram",
    url: "https://www.instagram.com/inovawebdesigns/",
    icon: (
      <>
        <rect x="3.5" y="3.5" width="17" height="17" rx="4.5" stroke="currentColor" strokeWidth="1.8" />
        <circle cx="12" cy="12" r="3.5" stroke="currentColor" strokeWidth="1.8" />
        <circle cx="17" cy="7" r="1" fill="currentColor" />
      </>
    ),
  },
  {
    name: "WhatsApp",
    url: whatsappUrl,
    icon: (
      <>
        <path d="M20.5 11.7a8.5 8.5 0 0 1-12.6 7.5l-4.4 1.3 1.3-4.3a8.5 8.5 0 1 1 15.7-4.5Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
        <path fill="currentColor" d="M8.9 7.5c.3-.1.6 0 .7.3l1 2c.1.3 0 .5-.2.7l-.6.6c.6 1 1.6 1.9 2.7 2.4l.6-.7c.2-.2.4-.3.7-.1l1.9.9c.3.1.4.4.4.7-.1 1-.9 1.6-1.9 1.6-2.1 0-5.1-2.4-6.2-4.4-.8-1.4-1-3.4.9-4Z" />
      </>
    ),
  },
];

const solutions = [
  { name: "Orçamento personalizado", placement: "footer_quote", url: whatsappUrl },
  { name: "Preciso de um sistema", placement: "footer_system", url: "https://wa.link/el5knl" },
  { name: "Google Meu Negócio", placement: "footer_business", url: "https://wa.link/sol35r" },
];

const faqs = [
  {
    question: "O que preciso ter em mãos para começar?",
    answer: "Conte o que você precisa e o que espera do site. Se já tiver logo, textos ou fotos, pode mandar junto. Referências de sites de que você gosta também ajudam.",
  },
  {
    question: "Preciso já ter domínio e hospedagem?",
    answer: "Podemos conversar sobre o projeto antes de você contratar domínio e hospedagem. Se já usa algum serviço, diga qual para avaliarmos o que pode ser aproveitado.",
  },
  {
    question: "Como vocês definem o prazo e o valor do projeto?",
    answer: "O prazo e o valor dependem das páginas, dos recursos e do conteúdo que já está pronto. A gente conversa sobre esses pontos antes de preparar o orçamento.",
  },
  {
    question: "Como vocês deixam o site mais rápido no celular?",
    answer: "No site da InovaWeb, trocamos capturas de páginas inteiras por prévias em WebP e adiamos o carregamento das imagens fora da tela. Em três testes de laboratório por versão no Lighthouse, a mediana dos dados transferidos na abertura caiu de 4,48 MB para 251 kB. O tempo para exibir o maior elemento visível caiu de 7,97 para 2,41 segundos. O tempo real varia conforme a conexão e o aparelho.",
  },
];

const heroProjects = projects.filter((project) => project.heroImage);

function ArrowUpRight({ size = 18 }: { size?: number }) {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      height={size}
      viewBox="0 0 24 24"
      width={size}
    >
      <path
        d="M7 17 17 7M8 7h9v9"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
      />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <path
        d="m7 12 3.2 3.2L17.5 8"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2.2"
      />
    </svg>
  );
}

function SocialLinks({ placement }: { placement: "hero_social" | "footer_social" }) {
  return (
    <ul className="social-links" aria-label="Redes sociais e WhatsApp da InovaWeb">
      {socialLinks.map(({ name, url, icon }) => (
        <li key={name}>
          <a href={url} onClick={url === whatsappUrl ? contactClick(placement) : undefined} target="_blank" rel="noreferrer" aria-label={`${name} da InovaWeb`}>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
              {icon}
            </svg>
          </a>
        </li>
      ))}
    </ul>
  );
}

function FaqItem({ question, answer }: { question: string; answer: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const answerId = useId();

  return (
    <div className="faq-item">
      <button
        className="faq-question"
        type="button"
        aria-expanded={isOpen}
        aria-controls={answerId}
        onClick={() => setIsOpen((open) => !open)}
      >
        {question}
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" width="20" height="20">
          <path d="m6 9 6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <div className="faq-answer" id={answerId} aria-hidden={!isOpen}>
        <div><p>{answer}</p></div>
      </div>
    </div>
  );
}

function ServiceIcon({ type }: { type: "site" | "landing" | "system" }) {
  if (type === "site") {
    return (
      <svg aria-hidden="true" fill="none" viewBox="0 0 32 32">
        <rect height="21" rx="3" stroke="currentColor" strokeWidth="1.8" width="26" x="3" y="5.5" />
        <path d="M3 11h26M8 8.3h.1M12 8.3h.1" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
        <path d="M8 16h8M8 20h13" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
      </svg>
    );
  }
  if (type === "landing") {
    return (
      <svg aria-hidden="true" fill="none" viewBox="0 0 32 32">
        <rect height="24" rx="3" stroke="currentColor" strokeWidth="1.8" width="20" x="6" y="4" />
        <path d="M10 9h12M10 13h8M10 18h12M10 22h7" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
        <circle cx="23.5" cy="23.5" fill="currentColor" r="5.5" />
        <path d="m21.5 23.5 1.4 1.4 2.6-3" stroke="white" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.4" />
      </svg>
    );
  }
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 32 32">
      <rect height="10" rx="2.5" stroke="currentColor" strokeWidth="1.8" width="10" x="3.5" y="4" />
      <rect height="10" rx="2.5" stroke="currentColor" strokeWidth="1.8" width="10" x="18.5" y="4" />
      <rect height="10" rx="2.5" stroke="currentColor" strokeWidth="1.8" width="10" x="3.5" y="19" />
      <path d="M18.5 24h10M23.5 19v10" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
    </svg>
  );
}

function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const [hasScrolled, setHasScrolled] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const spotlightRef = useRef<HTMLDivElement>(null);

  // The 404 links back to a section rendered by React, before the mascot loads.
  useLayoutEffect(() => {
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "instant" });
  }, []);

  useEffect(() => {
    const updateVisibility = () => {
      setHasScrolled(window.scrollY > 24);
      setShowBackToTop(window.scrollY >= window.innerHeight);
    };

    updateVisibility();
    window.addEventListener("scroll", updateVisibility, { passive: true });
    window.addEventListener("resize", updateVisibility);

    return () => {
      window.removeEventListener("scroll", updateVisibility);
      window.removeEventListener("resize", updateVisibility);
    };
  }, []);

  useEffect(() => {
    if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const pending = new Set<Element>();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.remove("reveal-pending");
        entry.target.classList.add("is-revealing");
        pending.delete(entry.target);
        observer.unobserve(entry.target);
      }
    }, { rootMargin: "0px 0px -40px" });

    for (const element of document.querySelectorAll("[data-reveal]")) {
      if (element.getBoundingClientRect().top < window.innerHeight) continue;
      element.classList.add("reveal-pending");
      pending.add(element);
      observer.observe(element);
    }

    return () => {
      observer.disconnect();
      for (const element of pending) element.classList.remove("reveal-pending");
    };
  }, []);

  useEffect(() => {
    const spotlight = spotlightRef.current;
    if (!spotlight) return;

    const pointerMotion = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    const hideSpotlight = () => spotlight.classList.remove("is-active");
    const moveSpotlight = (event: PointerEvent) => {
      if (!pointerMotion.matches || event.pointerType !== "mouse") {
        hideSpotlight();
        return;
      }

      spotlight.style.setProperty("--cursor-x", `${event.clientX}px`);
      spotlight.style.setProperty("--cursor-y", `${event.clientY}px`);
      spotlight.classList.add("is-active");
    };

    window.addEventListener("pointermove", moveSpotlight, { passive: true });
    document.documentElement.addEventListener("pointerleave", hideSpotlight);
    window.addEventListener("blur", hideSpotlight);

    return () => {
      window.removeEventListener("pointermove", moveSpotlight);
      document.documentElement.removeEventListener("pointerleave", hideSpotlight);
      window.removeEventListener("blur", hideSpotlight);
    };
  }, []);

  return (
    <>
      <a className="skip-link" href="#inicio">Pular para o conteúdo</a>
      <div className="cursor-spotlight" ref={spotlightRef} aria-hidden="true" />
      <header
        className={`site-header${hasScrolled ? " is-scrolled" : ""}`}
        onKeyDown={(event) => {
          if (event.key === "Escape" && menuOpen) {
            setMenuOpen(false);
            menuButton.current?.focus();
          }
        }}
        onBlur={(event) => {
          if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setMenuOpen(false);
        }}
      >
        <div className="container nav-wrap">
          <a aria-label="InovaWeb Designs, início" className="brand" href="#inicio" onClick={() => setMenuOpen(false)}>
            <img alt="InovaWeb Designs" src="/assets/inovaweb-logo.png" />
          </a>

          <button
            ref={menuButton}
            aria-controls="site-navigation"
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "Fechar menu" : "Abrir menu"}
            className={`menu-toggle ${menuOpen ? "is-open" : ""}`}
            onClick={() => setMenuOpen(!menuOpen)}
            type="button"
          >
            <span />
            <span />
          </button>

          <nav id="site-navigation" aria-label="Navegação principal" className={menuOpen ? "is-open" : ""}>
            <a href="#sobre" onClick={() => setMenuOpen(false)}>Sobre</a>
            <a href="#servicos" onClick={() => setMenuOpen(false)}>Serviços</a>
            <a href="#projetos" onClick={() => setMenuOpen(false)}>Projetos</a>
            <a href="#processo" onClick={() => setMenuOpen(false)}>Processo</a>
          </nav>

          <a className="button button-small desktop-cta" href={whatsappUrl} onClick={contactClick("header")} rel="noreferrer" target="_blank">
            Fale com a gente
            <ArrowUpRight size={16} />
          </a>
        </div>
      </header>

      <main id="inicio" tabIndex={-1}>
      <section className="hero">
        <div className="hero-glow hero-glow-one" />
        <div className="hero-glow hero-glow-two" />
        <div className="container hero-grid">
          <div className="hero-copy">
            <div className="eyebrow eyebrow-light">
              <span />
              Estratégia, design e tecnologia
            </div>
            <h1>
              Criamos sites
              <span> para o seu negócio.</span>
            </h1>
            <p>
              Também desenvolvemos páginas de campanha e sistemas web para divulgar
              ofertas e organizar tarefas da sua equipe.
            </p>
            <div className="hero-actions">
              <a className="button button-primary" href={whatsappUrl} onClick={contactClick("hero")} rel="noreferrer" target="_blank">
                Falar pelo WhatsApp
                <ArrowUpRight />
              </a>
              <a className="text-link" href="#projetos">
                Ver nossos projetos
                <span>↓</span>
              </a>
            </div>
          </div>

          <div className="hero-visual" role="group" aria-label="Projetos em destaque">
            {heroProjects.map((project, index) => (
              <div className={`hero-browser hero-browser-${index === 0 ? "main" : "small"}`} key={project.name}>
                <div className="hero-browser-bar" aria-hidden="true">
                  <i /><i /><i />
                  <span>{project.url?.replace("https://", "")}</span>
                </div>
                <picture className="contents">
                  {project.mobileImage && <source media="(max-width: 640px)" srcSet={project.mobileImage} />}
                  <img
                    src={project.heroImage ?? project.image}
                    alt={`Captura do site de ${project.name}`}
                    fetchPriority={index === 0 ? "high" : "low"}
                  />
                </picture>
              </div>
            ))}
          </div>
        </div>
        <div className="container hero-socials">
          <p>Acompanhe a InovaWeb</p>
          <SocialLinks placement="hero_social" />
        </div>
      </section>

      <section className="section services" id="servicos">
        <div className="container">
          <div className="section-heading split-heading" data-reveal>
            <div>
              <div className="eyebrow"><span /> Nossos serviços</div>
              <h2>Do site institucional<br /><em>ao sistema sob medida.</em></h2>
            </div>
            <p>
              Apresente sua empresa, divulgue uma campanha ou organize tarefas da equipe
              com um projeto pensado para esse objetivo.
            </p>
          </div>

          <div className="service-grid">
            <article className="service-card" data-reveal>
              <div className="service-number">01</div>
              <div className="service-icon"><ServiceIcon type="site" /></div>
              <h3>Sites profissionais</h3>
              <p>Mostre seus serviços e facilite o contato com um site que funciona bem no celular.</p>
              <a href={whatsappUrl} onClick={contactClick("service_site")} rel="noreferrer" target="_blank">Quero um site <ArrowUpRight size={16} /></a>
            </article>
            <article className="service-card featured" data-reveal>
              <div className="service-number">02</div>
              <div className="service-icon"><ServiceIcon type="landing" /></div>
              <h3>Landing pages</h3>
              <p>Divulgue campanhas e lançamentos em páginas que facilitam o cadastro ou o pedido de orçamento.</p>
              <a href={whatsappUrl} onClick={contactClick("service_landing")} rel="noreferrer" target="_blank">Quero uma landing page <ArrowUpRight size={16} /></a>
            </article>
            <article className="service-card" data-reveal>
              <div className="service-number">03</div>
              <div className="service-icon"><ServiceIcon type="system" /></div>
              <h3>Sistemas web</h3>
              <p>Automatize tarefas e reúna as informações da sua equipe em um sistema feito para a sua rotina.</p>
              <a href={whatsappUrl} onClick={contactClick("service_system")} rel="noreferrer" target="_blank">Quero um sistema <ArrowUpRight size={16} /></a>
            </article>
          </div>
        </div>
      </section>

      <section className="section about" id="sobre">
        <div className="container about-grid" data-reveal>
          <div className="about-visual">
            <div className="about-panel">
              <div className="panel-label">NOSSOS CRITÉRIOS</div>
              <div className="principle principle-one"><span>01</span><strong>Texto fácil de entender</strong></div>
              <div className="principle principle-two"><span>02</span><strong>Design fácil de usar</strong></div>
              <div className="principle principle-three"><span>03</span><strong>Objetivos bem definidos</strong></div>
              <div className="panel-shape" />
            </div>
            <div className="experience-badge">
              <strong>4</strong>
              <span>etapas até o<br />lançamento</span>
            </div>
          </div>
          <div className="about-copy">
            <div className="eyebrow"><span /> Sobre a InovaWeb</div>
            <h2>O projeto começa<br /><em>pelo seu negócio.</em></h2>
            <p className="about-lead">
              Antes de desenhar o site, entendemos seu negócio
              e o que seus clientes precisam encontrar.
            </p>
            <p>
              A partir dessa conversa, organizamos o conteúdo e escolhemos os recursos do site.
              Você sabe o que vamos construir e por que cada parte está ali.
            </p>
            <div className="about-points">
              <div><CheckIcon /><span><strong>Contato com a equipe</strong>Você acompanha cada etapa do projeto.</span></div>
              <div><CheckIcon /><span><strong>Projeto sob medida</strong>O conteúdo e os recursos seguem as necessidades da sua empresa.</span></div>
            </div>
            <a className="button button-primary" href={whatsappUrl} onClick={contactClick("about")} rel="noreferrer" target="_blank">
              Fale sobre sua ideia
              <ArrowUpRight />
            </a>
          </div>
        </div>
      </section>

      <section className="section projects" id="projetos">
        <div className="container">
          <div className="section-heading projects-heading" data-reveal>
            <div>
              <div className="eyebrow eyebrow-light"><span /> Projetos selecionados</div>
              <h2>Sites que criamos<br /><em>para nossos clientes.</em></h2>
            </div>
            <a className="button button-primary" href={whatsappUrl} onClick={contactClick("projects")} rel="noreferrer" target="_blank">
              Quero um projeto assim
              <ArrowUpRight />
            </a>
          </div>

          <ul className="project-grid" role="list">
            {projects.map((project, index) => (
              <li className="project-card" data-reveal key={project.name}
                data-project={project.id}>
                <a
                  aria-label={project.url
                    ? `Visitar o site de ${project.name}, ${new URL(project.url).hostname} (nova aba)`
                    : undefined}
                  className={`project-image project-tone-${project.tone}`}
                  href={project.url ?? "#contato"}
                  rel={project.url ? "noreferrer" : undefined}
                  target={project.url ? "_blank" : undefined}
                >
                  <div className="project-window">
                    <div className="project-window-bar">
                      <span><i /><i /><i /></span>
                      <small>{project.url?.replace("https://", "") ?? project.name}</small>
                    </div>
                    <picture className="contents">
                      {project.mobileImage && <source media="(max-width: 640px)" srcSet={project.mobileImage} />}
                      <img alt="" src={project.image} loading="lazy" decoding="async" />
                    </picture>
                  </div>
                  {project.url ? (
                    <span className="project-open"><ArrowUpRight /></span>
                  ) : (
                    <span className="project-contact">Ir para contato <span aria-hidden="true">↓</span></span>
                  )}
                </a>
                <div className="project-meta">
                  <div>
                    <h3>{project.name}</h3>
                    <p>{project.type}</p>
                  </div>
                  <b>{String(index + 1).padStart(2, "0")}</b>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section process" id="processo">
        <div className="container">
          <div className="process-heading" data-reveal>
            <div className="eyebrow"><span /> Como trabalhamos</div>
            <h2>Da primeira conversa<br /><em>ao lançamento do site.</em></h2>
          </div>
          <div className="process-grid" data-reveal>
            {[
              ["01", "Descoberta", "Entendemos seu negócio, quem você quer alcançar e o que o site precisa fazer."],
              ["02", "Planejamento", "Definimos as páginas, o conteúdo e os recursos necessários para o projeto."],
              ["03", "Criação", "Desenhamos as telas e desenvolvemos o site para você acompanhar e revisar."],
              ["04", "Lançamento", "Testamos o site, fazemos os últimos ajustes e colocamos o projeto no ar."],
            ].map(([number, title, text]) => (
              <article className="process-step" key={number}>
                <span>{number}</span>
                <div className="process-line"><i /></div>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section faq" id="faq" aria-labelledby="faq-title">
        <div className="container faq-layout" data-reveal>
          <div>
            <div className="eyebrow"><span /> FAQ</div>
            <h2 id="faq-title">Perguntas <em>frequentes</em></h2>
          </div>
          <div className="faq-list">
            {faqs.map(({ question, answer }) => (
              <FaqItem key={question} question={question} answer={answer} />
            ))}
          </div>
        </div>
      </section>

      <section className="cta-section" id="contato">
        <div className="container cta-box" data-reveal>
          <div className="cta-orbit" />
          <div className="cta-content">
            <div className="eyebrow eyebrow-light"><span /> Entre em contato</div>
            <h2>Seu projeto <span className="cta-verb">pode começar</span><br />{" "}com uma <em>conversa.</em></h2>
            <p>Conte pelo WhatsApp o que você quer criar e qual é o objetivo do projeto.</p>
            <a className="button button-primary" href={whatsappUrl} onClick={contactClick("contact")} rel="noreferrer" target="_blank">
              Solicitar orçamento
              <ArrowUpRight />
            </a>
          </div>
        </div>
      </section>

      </main>
      <footer className="site-footer">
        <div className="container footer-top">
          <div className="footer-brand">
            <img alt="InovaWeb Designs" src="/assets/inovaweb-logo.png" />
            <p>Sites, landing pages e<br />sistemas web para empresas.</p>
            <SocialLinks placement="footer_social" />
          </div>
          <div className="footer-links">
            <div><strong>Navegação</strong><a href="#sobre">Sobre</a><a href="#servicos">Serviços</a><a href="#projetos">Projetos</a></div>
            <div className="footer-solutions">
              <strong>Soluções</strong>
              {solutions.map(({ name, url, placement }) => (
                <a key={url} href={url} onClick={contactClick(placement)} target="_blank" rel="noreferrer">{name}</a>
              ))}
            </div>
            <div className="footer-contact"><strong>Contato</strong><a onClick={contactClick("footer_phone", "phone")} href="tel:+5516994639336">(16) 9 9463-9336</a><a onClick={contactClick("footer_email", "email")} href="mailto:contato@inovawebdesigns.com">contato@inovawebdesigns.com</a></div>
          </div>
        </div>
        <div className="container footer-bottom">
          <span className="footer-credits">Site desenvolvido pela InovaWeb <span>© {new Date().getFullYear()} Todos os direitos reservados</span></span>
          {AnalyticsPreview
            ? <Suspense fallback={null}><AnalyticsPreview /></Suspense>
            : <CookiePreferences />}
        </div>
      </footer>

      <a
        aria-hidden={!showBackToTop}
        aria-label="Voltar ao topo"
        className={`back-to-top ${showBackToTop ? "is-visible" : ""}`}
        href="#inicio"
        tabIndex={showBackToTop ? 0 : -1}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" width="22" height="22">
          <path d="M12 19V5m-6 6 6-6 6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </a>
    </>
  );
}

export default App;

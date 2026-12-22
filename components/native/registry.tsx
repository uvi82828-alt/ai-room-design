import type { ComponentType } from "react";

import type { Route, SiteConfig } from "../../lib/site-config";

import type { PageContent } from "../../lib/content";

import { HomePage } from "./HomePage";
import { CloudRoomRedesignPage } from "./CloudRoomRedesignPage";
import { AboutPage } from "./AboutPage";
import { ContactPage } from "./ContactPage";
import { PricingPage } from "./PricingPage";
import { PrivacyPage } from "./PrivacyPage";
import { TermsPage } from "./TermsPage";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { renderCopy } from "./renderCopy";

function LivingRoomDesignPage({ route, content, config }: NativeRouteProps) {
  return (
    <>
      <SiteHeader config={config} currentPath={route.path} />
      <main id="main" className="interior living-room-design-page">
        <div className="shell">
          <header className="interior-head">
            <h1>{content.h1}</h1>
            <p>{renderCopy(content.heroText)}</p>
            {content.ctas.map((cta) => <a className={cta.primary ? "primary" : "secondary"} href={cta.href} key={cta.href}>{cta.label}</a>)}
          </header>
          {content.sections.map((section) => (
            <section className="interior-section" id={section.id} key={section.id}>
              <h2>{section.title}</h2>
              {section.body ? <p>{renderCopy(section.body)}</p> : null}
              {section.steps?.map((step) => <article key={step.title}><h3>{step.title}</h3><p>{renderCopy(step.body)}</p></article>)}
              {section.items?.map((item) => <article key={item.title}><h3>{item.title}</h3><p>{renderCopy(item.body)}</p></article>)}
            </section>
          ))}
          {content.faq?.length ? <section className="interior-section" aria-label="Frequently asked questions"><h2>Frequently asked questions</h2>{content.faq.map((entry) => <details key={entry.question}><summary>{entry.question}</summary><p>{renderCopy(entry.answer)}</p></details>)}</section> : null}
          <a className="primary" href="/">Open the AI Room Design tool</a>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}

// AUTO-COMPOSED by the per-route native authoring pass — entries are
// merged per route from each accepted patch; hand edits are overwritten.
// An unregistered route renders the deterministic composition.

export type NativeRouteProps = {
  route: Route;
  content: PageContent;
  config: SiteConfig;
};

export const nativeRoutes: Record<string, ComponentType<NativeRouteProps>> = {
  "/": HomePage,
  "/dev/cloud-room-redesign/": CloudRoomRedesignPage,
  "/about/": AboutPage,
  "/contact/": ContactPage,
  "/pricing/": PricingPage,
  "/privacy/": PrivacyPage,
  "/terms/": TermsPage,
  "/ai-living-room-design": LivingRoomDesignPage,
};


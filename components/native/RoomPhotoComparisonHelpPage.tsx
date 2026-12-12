import type { NativeRouteProps } from './registry';
import { SiteHeader, SiteFooter } from '../site/SiteChrome';
import { renderCopy } from './renderCopy';

export function RoomPhotoComparisonHelpPage({ content, config, route }: NativeRouteProps) {
  return <>
    <SiteHeader config={config} currentPath={route.path} />
    <main id="main" className="interior">
      <header className="shell interior-head">
        <h1>{content.h1}</h1>
        <p>{renderCopy(content.heroText)}</p>
      </header>
      <div className="shell legal-copy">
        {content.sections.map(({ id, title, body, items }) => (
          <section className="interior-section" id={id} key={id}>
            <h2>{title}</h2>
            {body.split(/\n\s*\n/).map(paragraph => <p key={paragraph}>{renderCopy(paragraph)}</p>)}
            {items?.map(item => (
              <div className="text-point" key={item.title}>
                <h3>{item.title}</h3>
                <p>{renderCopy(item.body)}</p>
              </div>
            ))}
          </section>
        ))}
        <p><a href="/about/">About AI Room Design and how the comparison works</a></p>
      </div>
    </main>
    <SiteFooter config={config} />
  </>;
}

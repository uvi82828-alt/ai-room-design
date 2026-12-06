import type {NativeRouteProps} from './registry';
import {SiteHeader,SiteFooter} from '../site/SiteChrome';
import {renderCopy} from './renderCopy';
export function TermsPage({content,config,route}:NativeRouteProps){return <><SiteHeader config={config} currentPath={route.path}/><main id="main" className="interior terms-page"><div className="shell"><h1>{content.h1}</h1><p className="terms-lede">{renderCopy(content.heroText)}</p><div className="terms-clauses">{content.sections.map(section=><section id={section.id} key={section.id}><h2>{section.title}</h2><p>{renderCopy(section.body)}</p></section>)}</div><a className="secondary" href="/">Compare your room photo</a></div></main><SiteFooter config={config}/></>}

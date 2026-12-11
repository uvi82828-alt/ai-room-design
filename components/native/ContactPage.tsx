import type {NativeRouteProps} from './registry';
import {SiteHeader,SiteFooter} from '../site/SiteChrome';
import {renderCopy} from './renderCopy';
import {ContactForm} from './ContactForm';
import {uiStringsFor} from '../../lib/ui-strings';
export function ContactPage({content,config,route}:NativeRouteProps){return <><SiteHeader config={config} currentPath={route.path}/><main id="main" className="interior contact-page"><div className="shell contact-layout"><div><h1>{content.h1}</h1><p>{renderCopy(content.heroText)}</p><ContactForm strings={uiStringsFor('en')}/><p>For room-planning questions, tell us what you are trying to decide, what kind of room you have, and where you got stuck. AI Room Design currently helps you mark one furniture item on your own photo and compare the same image; it does not generate a replacement or guarantee a design outcome. You can use the tool without an account. Please do not send sensitive personal information.</p>{content.sections.map(section=><section id={section.id} key={section.id}><h2>{section.title}</h2><p>{renderCopy(section.body)}</p></section>)}<a href="/">Compare your room photo</a></div></div></main><SiteFooter config={config}/></>}

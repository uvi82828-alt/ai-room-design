import {SiteHeader,SiteFooter} from '../site/SiteChrome';
import {ContactForm} from './ContactForm';
import {uiStringsFor} from '../../lib/ui-strings';
import {renderCopy} from './renderCopy';
import type {NativeRouteProps} from './registry';
export function ContactPage({content,config}:NativeRouteProps){return <><a className="skip-link" href="#main">Skip to content</a><SiteHeader config={config}/><main id="main" className="page-shell inner-page contact-page"><header><h1>{content.h1}</h1><p>{renderCopy(content.heroText)}</p></header><section className="contact-layout"><div><h2>Send a message</h2><p>Tell us what happened and include the room-photo details that will help us understand your question.</p><ContactForm strings={uiStringsFor(config.language)}/></div><aside><h2>Room photo support</h2><p>For help with choosing a photo, drawing a selection, comparing the original, or saving your marked image, use the form.</p><a href="/#tool">Open the room photo comparison tool</a></aside></section></main><SiteFooter config={config}/></>}

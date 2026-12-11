import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { RoomPhotoTool } from "./RoomPhotoTool";
import { uiStringsFor } from "../../lib/ui-strings";
import type { NativeRouteProps } from "./registry";
import { renderCopy } from "./renderCopy";
export function HomePage({content,config}:NativeRouteProps){const s=uiStringsFor("en");return <><a className="skip-link" href="#main">Skip to content</a><SiteHeader config={config}/><main id="main" className="page-shell home-page"><header className="tool-heading"><h1>{content.h1}</h1><p>{renderCopy(content.heroText)}</p></header><RoomPhotoTool strings={s}/><div className="home-sections">{content.sections.map(section=><section key={section.id} id={section.id} className="content-section"><h2>{section.title}</h2>{renderCopy(section.body)}{section.steps?.map(step=><article key={step.title}><h3>{step.title}</h3>{renderCopy(step.body)}</article>)}{section.items?.map(item=><article key={item.title}><h3>{item.title}</h3>{renderCopy(item.body)}</article>)}{section.id==="back-to-tool"&&<a className="primary inline-action" href="#tool">Compare my room photo</a>}</section>)}</div></main><SiteFooter config={config}/></>}

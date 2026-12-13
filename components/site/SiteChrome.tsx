"use client";
import {useState} from "react";
import {usePathname} from "next/navigation";
import type {SiteConfig} from "../../lib/site-config";
import {AccountArea} from "@/components/AccountArea";
import {uiStringsFor} from "../../lib/ui-strings";
export function SiteHeader({config,currentPath="/"}:{config:SiteConfig;currentPath?:string}){const [open,setOpen]=useState(false),s=uiStringsFor("en"),pathname=usePathname();return <><a className="skip" href="#main">{s.skip}</a><header className="site-header"><div className="shell header-inner"><a className="brand" href="/"><img src={config.brandLogo||"/brand/logo.svg"} alt=""/>AI Room Design</a><button className="menu-button secondary" aria-expanded={open} onClick={()=>setOpen(!open)}>{open?s.closeMenu:s.menu}</button><nav className={open?"nav open":"nav"} aria-label="Main navigation">{config.nav.map(link=><a key={link.href} href={link.href} aria-current={(pathname || currentPath)===link.href?"page":undefined}>{link.label}</a>)}</nav><AccountArea /></div></header></>}
export function SiteFooter({config}:{config:SiteConfig}){return <footer className="site-footer"><div className="shell footer-inner"><div className="footer-intro"><strong>AI Room Design</strong><p>{config.footerNote}</p></div>{(config.footerGroups??[]).map(group=><div key={group.title}><h2>{group.title}</h2>{group.links.map(link=><a href={link.href} key={link.href}>{link.label}</a>)}</div>)}</div><div className="shell footer-small"><a href="https://shipsite.ai">{uiStringsFor("en").footerCredit}</a></div></footer>}

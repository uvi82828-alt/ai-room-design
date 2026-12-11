"use client";

import Link from "next/link";
import { useId } from "react";
import { usePathname } from "next/navigation";
import { AccountArea } from "@/components/AccountArea";
import type { SiteConfig } from "../../lib/site-config";
export function SiteHeader({config,currentPath}:{config:SiteConfig;currentPath?:string}){const pathname=usePathname();const activePath=currentPath??pathname;const menuId="site-navigation";return <header className="site-header"><div className="site-header-inner"><Link className="brand" href="/" aria-label="AI Room Design home"><img src={config.brandLogo??"/brand/logo.svg"} alt=""/><span>AI Room Design</span></Link><details className="nav-drawer"><summary aria-label="Menu">Menu</summary><nav id={menuId} aria-label="Main navigation">{config.nav.map(item=><Link key={item.href} href={item.href} aria-current={item.href===activePath?"page":undefined}>{item.label}</Link>)}</nav></details><nav className="desktop-nav" aria-label="Main navigation">{config.nav.map(item=><Link key={item.href} href={item.href} aria-current={item.href===activePath?"page":undefined}>{item.label}</Link>)}</nav><AccountArea /></div></header>}
export function SiteFooter({config}:{config:SiteConfig}){return <footer className="site-footer"><div className="footer-inner"><div className="footer-groups">{(config.footerGroups??[]).map(group=><section key={group.title}><h2>{group.title}</h2>{group.links.map(link=><Link key={link.href} href={link.href}>{link.label}</Link>)}</section>)}</div><small>{config.footerNote}</small><small><a href="https://shipsite.ai">Made with ShipSite</a></small></div></footer>}

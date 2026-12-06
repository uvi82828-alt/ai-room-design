import type {ReactNode} from "react";
/** Render approved inline links and emphasis without interpreting arbitrary HTML. */
export function renderCopy(text:string):ReactNode[]{return text.split(/(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*)/g).map((part,i)=>{const link=/^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);if(link)return <a key={i} href={link[2]}>{link[1]}</a>;if(part.startsWith("**")&&part.endsWith("**"))return <strong key={i}>{part.slice(2,-2)}</strong>;return part})}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageRenderer } from "@/components/PageRenderer";
import { loadPageContent } from "@/lib/content-loader";
import {
  isPreviewDeployment,
  resolveRoute,
  siteConfig,
} from "@/lib/site-config";

 type CatchAllParams = { path: string[] };

type CatchAllPageProps = { params: Promise<CatchAllParams> };

function pathSegments(path: string): string[] {
  return path.split("/").filter(Boolean);
}

export function generateStaticParams(): CatchAllParams[] {
  const paths = new Set<string>();
  for (const route of siteConfig.routes) {
    if (route.path !== "/") paths.add(route.path);
  }
  for (const locale of siteConfig.locales ?? []) {
    for (const route of locale.routes) {
      paths.add(`/${locale.code}${route.path === "/" ? "" : route.path}`);
    }
  }
  return [...paths].map((path) => ({ path: pathSegments(path) }));
}

export async function generateMetadata({ params }: CatchAllPageProps): Promise<Metadata> {
  const { path } = await params;
  const resolved = resolveRoute(`/${path.join("/")}`);
  if (!resolved) return {};

  const content = await loadPageContent(resolved.route.contentKey, resolved.route);
  return {
    title: content.title || resolved.route.title || content.h1,
    description: (content.description || resolved.route.description || content.heroText || content.h1).slice(0, 300),
    robots: isPreviewDeployment()
      ? { index: false, follow: false }
      : { index: resolved.route.index, follow: true },
  };
}

export default async function InnerPage({ params }: CatchAllPageProps) {
  const { path } = await params;
  const resolved = resolveRoute(`/${path.join("/")}`);
  if (!resolved) notFound();

  const content = await loadPageContent(resolved.route.contentKey, resolved.route);
  return (
    <PageRenderer
      route={resolved.route}
      content={content}
      config={siteConfig}
      locale={resolved.locale ?? undefined}
    />
  );
}

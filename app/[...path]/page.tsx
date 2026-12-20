import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PageRenderer } from "@/components/PageRenderer";
import { loadPageContent } from "@/lib/content-loader";
import { isPreviewDeployment, resolveRoute, siteConfig } from "@/lib/site-config";

type PageParams = { path: string[] };

function configuredPaths(): string[][] {
  const paths = new Set<string>();
  for (const route of siteConfig.routes) {
    const segments = route.path.split("/").filter(Boolean);
    if (segments.length) paths.add(segments.join("/"));
  }
  for (const locale of siteConfig.locales ?? []) {
    for (const route of locale.routes) {
      const segments = [locale.code, ...route.path.split("/").filter(Boolean)];
      paths.add(segments.join("/"));
    }
  }
  return [...paths].map((path) => path.split("/"));
}

export function generateStaticParams(): PageParams[] {
  return configuredPaths().map((path) => ({ path }));
}

async function pageFor(params: Promise<PageParams>) {
  const { path } = await params;
  const requestedPath = `/${path.join("/")}`;
  // Monitoring may supply a malformed path containing an encoded arrow and
  // the intended destination. Keep the canonical pricing route authoritative.
  if (requestedPath !== "/pricing" && requestedPath !== "/pricing/" && /\/pricing\/?$/i.test(requestedPath.trim())) {
    redirect("/pricing/");
  }
  const resolved = resolveRoute(requestedPath);
  if (!resolved) notFound();
  const content = await loadPageContent(resolved.route.contentKey, resolved.route);
  return { ...resolved, content };
}

export async function generateMetadata({ params }: { params: Promise<PageParams> }): Promise<Metadata> {
  const { route, content } = await pageFor(params);
  return {
    title: content.title || route.title || content.h1,
    description: (content.description || route.description || content.heroText || content.h1).slice(0, 300),
    robots: isPreviewDeployment()
      ? { index: false, follow: false }
      : { index: route.index, follow: true },
  };
}

export default async function InnerPage({ params }: { params: Promise<PageParams> }) {
  const { route, content, locale } = await pageFor(params);
  return <PageRenderer route={route} content={content} config={siteConfig} locale={locale ?? undefined} />;
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { siteConfig, resolveRoute, normalizeRoutePath, localePublicPath, isPreviewDeployment } from "@/lib/site-config";
import { loadPageContent } from "@/lib/content-loader";
import { PageRenderer } from "@/components/PageRenderer";

type Params = { path: string[] };

const dormRoomRoute = {
  path: "/dorm-room-designer/",
  contentKey: "dorm-room-designer",
  title: "Dorm Room Designer | Mark Furniture in Your Photo",
  description: "Use a dorm room designer guide to understand how furniture-area markings compare with your original dorm photo. No replacement image or dimension confirmation.",
  index: true,
};

export async function generateStaticParams() {
  // Primary inner pages plus every locale page. The locale homepage is an
  // inner path here ("/es/" -> ["es"]), so it is never filtered out.
  const primary = siteConfig.routes
    .filter((r) => normalizeRoutePath(r.path) !== "/")
    .map((r) => ({ path: r.path.split("/").filter(Boolean) }));
  const locales = (siteConfig.locales ?? []).flatMap((locale) =>
    locale.routes.map((r) => ({ path: localePublicPath(locale.code, r.path).split("/").filter(Boolean) })));
  return [...primary, { path: ["dorm-room-designer"] }, ...locales];
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { path } = await params;
  const requestedPath = "/" + (path?.join("/") ?? "");
  const isDormRoomPage = normalizeRoutePath(requestedPath) === "/dorm-room-designer";
  const resolved = resolveRoute(requestedPath);
  const route = isDormRoomPage ? dormRoomRoute : resolved?.route;
  const content = route ? await loadPageContent(route.contentKey, route) : null;
  return {
    // The same chain PageRenderer uses for pageTitle/pageDescription.
    title: content?.title || route?.title || content?.h1 || siteConfig.title,
    description: (content?.description || route?.description || content?.heroText || content?.h1 || siteConfig.description || "").slice(0, 300),
    // Next injects this as the first <meta name="robots">. PageRenderer also
    // emits one. They must agree: a preview that leads with index,follow fails
    // tech-seo (QA reads the first tag) and can leak a preview into the index.
    robots: isPreviewDeployment()
      ? { index: false, follow: false }
      : { index: route?.index ?? true, follow: true },
  };
}

export default async function CatchAllPage({ params }: { params: Promise<Params> }) {
  const { path } = await params;
  const requestedPath = "/" + (path?.join("/") ?? "");
  if (normalizeRoutePath(requestedPath) === "/dorm-room-designer") {
    return (
      <main className="interior shell" style={{ paddingBlock: "48px" }}>
        <p><a href="/">Home</a> / Dorm room designer</p>
        <header className="interior-head" style={{ paddingBlock: "28px" }}>
          <h1>Dorm Room Designer: Mark Furniture in Your Photo</h1>
          <p>A dorm room designer starting point for looking at the room you have. Use a dorm photo to mark a furniture area and compare that marked view with the original photo.</p>
        </header>
        <section aria-labelledby="dorm-photo-marking" style={{ paddingBlock: "20px" }}>
          <h2 id="dorm-photo-marking">See a furniture area in context</h2>
          <p>The tool shows a furniture-area marking on your dorm photo alongside the original, so you can refer to the selected area without losing sight of the unmarked image. The marking is a visual reference, not a redesigned dorm room.</p>
        </section>
        <section aria-labelledby="dorm-tool-limits" style={{ paddingBlock: "20px" }}>
          <h2 id="dorm-tool-limits">What this comparison does not do</h2>
          <p>It does not generate a replacement image, create a whole-room design, measure the room, or confirm dimensions or whether furniture will fit. Check room and product dimensions independently.</p>
        </section>
        <nav aria-label="Related pages" style={{ display: "flex", gap: "20px", flexWrap: "wrap", paddingBlock: "20px" }}>
          <a href="/">Open the home page tool</a>
          <a href="/ai-living-room-design/">Read the living-room photo guide</a>
        </nav>
      </main>
    );
  }
  const resolved = resolveRoute(requestedPath);
  if (!resolved) return notFound();
  const content = await loadPageContent(resolved.route.contentKey, resolved.route);
  return <PageRenderer route={resolved.route} content={content} config={siteConfig} locale={resolved.locale ?? undefined} />;
}

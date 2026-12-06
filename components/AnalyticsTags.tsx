"use client";

import { useEffect } from "react";
import { siteConfig } from "@/lib/site-config";

type AnalyticsWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  clarity?: ((...args: unknown[]) => void) & { q?: IArguments[] };
};

/** The owner's configured vendor tags load only on a production build. */
export function AnalyticsTags() {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
    const tags = siteConfig.analyticsTags;
    if (!tags) return;
    const analyticsWindow = window as AnalyticsWindow;

    function append(vendor: string, src: string, attributes: Record<string, string> = {}, deferred = false) {
      if (document.querySelector(`script[data-site-analytics="${vendor}"]`)) return false;
      const script = document.createElement("script");
      script.setAttribute("data-site-analytics", vendor);
      script.src = src;
      if (deferred) script.defer = true;
      else script.async = true;
      for (const [name, value] of Object.entries(attributes)) script.setAttribute(name, value);
      document.head.appendChild(script);
      return true;
    }

    if (tags.ga4 && !document.querySelector('script[data-site-analytics="ga4"]')) {
      analyticsWindow.dataLayer = analyticsWindow.dataLayer || [];
      analyticsWindow.gtag = function () { analyticsWindow.dataLayer!.push(arguments); };
      analyticsWindow.gtag("js", new Date());
      analyticsWindow.gtag("config", tags.ga4);
      append("ga4", `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(tags.ga4)}`);
    }
    if (tags.clarity && !document.querySelector('script[data-site-analytics="clarity"]')) {
      analyticsWindow.clarity = analyticsWindow.clarity || function () {
        (analyticsWindow.clarity!.q = analyticsWindow.clarity!.q || []).push(arguments);
      };
      append("clarity", `https://www.clarity.ms/tag/${encodeURIComponent(tags.clarity)}`);
    }
    if (tags.gtm && !document.querySelector('script[data-site-analytics="gtm"]')) {
      analyticsWindow.dataLayer = analyticsWindow.dataLayer || [];
      analyticsWindow.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      append("gtm", `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(tags.gtm)}`);
    }
    if (tags.cloudflare) {
      append("cloudflare", "https://static.cloudflareinsights.com/beacon.min.js", {
        "data-cf-beacon": JSON.stringify({ token: tags.cloudflare }),
      }, true);
    }
    if (tags.plausible?.src && tags.plausible.domain) {
      append("plausible", tags.plausible.src, { "data-domain": tags.plausible.domain }, true);
    }
  }, []);
  return null;
}

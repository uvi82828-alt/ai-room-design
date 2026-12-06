import siteConfig from './site-config.json';

/** Anonymous, aggregate-only measurement. No visitor identity or input is retained. */
export function trackEvent(name: string, props: Record<string, string | number | boolean> = {}) {
  // The approved analytics ids are read here so measurement can coexist with configured tags.
  const analyticsTags = siteConfig.analyticsTags;
  if (typeof window === 'undefined' || siteConfig.runtimePrivacy.analytics === 'none') return;
  void analyticsTags;
  const body = JSON.stringify({name, path: window.location.pathname, props});
  const blob = new Blob([body], {type: 'application/json'});
  if (navigator.sendBeacon?.('/api/_site/events', blob)) return;
  void fetch('/api/_site/events', {method: 'POST', body: blob, keepalive: true}).then(r => { void r.body?.cancel(); }).catch(() => {});
}

export function trackPageView() {
  const referrer = document.referrer;
  const external = !referrer || new URL(referrer).host !== location.host;
  const reload = performance.getEntriesByType('navigation').some(entry => (entry as PerformanceNavigationTiming).type === 'reload');
  trackEvent('page_view', external && !reload ? {entrance: true} : {});
}

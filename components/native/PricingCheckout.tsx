"use client";

import { useEffect, useState } from "react";

type Readiness = { ready: boolean; signInReady: boolean };

export function PricingCheckout({ plan, label }: { plan: string; label: string }) {
  const [state, setState] = useState<Readiness>({ ready: false, signInReady: false });

  useEffect(() => {
    let active = true;
    const get = async (url: string) => {
      const response = await fetch(url, { credentials: "same-origin", headers: { accept: "application/json" }, cache: "no-store" });
      if (!response.ok) throw new Error("not_ready");
      return response.json();
    };
    void Promise.all([get("/api/pay/plan"), get("/api/auth/config")]).then(([payment, auth]) => {
      const plans = Array.isArray(payment?.plans) ? payment.plans : [];
      const ready = plans.some((entry: { id?: string; tier?: string; plan?: string; checkout_ready?: boolean }) =>
        (entry.id === plan || entry.tier === plan || entry.plan === plan) && entry.checkout_ready === true,
      );
      if (active) setState({ ready, signInReady: auth?.sign_in_ready === true });
    }).catch(() => { if (active) setState({ ready: false, signInReady: false }); });
    return () => { active = false; };
  }, [plan]);

  if (!state.ready || !state.signInReady) return <span className="primary" aria-disabled="true" data-shipsite-checkout data-product={plan}>Coming soon</span>;
  return <a className="primary" href={`/api/pay/checkout?plan=${encodeURIComponent(plan)}`} data-shipsite-checkout data-product={plan}>{label}</a>;
}

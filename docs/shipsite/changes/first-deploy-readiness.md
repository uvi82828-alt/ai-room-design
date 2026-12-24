# First-deploy readiness

## Repository-verifiable configuration

The pinned base (`069089584abca343cf37fd17f9e802b59c492a28`) is the current default-branch head. The repository contains a Node.js 22.13+ Next.js project. In `package.json`, `npm run build` runs the prebuild asset-preparation steps, `next build`, and postbuild RSC/CSP steps. `next.config.ts` configures static export to `dist` with trailing slashes. Cloudflare configuration is present: `wrangler.toml` points to `worker.mjs` and serves `dist` as assets; `open-next.config.ts` uses the OpenNext Cloudflare adapter. The package scripts expose `cf-build` and `cf-preview`, while `deploy` runs `opennextjs-cloudflare build && wrangler deploy`.

`.github/workflows/shipsite-check.yml` is a manually dispatched ShipSite check workflow. Its build-check job runs the ShipSite checker against downloaded sealed source; its comments explicitly say it does not deploy. The workflow also defines engineer and read-only sessions. `checks/verify-live.mjs` is a separate browser-based live verification script: it requires `SHIPSITE_URL`, defaults to Chromium, and exercises the home-page tool, contact form, and several routes. This script requires Playwright and its browser; its contact-form flow expects a stored response. The workflow file does not establish that either check has run successfully for this repository state.

## Readiness boundary

The tree documents build, preview, deployment, and verification entrypoints, but it does not prove that the current code builds or that a preview passes checks. In particular, the configured Next static-export output (`dist`) and the OpenNext build/deploy command are both present; the actual output and compatibility of the deploy path must be established by running the configured commands rather than inferred from configuration alone.

Repository contents cannot establish Cloudflare account access, valid credentials or permissions for `wrangler deploy`, GitHub Actions availability or runner configuration, or the current state of any deployed Worker. `wrangler.toml` names preview and production Workers and D1 databases, but their accessibility and operational state cannot be verified from these files. The production and preview variables set `NEXT_PUBLIC_SITE_URL` to the preview hostname; this is a configured value, not evidence that the hostname is live or that a production custom domain is attached. No deployment is claimed to have occurred.

**Conclusion:** readiness is configured but unverified. A successful build/preview and checks, plus authorized access to the intended Cloudflare environment and confirmation of the desired production URL and data bindings, are prerequisites before asserting that the site is ready to go live.
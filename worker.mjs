// CSP script-src (CSP_SCRIPT_SRC wrangler var):
//   unset / anything else -> no script-src of either kind (the default). The
//                            enforced header still carries base-uri,
//                            object-src, frame-src, frame-ancestors and
//                            form-action on every response.
//   "enforce"             -> script-src joins the enforced header, by an
//                            explicit per-site decision.
// The default used to be Content-Security-Policy-Report-Only with no report
// endpoint: it enforced nothing, reported nowhere, and every browser logged a
// console error about it on every page, which the QA tester reported as the
// site's defect (Mashup Creator run_0a7bd2d5-2e9-infra-qa, 2026-11-14).
// Enforcing by default is not safe yet: the sites' ad and analytics tags load
// scripts the allowlist cannot foresee, and a blocked script is a broken tool
// or lost revenue that nothing on the page reports.
// The enforce allowlist comes from dist/__shipsite/csp.json (written by the
// postbuild generate-csp-manifest.mjs): per-route sha256 hashes for inline
// scripts plus the sanctioned external script hosts, with 'wasm-unsafe-eval'
// and blob: for the in-browser tools (WebAssembly decoders, blob-URL workers
// and audio worklets). A missing manifest or an unmapped route fails open: no
// script-src is sent for that response, with a console note so the gap is
// observable.
import cloudRoomOptions from "./content/cloud-room-options.json" with { type: "json" };

const cspManifestCache = new WeakMap();
function loadCspManifest(env, requestUrl) {
  let cached = cspManifestCache.get(env.ASSETS);
  if (!cached) {
    cached = env.ASSETS.fetch(new URL("/__shipsite/csp.json", requestUrl))
      .then(async (response) => {
        if (!response.ok) throw new Error(`status_${response.status}`);
        const manifest = await response.json();
        if (!manifest || typeof manifest !== "object" || typeof manifest.routes !== "object" || manifest.routes === null) {
          throw new Error("malformed_manifest");
        }
        return manifest;
      })
      .catch((error) => {
        console.warn(`csp-manifest-unavailable: withholding script-src (fail-open): ${error?.message ?? error}`);
        return null;
      });
    cspManifestCache.set(env.ASSETS, cached);
  }
  return cached;
}

// Request pathname -> manifest route key. Must stay behavior-identical to
// routeKeyForDistPath in scripts/generate-csp-manifest.mjs.
export function cspRouteKey(pathname) {
  let path = pathname;
  if (path.endsWith("/index.html")) path = path.slice(0, -"/index.html".length);
  else if (path.endsWith(".html")) path = path.slice(0, -".html".length);
  while (path.length > 1 && path.endsWith("/")) path = path.slice(0, -1);
  return path === "" ? "/" : path;
}

// huggingface.co answers a model download whose Referer is a *.workers.dev
// page with a 404 and no CORS header, while the same request with no Referer,
// or with a custom-domain or pages.dev Referer, gets its CDN redirect and
// Access-Control-Allow-Origin (measured 2026-11-17). Under
// strict-origin-when-cross-origin every preview's on-device model failed to
// load and the tool fell back silently (Mashup Creator HTDemucs). A page on
// workers.dev (previews, dev Workers, a site with no domain yet) therefore
// sends no Referer off its own origin; a site on its own domain keeps the
// default policy, so ad networks, partners' referral reports and API keys
// restricted by referrer still see where the visitor came from. Must stay
// behavior-identical to referrerPolicyFor in worker.backend.mjs.
export function referrerPolicyFor(requestUrl) {
  let host = "";
  try { host = new URL(requestUrl).hostname.toLowerCase(); } catch { /* unparsable: strictest */ return "same-origin"; }
  return host === "workers.dev" || host.endsWith(".workers.dev") ? "same-origin" : "strict-origin-when-cross-origin";
}

// Search hygiene the asset layer leaves out (claude-seo audit of Beat Maker,
// 2026-11-18). Must stay behavior-identical to the same functions in
// worker.backend.mjs.
// - A visitor or crawler on plain http is sent to https once, permanently.
//   HSTS only works after a first https visit, and http answered 200, so
//   every page also existed at a second, insecure URL. Local hosts
//   (wrangler dev, the local stack) keep http.
export function httpsRedirectFor(requestUrl) {
  let url;
  try { url = new URL(requestUrl); } catch { return null; }
  if (url.protocol !== "http:") return null;
  const host = url.hostname.toLowerCase();
  if (host === "localhost" || host.endsWith(".localhost") || /^[\d.]+$/.test(host) || host.startsWith("[")) return null;
  url.protocol = "https:";
  return url.toString();
}

// - A page or crawler request is moved with 301. Any other method (a
//   webhook or form POST sent to http) gets 308, because a 301 lets the
//   client resend it as a GET without its body.
export function httpsRedirectStatus(method) {
  return method === "GET" || method === "HEAD" ? 301 : 308;
}

// - The asset layer's trailing-slash redirect (/pricing -> /pricing/) is a
//   307, which says "temporary"; the slash URL is the canonical one for
//   good, so the redirect says so (308 keeps the method like 307 does).
export function permanentRedirectStatus(status) {
  return status === 307 ? 308 : status;
}

// - Next's hashed build output (/_next/static/), and the platform files
//   emit-static-assets.mjs names by their hash (/__shipsite/static/), never
//   change under their name, yet they were served max-age=0, so every page
//   view re-checked every script and stylesheet. Hashed files are cached for
//   a year, on a 304 too, since a revalidation answer replaces the cached
//   headers.
export function cacheControlFor(pathname, status) {
  return (status === 200 || status === 304) && (pathname.startsWith("/_next/static/") || pathname.startsWith("/__shipsite/static/")) ? "public, max-age=31536000, immutable" : null;
}

const CLOUD_ROOM_MODEL = "@cf/black-forest-labs/flux-2-klein-4b";
const CLOUD_ROOM_DEFAULT_DAILY_BUDGET = 2000;
const CLOUD_ROOM_GUEST_DAILY_LIMIT = 8;
const CLOUD_ROOM_ESTIMATED_NEURONS = 110;
function cloudRoomDailyBudget(env) {
  const configured = Number(env.CLOUD_ROOM_DAILY_BUDGET);
  return Number.isFinite(configured) && configured >= CLOUD_ROOM_ESTIMATED_NEURONS ? Math.floor(configured) : CLOUD_ROOM_DEFAULT_DAILY_BUDGET;
}
function cloudRoomRequiresAuth(env) {
  return String(env.CLOUD_ROOM_PUBLIC_TEST).toLowerCase() !== "true";
}

const AUTH_SESSION_COOKIE = "shipsite_session";
const AUTH_HINT_COOKIE = "shipsite_session_hint";
const AUTH_STATE_COOKIE = "shipsite_google_state";
const AUTH_SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;
const AUTH_STATE_TTL_SECONDS = 10 * 60;
const GOOGLE_AUTH_SCOPES = "openid email profile";
function authRedirectUri(request) { return new URL("/api/auth/google/callback", request.url).toString(); }
function authSecret(env) { return typeof env.AUTH_SESSION_SECRET === "string" && env.AUTH_SESSION_SECRET.length >= 32 ? env.AUTH_SESSION_SECRET : null; }
function base64UrlBytes(bytes) { let binary = ""; for (const byte of bytes) binary += String.fromCharCode(byte); return btoa(binary).split("+").join("-").split("/").join("_").replace(/=+$/g, ""); }
function base64UrlText(text) { return base64UrlBytes(new TextEncoder().encode(text)); }
function decodeBase64UrlText(value) { const padded = value.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((value.length + 3) % 4); return new TextDecoder().decode(Uint8Array.from(atob(padded), char => char.charCodeAt(0))); }
async function authSign(secret, value) { const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]); return base64UrlBytes(new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value)))); }
async function authVerify(secret, value, signature) { const expected = await authSign(secret, value); const a = new TextEncoder().encode(expected); const b = new TextEncoder().encode(signature); if (a.length !== b.length) return false; return crypto.subtle.timingSafeEqual ? crypto.subtle.timingSafeEqual(a, b) : expected === signature; }
async function authSeal(env, payload) { const secret = authSecret(env); if (!secret) throw new Error("auth_session_secret_missing"); const body = base64UrlText(JSON.stringify(payload)); return `${body}.${await authSign(secret, body)}`; }
async function authOpen(env, token) { const secret = authSecret(env); if (!secret || typeof token !== "string") return null; const [body, signature] = token.split("."); if (!body || !signature || !(await authVerify(secret, body, signature))) return null; try { const payload = JSON.parse(decodeBase64UrlText(body)); return payload?.exp > Math.floor(Date.now() / 1000) ? payload : null; } catch { return null; } }
function authCookie(request, name) { const part = (request.headers.get("Cookie") || "").split(";").map(item => item.trim()).find(item => item.startsWith(`${name}=`)); return part ? decodeURIComponent(part.slice(name.length + 1)) : null; }
function authCookieHeader(name, value, maxAge, httpOnly = true) { return `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAge}; SameSite=Lax; Secure${httpOnly ? "; HttpOnly" : ""}`; }
function authClearCookie(name, httpOnly = true) { return authCookieHeader(name, "", 0, httpOnly); }
function authRedirectWithCookies(location, cookies) { const headers = new Headers({ Location: location, "Cache-Control": "no-store" }); for (const cookie of cookies) headers.append("Set-Cookie", cookie); return new Response(null, { status: 302, headers }); }
function authSafeReturnTo(value) { return typeof value === "string" && value.startsWith("/") && !value.startsWith("//") && !value.includes("\\\\") ? value : "/"; }
function authJson(body, status = 200) { return Response.json(body, { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } }); }
async function handleGoogleAuthStart(request, env) {
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET || !authSecret(env)) return authJson({ error: "google_auth_not_configured" }, 409);
  const url = new URL(request.url); const returnTo = authSafeReturnTo(url.searchParams.get("returnTo"));
  const statePayload = { returnTo, nonce: crypto.randomUUID(), exp: Math.floor(Date.now() / 1000) + AUTH_STATE_TTL_SECONDS };
  const stateBody = base64UrlText(JSON.stringify(statePayload)); const state = `${stateBody}.${await authSign(authSecret(env), stateBody)}`;
  const authorize = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authorize.search = new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, redirect_uri: authRedirectUri(request), response_type: "code", scope: GOOGLE_AUTH_SCOPES, state, prompt: "select_account", access_type: "online" });
  return new Response(null, { status: 302, headers: { Location: authorize.toString(), "Set-Cookie": authCookieHeader(AUTH_STATE_COOKIE, state, AUTH_STATE_TTL_SECONDS), "Cache-Control": "no-store" } });
}
async function handleGoogleAuthCallback(request, env) {
  const url = new URL(request.url); const state = url.searchParams.get("state"); const code = url.searchParams.get("code");
  if (url.searchParams.get("error")) return Response.redirect(new URL("/?auth=cancelled", request.url), 302);
  const storedState = authCookie(request, AUTH_STATE_COOKIE); let stateData = null;
  if (storedState && state && storedState === state) { try { const [body, signature] = state.split("."); if (body && signature && await authVerify(authSecret(env), body, signature)) { const parsed = JSON.parse(decodeBase64UrlText(body)); if (parsed.exp > Math.floor(Date.now() / 1000)) stateData = parsed; } } catch { /* invalid state */ } }
  if (!stateData || !code) return new Response("Invalid Google sign-in state.", { status: 400, headers: { "Cache-Control": "no-store", "Set-Cookie": authClearCookie(AUTH_STATE_COOKIE) } });
  const tokenResponse = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" }, body: new URLSearchParams({ code, client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, redirect_uri: authRedirectUri(request), grant_type: "authorization_code" }) });
  const tokens = await tokenResponse.json().catch(() => ({})); if (!tokenResponse.ok || typeof tokens.access_token !== "string") return new Response("Google sign-in could not be completed.", { status: 502, headers: { "Cache-Control": "no-store" } });
  const profileResponse = await fetch("https://openidconnect.googleapis.com/v1/userinfo", { headers: { Authorization: `Bearer ${tokens.access_token}`, Accept: "application/json" } });
  const profile = await profileResponse.json().catch(() => ({})); if (!profileResponse.ok || typeof profile.email !== "string" || profile.email_verified === false) return new Response("Google did not return a verified email.", { status: 502, headers: { "Cache-Control": "no-store" } });
  const session = await authSeal(env, { sub: typeof profile.sub === "string" ? profile.sub : null, email: profile.email.slice(0, 320), name: typeof profile.name === "string" ? profile.name.slice(0, 160) : null, picture: typeof profile.picture === "string" && profile.picture.startsWith("https://") ? profile.picture.slice(0, 1000) : null, exp: Math.floor(Date.now() / 1000) + AUTH_SESSION_TTL_SECONDS });
  return authRedirectWithCookies(new URL(stateData.returnTo, request.url).toString(), [authCookieHeader(AUTH_SESSION_COOKIE, session, AUTH_SESSION_TTL_SECONDS), authCookieHeader(AUTH_HINT_COOKIE, "1", AUTH_SESSION_TTL_SECONDS, false), authClearCookie(AUTH_STATE_COOKIE)]);
}
async function handleAuthMe(request, env) {
  const session = await authOpen(env, authCookie(request, AUTH_SESSION_COOKIE));
  if (!session?.email) return authJson({ error: "not_signed_in" }, 401);
  return authJson({ signedIn: true, user: { email: session.email, name: session.name, picture: session.picture }, plan: "free", subscription: false });
}
const CLOUD_ROOM_ROOMS = new Set(cloudRoomOptions.rooms.filter(item => item.enabled).map(item => item.id));
const CLOUD_ROOM_STYLES = new Set(cloudRoomOptions.styles.filter(item => item.enabled).map(item => item.id));
function cloudRoomPrompt(roomId, styleId) {
  const room = cloudRoomOptions.rooms.find(item => item.id === roomId);
  const style = cloudRoomOptions.styles.find(item => item.id === styleId);
  if (!room || !style || !room.enabled || !style.enabled) throw new Error("unsupported_room_or_style");
  return `Transform this real ${room.name.toLowerCase()} into a photorealistic ${style.name.toLowerCase()} interior design. ${room.prompt} ${style.prompt} Preserve the existing doors, windows, wall openings, ceiling height, camera viewpoint, perspective, and structural layout. Keep the result architecturally coherent and realistic. Do not add text, logos, watermarks, people, or construction changes. Avoid these incorrect elements: ${style.avoid}`;
}
function selectFluxOutputDimensions(width, height) {
  const long = Math.max(width, height);
  const short = Math.min(width, height);
  const scaledShort = Math.round((short / long) * 1024 / 16) * 16;
  if (scaledShort < 256 || scaledShort > 1920) return null;
  return width >= height ? { width: 1024, height: scaledShort } : { width: scaledShort, height: 1024 };
}

function cloudRoomGuestCookie(request) {
  const cookies = request.headers.get("Cookie") || "";
  const match = cookies.match(/(?:^|;\s*)cloud_room_guest=([A-Za-z0-9_-]{32,96})(?:;|$)/);
  return match?.[1] || null;
}
function cloudRoomNewGuestCookie() {
  return Array.from(crypto.getRandomValues(new Uint8Array(24)), byte => byte.toString(16).padStart(2, "0")).join("");
}
async function cloudRoomGuestKey(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}
function cloudRoomSetGuestCookie(response, token) {
  const headers = new Headers(response.headers);
  headers.append("Set-Cookie", `cloud_room_guest=${token}; Max-Age=86400; Path=/; Secure; HttpOnly; SameSite=Lax`);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}
function cloudRoomAuth(request, env) {
  const password = typeof env.CLOUD_ROOM_ACCESS_PASSWORD === "string" ? env.CLOUD_ROOM_ACCESS_PASSWORD : "";
  const header = request.headers.get("Authorization") || "";
  if (!password || !header.startsWith("Basic ")) return false;
  try {
    const decoded = atob(header.slice(6)); const separator = decoded.indexOf(":");
    if (separator < 0) return false;
    const supplied = decoded.slice(separator + 1);
    if (supplied.length !== password.length) return false;
    let mismatch = 0; for (let i = 0; i < password.length; i++) mismatch |= supplied.charCodeAt(i) ^ password.charCodeAt(i);
    return mismatch === 0;
  } catch { return false; }
}
function cloudRoomUnauthorized() { return new Response("Protected development page", { status: 401, headers: { "WWW-Authenticate": 'Basic realm="Cloud Room Redesign MVP", charset="UTF-8"', "Cache-Control": "no-store" } }); }
function cloudRoomJson(body, status = 200) { return Response.json(body, { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } }); }
function base64ToBytes(value) { const raw = atob(value); const bytes = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i); return bytes; }
function bytesToBase64(bytes) { let raw = ""; const chunk = 0x8000; for (let i = 0; i < bytes.length; i += chunk) raw += String.fromCharCode(...bytes.subarray(i, i + chunk)); return btoa(raw); }
async function normalizeCloudRoomImage(result) {
  if (result instanceof ArrayBuffer) { const bytes = new Uint8Array(result); if (!bytes.length) throw new Error("workers_ai_image_empty"); return bytes; }
  if (result instanceof Uint8Array) { if (!result.length) throw new Error("workers_ai_image_empty"); return result; }
  if (result && typeof result.arrayBuffer === "function") { const bytes = new Uint8Array(await result.arrayBuffer()); if (!bytes.length) throw new Error("workers_ai_image_empty"); return bytes; }
  const image = result?.image ?? result?.result?.image ?? result?.output?.image;
  if (typeof image === "string") { const bytes = base64ToBytes(image.includes(",") ? image.split(",", 2)[1] : image); if (!bytes.length) throw new Error("workers_ai_image_empty"); return bytes; }
  throw new Error("workers_ai_image_missing");
}
async function reserveCloudRoomBudget(env, requestId, room, style, guestKey, sourceWidth, sourceHeight, inputWidth, inputHeight, outputWidth, outputHeight, now) {
  if (!env.DB) return { ok: false, error: "budget_storage_unavailable" };
  if (!guestKey) return { ok: false, error: "guest_session_required" };
  const day = now.toISOString().slice(0, 10);
  await env.DB.prepare("INSERT OR IGNORE INTO cloud_room_budget_daily(day,reserved_neurons,updated_at) VALUES(?,?,?)").bind(day, 0, now.toISOString()).run();
  await env.DB.prepare("INSERT OR IGNORE INTO cloud_room_guest_daily(day,guest_key,reserved_neurons,request_count,updated_at) VALUES(?,?,?,?,?)").bind(day, guestKey, 0, 0, now.toISOString()).run();
  const inserted = await env.DB.prepare("INSERT OR IGNORE INTO cloud_room_requests(request_id,day,room_type,style,output_size,source_width,source_height,input_width,input_height,output_width,output_height,estimated_neurons,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) RETURNING request_id").bind(requestId, day, room, style, outputWidth * 10000 + outputHeight, sourceWidth, sourceHeight, inputWidth, inputHeight, outputWidth, outputHeight, CLOUD_ROOM_ESTIMATED_NEURONS, "reserved", now.toISOString(), now.toISOString()).first();
  if (!inserted?.request_id) return { ok: false, error: "duplicate_request" };
  const guestReserved = await env.DB.prepare("UPDATE cloud_room_guest_daily SET reserved_neurons=reserved_neurons+?,request_count=request_count+1,updated_at=? WHERE day=? AND guest_key=? AND request_count<? RETURNING request_count").bind(CLOUD_ROOM_ESTIMATED_NEURONS, now.toISOString(), day, guestKey, CLOUD_ROOM_GUEST_DAILY_LIMIT).first();
  if (!guestReserved?.request_count) { await env.DB.prepare("UPDATE cloud_room_requests SET status=?,error_code=?,updated_at=? WHERE request_id=?").bind("rejected", "guest_daily_limit_exceeded", now.toISOString(), requestId).run(); return { ok: false, error: "guest_daily_limit_exceeded" }; }
  const reserved = await env.DB.prepare("UPDATE cloud_room_budget_daily SET reserved_neurons=reserved_neurons+?,updated_at=? WHERE day=? AND reserved_neurons+?<=? RETURNING reserved_neurons").bind(CLOUD_ROOM_ESTIMATED_NEURONS, now.toISOString(), day, CLOUD_ROOM_ESTIMATED_NEURONS, cloudRoomDailyBudget(env)).first();
  if (!reserved?.reserved_neurons) { await env.DB.prepare("UPDATE cloud_room_requests SET status=?,error_code=?,updated_at=? WHERE request_id=?").bind("rejected", "daily_budget_exceeded", now.toISOString(), requestId).run(); return { ok: false, error: "daily_budget_exceeded" }; }
  return { ok: true, reservedNeurons: reserved.reserved_neurons };
}
async function updateCloudRoomRequest(env, requestId, status, elapsedMs, errorCode = null) { if (!env.DB) return; try { await env.DB.prepare("UPDATE cloud_room_requests SET status=?,elapsed_ms=?,error_code=?,updated_at=? WHERE request_id=?").bind(status, elapsedMs, errorCode, new Date().toISOString(), requestId).run(); } catch { /* do not expose image data */ } }
async function handleCloudRoomRedesign(request, env) {
  if (cloudRoomRequiresAuth(env) && !cloudRoomAuth(request, env)) return cloudRoomUnauthorized();
  if (request.method !== "POST") return cloudRoomJson({ error: "method_not_allowed" }, 405);
  if (String(env.CLOUD_ROOM_AI_ENABLED).toLowerCase() !== "true" || !env.AI) return cloudRoomJson({ error: "ai_disabled" }, 503);
  let body; try { body = await request.json(); } catch { return cloudRoomJson({ error: "invalid_input" }, 422); }
  const requestId = typeof body?.requestId === "string" && /^[a-zA-Z0-9-]{16,80}$/.test(body.requestId) ? body.requestId : "";
  const room = typeof body?.room === "string" ? body.room : ""; const style = typeof body?.style === "string" ? body.style : ""; const imageBase64 = typeof body?.imageBase64 === "string" ? body.imageBase64 : ""; const width = Number(body?.width); const height = Number(body?.height); const sourceWidth = Number(body?.sourceWidth); const sourceHeight = Number(body?.sourceHeight);
  const output = Number.isInteger(width) && Number.isInteger(height) ? selectFluxOutputDimensions(width, height) : null;
  if (!requestId || !CLOUD_ROOM_ROOMS.has(room) || !CLOUD_ROOM_STYLES.has(style) || !Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 || width > 511 || height > 511 || !Number.isInteger(sourceWidth) || !Number.isInteger(sourceHeight) || sourceWidth < 1 || sourceHeight < 1 || !output || imageBase64.length < 100 || imageBase64.length > 2_200_000) return cloudRoomJson({ error: "invalid_input" }, 422);
  const guestToken = cloudRoomGuestCookie(request);
  const guestKey = guestToken ? await cloudRoomGuestKey(guestToken) : null;
  const reservation = await reserveCloudRoomBudget(env, requestId, room, style, guestKey, sourceWidth, sourceHeight, width, height, output.width, output.height, new Date());
  if (!reservation.ok) return cloudRoomJson({ error: reservation.error }, reservation.error === "daily_budget_exceeded" || reservation.error === "guest_daily_limit_exceeded" ? 429 : reservation.error === "guest_session_required" ? 401 : reservation.error === "duplicate_request" ? 409 : 503);
  const started = Date.now();
  try {
    const inputBytes = base64ToBytes(imageBase64);
    const form = new FormData();
    form.append("prompt", cloudRoomPrompt(room, style));
    form.append("input_image_0", new Blob([inputBytes], { type: "image/jpeg" }), "room.jpg");
    form.append("width", String(output.width));
    form.append("height", String(output.height));
    const formResponse = new Response(form);
    const result = await env.AI.run(CLOUD_ROOM_MODEL, { multipart: { body: formResponse.body, contentType: formResponse.headers.get("content-type") } });
    const image = await normalizeCloudRoomImage(result); const elapsedMs = Date.now() - started; await updateCloudRoomRequest(env, requestId, "completed", elapsedMs);
    return cloudRoomJson({ imageDataUrl: `data:image/jpeg;base64,${bytesToBase64(image)}`, elapsedMs, requestId, inputWidth: width, inputHeight: height, outputWidth: output.width, outputHeight: output.height, sourceWidth, sourceHeight });
  } catch (error) {
    const elapsedMs = Date.now() - started; await updateCloudRoomRequest(env, requestId, "failed", elapsedMs, "workers_ai_failed");
    return cloudRoomJson({ error: "generation_failed", detail: String(error?.message ?? "Cloud generation failed").slice(0, 180), elapsedMs, requestId }, 502);
  }
}

export default {
  async fetch(request, env) {
    const secureUrl = httpsRedirectFor(request.url);
    if (secureUrl) return new Response(null, { status: httpsRedirectStatus(request.method), headers: { Location: secureUrl, "Cache-Control": "public, max-age=3600" } });
    const path = new URL(request.url).pathname;
    if (path === '/dev/cloud-room-redesign' || path === '/dev/cloud-room-redesign/') {
      if (cloudRoomRequiresAuth(env) && !cloudRoomAuth(request, env)) return cloudRoomUnauthorized();
    }
    if (path === '/api/cloud-room-redesign') return handleCloudRoomRedesign(request, env);
    if (path.startsWith('/api/')) {
      const json = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
      if (path === '/api/auth/config' && request.method === 'GET') return authJson({sign_in_ready: Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET && authSecret(env))});
      if (path === '/api/auth/google/start' && request.method === 'GET') return handleGoogleAuthStart(request, env).catch(error => authJson({ error: 'google_auth_start_failed', detail: String(error?.message ?? 'unknown').slice(0, 160) }, 500));
      if (path === '/api/auth/google/callback' && request.method === 'GET') return handleGoogleAuthCallback(request, env).catch(error => authJson({ error: 'google_auth_callback_failed', detail: String(error?.message ?? 'unknown').slice(0, 160) }, 500));
      if (path === '/api/auth/me' && request.method === 'GET') return handleAuthMe(request, env);
      if (path === '/api/auth/logout' && request.method === 'POST') { const headers = new Headers({ 'Cache-Control': 'no-store' }); for (const cookie of [authClearCookie(AUTH_SESSION_COOKIE), authClearCookie(AUTH_HINT_COOKIE, false), authClearCookie(AUTH_STATE_COOKIE)]) headers.append('Set-Cookie', cookie); return new Response(null, { status: 204, headers }); }
      if (path === '/api/pay/plan' && request.method === 'GET') return json({plan:'free', remaining:0, plans:[]});
      if (path === '/api/pay/status' && request.method === 'GET') return json({keysBound:false,mode:'test'});
      if (path === '/api/generations' && request.method === 'POST') return json({error:'sign_in_required',detail:'Sign in is required before requesting a replacement.'},401);
      if (path === '/api/_site/events' && request.method === 'POST') {
        let data;
        try { data = await request.json(); } catch { return json({error:'invalid_input'},422); }
        const name = data?.name, eventPath = data?.path, props = data?.props ?? {};
        // Payment outcomes can only be recorded by a verified server-side payment callback.
        if (['purchase','checkout_started','checkout_completed','refund'].includes(name)) return json({error:'server_event_only'},400);
        if (typeof name !== 'string' || !/^[a-z][a-z0-9_]{0,63}$/.test(name) || typeof eventPath !== 'string' || !eventPath.startsWith('/') || eventPath.length > 2048 || !props || typeof props !== 'object' || Array.isArray(props)) return json({error:'invalid_input'},422);
        let serialized;
        try { serialized = JSON.stringify(props); } catch { return json({error:'invalid_input'},422); }
        if (serialized.length > 8192) return json({error:'invalid_input'},422);
        // Anonymous telemetry is best-effort: static preview/test Workers may
        // not have a database binding. Do not make a visitor action fail just
        // because aggregate event storage is unavailable.
        if (!env.DB) return json({accepted:true,stored:false});
        const id = 'evt_' + Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2,'0')).join('');
        try {
          await env.DB.prepare('INSERT INTO shipsite_events (id,name,path,props,occurred_at,sid) VALUES (?,?,?,?,?,?)').bind(id,name,eventPath,serialized,new Date().toISOString(),typeof data.sid === 'string' ? data.sid.slice(0,128) : null).run();
          return json({id,stored:true});
        } catch {
          // Analytics is best-effort; a storage outage must not break the visitor action.
          return json({accepted:true,stored:false});
        }
      }
      if (path === '/api/_site/contact' && request.method === 'POST') {
        let data;
        try { data = await request.json(); } catch { return json({error:'invalid_input'},422); }
        const name = typeof data?.name === 'string' ? data.name.trim() : '';
        const email = typeof data?.email === 'string' ? data.email.trim() : '';
        const message = typeof data?.message === 'string' ? data.message.trim() : '';
        if (name.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || message.length < 3 || message.length > 10000) return json({error:'invalid_input'},422);
        if (!env.DB) return json({error:'storage_unavailable'},503);
        try {
          const id = 'msg_' + Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2,'0')).join('');
          const payload = JSON.stringify({name,email,message});
          await env.DB.prepare('INSERT INTO shipsite_contact_messages (id,path,payload,created_at) VALUES (?,?,?,?)').bind(id, new URL(request.url).pathname, payload, new Date().toISOString()).run();
          return json({stored:true,id});
        }
        catch { return json({error:'storage_unavailable'},503); }
      }
      return json({error:'not_found'},404);
    }
    let response = await env.ASSETS.fetch(request);
    if (cloudRoomRequiresAuth(env) === false && (path === "/" || path === "/dev/cloud-room-redesign" || path === "/dev/cloud-room-redesign/") && !cloudRoomGuestCookie(request)) response = cloudRoomSetGuestCookie(response, cloudRoomNewGuestCookie());
    const headers = new Headers(response.headers);
    const cacheControl = cacheControlFor(new URL(request.url).pathname, response.status);
    if (cacheControl) headers.set("Cache-Control", cacheControl);
    // The assets layer answers a miss (404) with no Content-Type header at
    // all. Paired with the nosniff header this worker always sets, firefox
    // reports any such script/style miss as `blocked due to MIME type ("")
    // mismatch` — which reads like a serving bug and buried a propagation
    // 404 behind a MIME mystery (run_2873ca24-9c0-infra, 2026-08-12). A body
    // without a declared type is served as plain text, so the block message
    // names an honest type and the 404 stays diagnosable as a 404.
    if (!headers.has("Content-Type")) headers.set("Content-Type", "text/plain; charset=utf-8");
    const preview = env.SHIPSITE_ENVIRONMENT === "preview";
    headers.set("Content-Security-Policy", `base-uri 'self'; object-src 'none'; frame-src 'self' https://www.youtube-nocookie.com; frame-ancestors ${preview ? "https://shipsite.ai https://www.shipsite.ai" : "'none'"}; form-action 'self' https://accounts.google.com https://connect.stripe.com`);
    headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
    headers.set("X-Content-Type-Options", "nosniff");
    if (!preview) headers.set("X-Frame-Options", "DENY");
    else headers.delete("X-Frame-Options");
    headers.set("Referrer-Policy", referrerPolicyFor(request.url));
    headers.set("Permissions-Policy", "camera=(), microphone=(self), geolocation=()");
    if (env.CF_VERSION_METADATA?.id) headers.set("X-Shipsite-Worker-Version", env.CF_VERSION_METADATA.id);
    const enforceScriptSrc = String(env.CSP_SCRIPT_SRC ?? "").toLowerCase() === "enforce";
    if (enforceScriptSrc && (headers.get("Content-Type") ?? "").toLowerCase().includes("text/html")) {
      const manifest = await loadCspManifest(env, request.url);
      // Unknown paths serve the exported 404 page, so its hashes are the
      // right ones for every 404 response regardless of the requested path.
      const routeKey = response.status === 404 ? "/404" : cspRouteKey(new URL(request.url).pathname);
      const hashes = manifest?.routes?.[routeKey];
      if (Array.isArray(hashes)) {
        const hosts = Array.isArray(manifest.hosts) ? manifest.hosts : [];
        const scriptSrc = ["script-src 'self' 'wasm-unsafe-eval' blob:", ...hosts, ...hashes.map((hash) => `'${hash}'`)].join(" ");
        headers.set("Content-Security-Policy", `${headers.get("Content-Security-Policy")}; ${scriptSrc}; worker-src 'self' blob:`);
      } else if (manifest) {
        console.warn(`csp-route-unmapped:${routeKey} — withholding script-src (fail-open)`);
      }
    }
    const status = permanentRedirectStatus(response.status);
    return new Response(response.body, { status, statusText: status === response.status ? response.statusText : "Permanent Redirect", headers });
  },
};

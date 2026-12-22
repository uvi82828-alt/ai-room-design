"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { ROOM_OPTIONS, STYLE_OPTIONS } from "../../lib/cloud-room-options";

type RoomType = (typeof ROOM_OPTIONS)[number]["id"];
const ROOMS = ROOM_OPTIONS;
const STYLES = STYLE_OPTIONS;
const MAX_FILE_BYTES = 12 * 1024 * 1024;
const MAX_MODEL_EDGE = 511;
const FLUX_OUTPUT_LONG_EDGE = 1024;
const FLUX_OUTPUT_MIN_EDGE = 256;

type ModelDimensions = { width: number; height: number };
function selectFluxOutputDimensions(width: number, height: number): ModelDimensions {
  const long = Math.max(width, height);
  const short = Math.min(width, height);
  const scaledShort = Math.round((short / long) * FLUX_OUTPUT_LONG_EDGE / 16) * 16;
  if (scaledShort < FLUX_OUTPUT_MIN_EDGE) throw new Error("This photo aspect ratio is outside the supported FLUX output range.");
  return width >= height ? { width: FLUX_OUTPUT_LONG_EDGE, height: scaledShort } : { width: scaledShort, height: FLUX_OUTPUT_LONG_EDGE };
}

type Phase = "idle" | "processing" | "ready" | "error";
type PreparedImage = { imageBase64: string; width: number; height: number; sourceWidth: number; sourceHeight: number; outputWidth: number; outputHeight: number; letterbox: boolean };
type Result = { imageDataUrl: string; elapsedMs: number; requestId: string; apiWidth: number; apiHeight: number; returnedWidth: number; returnedHeight: number };

function randomId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `room-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function formatElapsed(ms: number) {
  return `${(ms / 1000).toFixed(1)} s`;
}

function looksLikeLetterbox(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return false;
  const w = canvas.width; const h = canvas.height;
  const sampleH = Math.max(2, Math.floor(h * 0.06));
  const top = ctx.getImageData(0, 0, w, sampleH).data;
  const bottom = ctx.getImageData(0, h - sampleH, w, sampleH).data;
  const flat = (data: Uint8ClampedArray) => {
    let min = 255; let max = 0; let total = 0;
    for (let i = 0; i < data.length; i += 16) { const v = (data[i] + data[i + 1] + data[i + 2]) / 3; min = Math.min(min, v); max = Math.max(max, v); total += v; }
    const mean = total / Math.max(1, Math.ceil(data.length / 16));
    return max - min < 14 && mean > 55 && mean < 230;
  };
  return flat(top) || flat(bottom);
}

async function prepareImage(file: File) {
  const bitmap = await createImageBitmap(file);
  const sourceWidth = bitmap.width; const sourceHeight = bitmap.height;
  const output = selectFluxOutputDimensions(sourceWidth, sourceHeight);
  const scale = Math.min(1, MAX_MODEL_EDGE / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width; canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) { bitmap.close(); throw new Error("The browser could not prepare this image."); }
  context.drawImage(bitmap, 0, 0, width, height);
  const letterbox = looksLikeLetterbox(canvas);
  const preview = canvas.toDataURL("image/jpeg", 0.88);
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error("The browser could not encode this image.")), "image/jpeg", 0.88));
  bitmap.close();
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return { preview, imageBase64: btoa(binary), width, height, sourceWidth, sourceHeight, outputWidth: output.width, outputHeight: output.height, letterbox };
}

async function readImageDimensions(dataUrl: string): Promise<ModelDimensions> {
  const image = new Image();
  await new Promise<void>((resolve, reject) => { image.onload = () => resolve(); image.onerror = () => reject(new Error("The generated image could not be decoded.")); image.src = dataUrl; });
  return { width: image.naturalWidth, height: image.naturalHeight };
}

export function CloudRoomRedesignPage({ config, route, embedded = false }: { config: Parameters<typeof SiteHeader>[0]["config"]; route: { path: string }; embedded?: boolean }) {
  const galleryRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const generatingRef = useRef(false);
  const abortReasonRef = useRef<"user" | "timeout" | null>(null);
  const timeoutRef = useRef<number | null>(null);
  const startedRef = useRef(0);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [prepared, setPrepared] = useState<PreparedImage | null>(null);
  const [room, setRoom] = useState<RoomType>("Living Room");
  const [style, setStyle] = useState<(typeof STYLES)[number]["id"]>("Modern");
  const [phase, setPhase] = useState<Phase>("idle");
  const [message, setMessage] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [split, setSplit] = useState(50);
  const [now, setNow] = useState(0);

  useEffect(() => {
    if (phase !== "processing") return;
    const timer = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, [phase]);

  const liveElapsed = phase === "processing" && startedRef.current ? Date.now() - startedRef.current : elapsedMs;
  const canGenerate = Boolean(prepared) && phase !== "processing";
  const roomPrimary = ROOMS.slice(0,5); const roomMore = ROOMS.slice(5); const stylePrimary = STYLES.slice(0,5); const styleMore = STYLES.slice(5);
  const title = useMemo(() => `${room} · ${style}`, [room, style]);

  async function choose(next?: File) {
    if (!next) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(next.type)) { setPhase("error"); setMessage("Choose a JPG, PNG, or WebP room photo."); return; }
    if (next.size > MAX_FILE_BYTES) { setPhase("error"); setMessage("This image is larger than 12 MB."); return; }
    try {
      const nextPrepared = await prepareImage(next);
      setFile(next); setPreview(nextPrepared.preview); setPrepared(nextPrepared); setResult(null); setSplit(50); setPhase("ready");
      setMessage(nextPrepared.letterbox ? "The image has large uniform borders. Consider cropping them before generation." : "Working copy ready. EXIF metadata was removed from the cloud-bound copy.");
    } catch (error) { setPhase("error"); setMessage(error instanceof Error ? error.message : "This image could not be prepared."); }
  }

  function clearPhoto() {
    abortRef.current?.abort(); setFile(null); setPreview(""); setPrepared(null); setResult(null); setPhase("idle"); setMessage("");
    if (galleryRef.current) galleryRef.current.value = "";
    if (cameraRef.current) cameraRef.current.value = "";
  }

  async function generate() {
    if (!prepared || !file || phase === "processing" || generatingRef.current) return;
    generatingRef.current = true;
    const requestId = randomId(); const controller = new AbortController(); abortRef.current = controller; abortReasonRef.current = null; startedRef.current = Date.now(); setNow(Date.now()); setElapsedMs(0); setResult(null); setPhase("processing"); setMessage("Cloud generation is running. No artificial percentage progress is shown.");
    timeoutRef.current = window.setTimeout(() => { abortReasonRef.current = "timeout"; controller.abort(); }, 120_000);
    try {
      const response = await fetch(`${window.location.origin}/api/cloud-room-redesign`, { method: "POST", credentials: "same-origin", signal: controller.signal, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ requestId, imageBase64: prepared.imageBase64, width: prepared.width, height: prepared.height, sourceWidth: prepared.sourceWidth, sourceHeight: prepared.sourceHeight, room, style }) });
      const payload = await response.json().catch(() => ({}));
      const duration = Date.now() - startedRef.current; setElapsedMs(duration);
      if (!response.ok) throw new Error(payload?.error ?? `Generation failed (HTTP ${response.status})`);
      if (typeof payload.imageDataUrl !== "string") throw new Error("Generation returned no image.");
      const returned = await readImageDimensions(payload.imageDataUrl);
      if (controller.signal.aborted) return;
      setResult({ imageDataUrl: payload.imageDataUrl, elapsedMs: Number(payload.elapsedMs ?? duration), requestId, apiWidth: Number(payload.outputWidth), apiHeight: Number(payload.outputHeight), returnedWidth: returned.width, returnedHeight: returned.height }); setPhase("ready"); setMessage("Generation complete. Review the Before / After result below.");
    } catch (error) {
      const duration = Date.now() - startedRef.current; setElapsedMs(duration);
      if (error instanceof DOMException && error.name === "AbortError") {
        setPhase("ready");
        setMessage(abortReasonRef.current === "timeout" ? "The browser stopped waiting after 120 seconds. The server-side model request may still complete; no automatic retry was made." : "Waiting stopped. The server-side model request may still complete; no automatic retry was made.");
      } else { setPhase("error"); setMessage(error instanceof Error ? `${error.message} No automatic retry was made; retrying manually may create a new billable request.` : "Generation failed. No automatic retry was made."); }
    } finally {
      if (timeoutRef.current !== null) window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null; abortRef.current = null; generatingRef.current = false; abortReasonRef.current = null;
    }
  }

  function stopWaiting() { abortReasonRef.current = "user"; abortRef.current?.abort(); }
  function download() {
    if (!result) return;
    const link = document.createElement("a"); link.href = result.imageDataUrl; link.download = `cloud-room-${room.toLowerCase().replaceAll(" ", "-")}-${style.toLowerCase().replaceAll(" ", "-")}.jpg`; link.click();
  }

  return <>{!embedded && <SiteHeader config={config} currentPath={route.path} />}<main className={`cloud-room-page${embedded ? " is-embedded" : ""}`}><div className="shell cloud-room-shell">
    {!embedded && <>
      <p className="home-eyebrow">AI Room Design</p>
      <h1>Reimagine your room.</h1>
      <p className="cloud-room-lede">Upload a real room photo, choose the room and design direction, then compare a generated redesign before you make a change. Your working copy is processed by Cloudflare Workers AI and is not saved to this site's R2, D1, or KV.</p>
      <div className="cloud-room-notice" role="note"><strong>Cloud processing disclosure</strong><span>This is not the private browser tool. A cleaned working copy leaves your device for cloud inference. Do not upload a room photo unless you have permission to process it.</span></div>
    </>}
    <section className="cloud-room-card">
      <div className="cloud-room-upload" data-has-photo={preview ? "yes" : "no"} role="button" tabIndex={0} aria-label={preview ? "Replace room photo" : "Upload a room photo"} onClick={event => { if ((event.target as HTMLElement).closest("label,button,input")) return; galleryRef.current?.click(); }} onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); galleryRef.current?.click(); } }}>
        {preview ? <img src={preview} alt="Prepared room photo preview" /> : <div className="cloud-room-empty"><strong>Upload a room photo</strong><span>JPG, PNG or WebP · max 12 MB · camera or photo library supported</span></div>}
        <input id="cloud-room-gallery-input" ref={galleryRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={event => { void choose(event.currentTarget.files?.[0]); }} />
        <input id="cloud-room-camera-input" ref={cameraRef} type="file" accept="image/jpeg,image/png,image/webp" capture="environment" onChange={event => { void choose(event.currentTarget.files?.[0]); }} />
        <div className="cloud-room-upload-actions"><label className="cloud-room-upload-button" htmlFor="cloud-room-gallery-input">Choose from gallery</label><label className="cloud-room-camera-button" htmlFor="cloud-room-camera-input">Take photo</label></div>
        {file && <button type="button" className="cloud-room-remove" onClick={clearPhoto}>Remove</button>}
      </div>
      <div className="cloud-room-controls">
        <label>Room type<select value={room} onChange={event => setRoom(event.target.value as RoomType)}>{roomPrimary.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}<optgroup label="More">{roomMore.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</optgroup></select></label>
        <label>Design style<select value={style} onChange={event => setStyle(event.target.value as (typeof STYLES)[number]["id"])}>{stylePrimary.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}<optgroup label="More">{styleMore.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</optgroup></select></label>
        {prepared && <p className="cloud-room-meta">Original: {prepared.sourceWidth}×{prepared.sourceHeight}px · prepared input: {prepared.width}×{prepared.height}px · API output: {prepared.outputWidth}×{prepared.outputHeight}px · no stretch or letterbox added</p>}
        <button type="button" className="cloud-room-generate" disabled={!canGenerate} onClick={() => { void generate(); }}>{phase === "processing" ? "Generating…" : result ? "Generate again" : "Generate"}</button>
        {phase === "processing" && <button type="button" className="cloud-room-cancel" onClick={stopWaiting}>Stop waiting</button>}
        {message && <p className={`cloud-room-message ${phase === "error" ? "is-error" : ""}`} role={phase === "error" ? "alert" : "status"}>{message}</p>}
      </div>
    </section>
    {phase === "processing" && <p className="cloud-room-timing" aria-live="polite">Waiting for the server result · {formatElapsed(liveElapsed)} · {now ? "live" : "starting"}</p>}
    {result && <section className="cloud-room-result" aria-labelledby="cloud-room-result-title">
      <div className="cloud-room-result-head"><div><p className="home-eyebrow">Before / After</p><h2 id="cloud-room-result-title">{title}</h2><p className="cloud-room-meta">Original: {prepared?.sourceWidth}×{prepared?.sourceHeight}px · prepared input: {prepared?.width}×{prepared?.height}px · API request: {result.apiWidth}×{result.apiHeight}px · returned/download: {result.returnedWidth}×{result.returnedHeight}px</p></div><div className="cloud-room-result-actions"><span>Server time: {formatElapsed(result.elapsedMs)}</span><button type="button" onClick={download}>Download image</button></div></div>
      <div className="cloud-room-slider" style={{ "--split": `${split}%`, aspectRatio: `${result.returnedWidth}/${result.returnedHeight}` } as CSSProperties}><img src={preview} alt="Before: prepared room photo" /><div className="cloud-room-after"><img src={result.imageDataUrl} alt={`After: ${title} room redesign`} /></div><div className="cloud-room-divider" aria-hidden="true" /><label className="cloud-room-range-label">Before / After slider<input aria-label="Before and After position" type="range" min="0" max="100" value={split} onChange={event => setSplit(Number(event.target.value))} /></label></div>
      <p className="cloud-room-disclaimer">Concept image only. Doors, windows, walls and perspective are not guaranteed to remain exact. Verify dimensions and materials before making a purchase or construction decision.</p>
    </section>}
  </div></main>{!embedded && <SiteFooter config={config} />}</>;
}

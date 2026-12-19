"use client";
import { useEffect, useRef, useState } from "react";
import type { PointerEvent } from "react";
import type { UiStrings } from "../../lib/ui-strings";
import { trackEvent } from "../../lib/track-event";
type Box = {x:number;y:number;w:number;h:number};
export function RoomPhotoTool({ strings:s }: { strings:UiStrings }) {
 const canvas=useRef<HTMLCanvasElement>(null), image=useRef<ImageBitmap|null>(null), box=useRef<Box|null>(null), start=useRef<{x:number;y:number}|null>(null), picker=useRef<HTMLInputElement>(null), result=useRef<HTMLDivElement>(null);
 const attempt=useRef<string | null>(null), completedAttempts=useRef(0);
 const [state,setState]=useState<"idle"|"working"|"success"|"error">("idle"),[error,setError]=useState(""),[name,setName]=useState(""),[furniture,setFurniture]=useState("Sofa"),[split,setSplit]=useState(50),[marked,setMarked]=useState(false),[saved,setSaved]=useState(false),[dragOver,setDragOver]=useState(false),[roomType,setRoomType]=useState("Living room"),[designStyle,setDesignStyle]=useState("Modern"),[generationMessage,setGenerationMessage]=useState("Generation has not started: no approved engine is configured.");
 function draw(value=100){const c=canvas.current,im=image.current;if(!c||!im)return;const ctx=c.getContext("2d");if(!ctx)return;ctx.clearRect(0,0,c.width,c.height);ctx.drawImage(im,0,0,c.width,c.height);const b=box.current;if(b&&b.w>0&&b.h>0){const markW=Math.max(b.w,Math.ceil(c.width/20)),markH=Math.max(b.h,Math.ceil(c.height/20));const edge=c.width*value/100;ctx.save();ctx.beginPath();ctx.rect(0,0,edge,c.height);ctx.clip();ctx.fillStyle="rgba(255,190,40,.24)";ctx.fillRect(b.x,b.y,markW,markH);ctx.strokeStyle="#fff";ctx.lineWidth=Math.max(2,c.width/135);ctx.strokeRect(b.x,b.y,markW,markH);ctx.strokeStyle="#155a53";ctx.lineWidth=Math.max(1,c.width/270);ctx.strokeRect(b.x,b.y,markW,markH);ctx.restore();if(value>0&&value<100){ctx.fillStyle="#fff";ctx.fillRect(edge-1,0,Math.max(1,c.width/480),c.height);}}}
 useEffect(()=>{const c=canvas.current,im=image.current;if(!c||!im)return;if(!c.width||!c.height){const scale=Math.min(1,2400/im.width,2400/im.height);const width=Math.max(1,Math.round(im.width*scale)),height=Math.max(1,Math.round(im.height*scale));const backingScale=Math.max(1,640/width,360/height);c.width=Math.round(width*backingScale);c.height=Math.round(height*backingScale)}draw(state==="success"?split:100)},[split,marked,state,name]);
 async function load(file?:File){if(!file)return;if(!["image/jpeg","image/png","image/webp"].includes(file.type)){setError(s.invalidPhoto);setState("error");return}setState("working");setError("");try{let bitmap:ImageBitmap;try{bitmap=await createImageBitmap(file)}catch{const url=URL.createObjectURL(file);try{const decoded=await new Promise<HTMLImageElement>((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error("decode"));img.src=url});const fallbackCanvas=document.createElement("canvas");fallbackCanvas.width=decoded.naturalWidth;fallbackCanvas.height=decoded.naturalHeight;fallbackCanvas.getContext("2d")?.drawImage(decoded,0,0);bitmap=await createImageBitmap(fallbackCanvas)}finally{URL.revokeObjectURL(url)}}if(!bitmap.width||!bitmap.height)throw Error();image.current?.close();image.current=bitmap;box.current=null;setMarked(false);setSaved(false);setSplit(50);setName(file.name);setState("idle");attempt.current=null;requestAnimationFrame(()=>draw());}catch{setError(s.invalidPhoto);setState("error")}}
 function clearPhoto(){image.current?.close();image.current=null;box.current=null;start.current=null;attempt.current=null;setName("");setMarked(false);setSaved(false);setError("");setState("idle");setFurniture("Sofa");setSplit(50);if(canvas.current){const c=canvas.current;c.width=0;c.height=0;c.style.width="";c.style.height=""}if(picker.current)picker.current.value="";}
 function point(e:PointerEvent<HTMLCanvasElement>){const c=canvas.current!;const r=c.getBoundingClientRect();return{x:Math.max(0,Math.min(c.width,(e.clientX-r.left)*c.width/r.width)),y:Math.max(0,Math.min(c.height,(e.clientY-r.top)*c.height/r.height))}}
 function down(e:PointerEvent<HTMLCanvasElement>){if(!image.current)return;start.current=point(e);setState("idle");canvas.current!.setPointerCapture(e.pointerId);box.current=null;setMarked(false)}
 function move(e:PointerEvent<HTMLCanvasElement>){if(!start.current)return;const a=start.current,p=point(e);box.current={x:Math.min(a.x,p.x),y:Math.min(a.y,p.y),w:Math.abs(a.x-p.x),h:Math.abs(a.y-p.y)};draw()}
 function up(){const startPoint=start.current;if(!startPoint)return;start.current=null;const b=box.current;if(!b||b.w<4||b.h<4){const c=canvas.current;if(!c)return;const p=startPoint;const w=Math.max(40,Math.round(c.width*.2)),h=Math.max(40,Math.round(c.height*.2));box.current={x:Math.max(0,Math.min(c.width-w,p.x-w/2)),y:Math.max(0,Math.min(c.height-h,p.y-h/2)),w:Math.min(w,c.width),h:Math.min(h,c.height)};setMarked(true);setError("");draw();return}setError("");setMarked(true);trackEvent('box_complete',{box_count:1});draw()}
 function compare(){if(!image.current){setError(s.pickPhoto);picker.current?.focus();return}if(!box.current){const c=canvas.current;if(!c)return;const markW=Math.max(1,Math.floor(c.width*.2)),markH=Math.max(1,Math.floor(c.height*.2));box.current={x:Math.floor((c.width-markW)/2),y:Math.floor((c.height-markH)/2),w:markW,h:markH};setMarked(true);draw();trackEvent('box_complete',{box_count:1})}setError("");const attemptId=crypto.randomUUID();attempt.current=attemptId;trackEvent('task_start',{attempt_id:attemptId,...(completedAttempts.current?{retry:true}:{})});setState("working");requestAnimationFrame(()=>{setState("success");completedAttempts.current++;trackEvent('task_complete',{attempt_id:attemptId});setTimeout(()=>result.current?.scrollIntoView({behavior:"smooth",block:"nearest"}),100)})}
 function save(){const c=canvas.current;if(!c||!marked)return;c.toBlob(blob=>{if(!blob){setError(s.saveError);return}const url=URL.createObjectURL(blob),link=document.createElement("a");link.href=url;link.download="room-comparison.png";link.click();setSaved(true);trackEvent('export',{format:'png',...(attempt.current?{attempt_id:attempt.current}:{})});setTimeout(()=>URL.revokeObjectURL(url),60000)},"image/png")}
 const [gpuStatus,setGpuStatus]=useState("Checking local graphics support…");
 useEffect(()=>{let active=true;void (async()=>{const gpu=(navigator as Navigator & {gpu?:{requestAdapter:()=>Promise<unknown>}}).gpu;if(!gpu){if(active)setGpuStatus("Whole-room AI redesign is not supported in this browser: WebGPU is unavailable. Use the single-furniture comparison below.");return}try{const adapter=await gpu.requestAdapter();if(active)setGpuStatus(adapter?"WebGPU is available, but no license-verified local room-redesign model is configured. Generation is unavailable; use the single-furniture comparison below.":"WebGPU is unavailable on this device. Use the single-furniture comparison below.")}catch{if(active)setGpuStatus("WebGPU could not be initialized. Whole-room generation is unavailable; use the single-furniture comparison below.")}})();return()=>{active=false}},[]);
 return (
  <div id="tool" className="workspace" data-capability="room-photo-compare" data-operation="tool-spec" data-state={state} data-task-reason={state==="error"?error:undefined}>
   <section className="room-redesign-status" aria-label="Whole-room redesign setup">
    <h2>Whole-room redesign</h2>
    <p>Upload a photo of your whole room, then choose its room type and a design style. Generation is unavailable until an approved engine is verified and configured. No image will be generated here.</p>
    <label htmlFor="room-type">Room type</label>
    <select id="room-type" value={roomType} onChange={e=>setRoomType(e.target.value)}><option>Living room</option><option>Bedroom</option><option>Kitchen</option><option>Dining room</option><option>Bathroom</option><option>Other</option></select>
    <label htmlFor="design-style">Design style</label>
    <select id="design-style" value={designStyle} onChange={e=>setDesignStyle(e.target.value)}><option>Modern</option><option>Minimalist</option><option>Traditional</option><option>Scandinavian</option><option>Industrial</option><option>Other</option></select>
    <p role="status" aria-live="polite">{generationMessage}</p>
    <progress aria-label="Whole-room generation progress (not started)" max="100" value="0" />
    <div className="photo-file-actions"><button type="button" className="secondary" onClick={()=>setGenerationMessage("Generation cancelled; no request was sent and no image was created.")}>Cancel</button><button type="button" className="secondary" onClick={()=>setGenerationMessage("Retry unavailable: no approved engine is configured, so no request was sent.")}>Retry generation</button></div>
    <p><strong>Fallback: single-furniture comparison</strong> works locally; it marks one item in the original photo and does not redesign the room.</p>
    <p>{gpuStatus}</p>
   </section>
   <div className={`upload${dragOver ? " drag-over" : ""}`} onDragOver={e=>{e.preventDefault();setDragOver(true)}} onDragLeave={()=>setDragOver(false)} onDrop={e=>{e.preventDefault();setDragOver(false);void load(e.dataTransfer.files[0])}}>
    <div className="photo-view" hidden={!name}>
     <canvas ref={canvas} role="img" aria-label={s.comparison} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}/>
    </div>
    <div className="photo-file-actions">
     <button type="button" className="secondary choose" onClick={()=>picker.current?.click()}>{name?s.changePhoto:s.choosePhoto}</button>
     <input ref={picker} id="room-photo" data-tool-input="photo" aria-label={s.choosePhoto} type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{const file=e.currentTarget.files?.[0];e.currentTarget.value="";void load(file)}}/>
     {name&&<button type="button" className="secondary" onClick={clearPhoto}>Remove photo</button>}
    </div>
   </div>
   <div className="stage">
    <button type="button" className="primary" data-jtbd-action disabled={!name||state==="working"} onClick={compare}>Compare one furniture item (fallback)</button>
    <div className="photo-file-actions">
     <button type="button" className="secondary" disabled={!name} onClick={()=>setGenerationMessage("Regeneration unavailable: no approved engine is configured, so no request was sent and no image was created.")}>Regenerate</button>
     <button type="button" className="secondary" disabled={!name||!marked} onClick={save}>Download available image</button>
    </div>
    {error&&<p role="alert" className="tool-error">{error}</p>}
    {state==="working"&&<div role="status">{name?s.comparing:"Opening photo…"}<progress max="100" value="50"/></div>}
   </div>
   <div className="photo-settings">
    <label htmlFor="furniture">{s.item}</label>
    <select id="furniture" data-tool-input="furniture" value={furniture} onChange={e=>setFurniture(e.target.value)}>{["Sofa","Chair","Table","Cabinet"].map(v=><option key={v}>{v}</option>)}</select>
    {name&&<p>Drag on the photo to mark one item.</p>}
   </div>
   <div ref={result} className="photo-result" data-tool-output hidden={state!=="success"}>
    {state==="success"&&<>
     <label htmlFor="compare">Fallback Before / After (original photo / marked original; no redesign generated): <output>{split}%</output></label>
     <input id="compare" className="range" type="range" min="0" max="100" value={split} onChange={e=>setSplit(Number(e.target.value))}/>
     <p>Before: original uploaded photo. After: the same photo with the selected furniture area marked.</p>
     <button type="button" className="secondary" onClick={save}>{saved?s.saved:s.save} available comparison image</button>
    </>}
   </div>
  </div>
 );
}

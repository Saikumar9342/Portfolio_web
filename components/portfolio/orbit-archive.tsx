"use client";
/* eslint-disable @next/next/no-img-element -- existing optimized editorial art and owner-managed project URLs. */
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import type { ArchiveEntry } from "./spatial-archive-data";
import { EditorialMotion, useEditorialPreview, stopEditorialPreview } from "./editorial-motion";
import styles from "./orbit-archive.module.css";

type Props={entries:ArchiveEntry[];projectsState:"loading"|"ready"|"unavailable";onOpen:(entry:ArchiveEntry,el:HTMLButtonElement)=>void;dock:HTMLElement|null;};
const poses=[
 {x:-68,y:0,z:105,s:1.15,ry:-5,rx:0},
 {x:330,y:-182,z:15,s:.94,ry:-13,rx:5},
 {x:-395,y:142,z:-24,s:.91,ry:13,rx:-4},
 {x:-355,y:-203,z:-48,s:.9,ry:11,rx:5},
 {x:385,y:118,z:-48,s:.9,ry:-12,rx:-4},
 {x:95,y:265,z:-110,s:.83,ry:2,rx:-7},
 {x:690,y:-30,z:-130,s:.70,ry:-12,rx:3},
 {x:-645,y:-86,z:-180,s:.73,ry:14,rx:-2},
 {x:12,y:-286,z:-155,s:.76,ry:-3,rx:8},
 {x:-185,y:305,z:-225,s:.72,ry:11,rx:-7},
 {x:420,y:310,z:-235,s:.72,ry:-12,rx:-7},
 {x:710,y:-280,z:-130,s:.68,ry:-15,rx:5},
] as const;
const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
const pad=(n:number)=>String(n).padStart(2,"0");
const reduced=()=>typeof window!=="undefined"&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function OrbitPlane({entry,index,onOpen}:{entry:ArchiveEntry;index:number;onOpen:(entry:ArchiveEntry,el:HTMLButtonElement)=>void}){
 const preview=useEditorialPreview(entry);
 const [broken,setBroken]=useState(false);
 useEffect(()=>setBroken(false),[entry.cover]);
 return <button id={"orbit-"+entry.key} type="button" className={styles.plane} data-orbit-plane={entry.key} data-orbit-index={index} data-motion-fallback={preview.active&&!preview.source?"true":undefined}
  aria-label={"Open "+entry.title+" case study"} onPointerEnter={e=>{if(e.pointerType==="mouse"&&!broken)preview.start()}} onPointerLeave={preview.stop}
  onFocus={e=>{if(e.currentTarget.matches(":focus-visible")&&!broken)preview.start()}} onBlur={preview.stop} onPointerDown={preview.stop}
  onClick={e=>{preview.stop();onOpen(entry,e.currentTarget)}}>
   <span className={styles.planeArt}>{entry.cover&&!broken?<img data-orbit-image src={entry.cover} alt={entry.provenance?.startsWith("Project image")?entry.title+" supplied project image":entry.title+" original AI-generated editorial concept artwork"} decoding="async" loading={index<6?"eager":"lazy"} fetchPriority={index===0?"high":index<3?"auto":"low"} onError={()=>setBroken(true)}/>:<span className={styles.fallbackArt}>{entry.title}</span>}<EditorialMotion preview={preview} className={styles.motionVideo}/><span className={styles.planeShade}/><span className={styles.planeNumber}>{pad(index+1)}</span>{preview.active&&(preview.playing||!preview.source)&&<span className={styles.motionTag} aria-hidden="true">Motion preview</span>}</span>
   <span className={styles.planeMeta}>{entry.mark&&<img src={entry.mark} alt="" decoding="async" loading="lazy"/>}<span><strong>{entry.title}</strong><small>{entry.kind}</small></span><i aria-hidden="true">↗</i></span>
 </button>
}

export function OrbitArchive({entries,projectsState,onOpen,dock}:Props){
 const viewport=useRef<HTMLDivElement>(null),stage=useRef<HTMLDivElement>(null);
 const progress=useRef(0),target=useRef(0),raf=useRef(0),look=useRef({x:0,y:0}),lookTarget=useRef({x:0,y:0}),activeRef=useRef(0),entriesRef=useRef(entries);entriesRef.current=entries;
 const [active,setActive]=useState(0);const pointer=useRef<{id:number;x:number;y:number;p:number;moved:boolean}|null>(null),suppressed=useRef(0);
 const current=active>0?entries[active-1]:null;
 const paint=()=>{
   const v=viewport.current,s=stage.current;if(!v||!s)return;
   const w=v.clientWidth,h=v.clientHeight,scale=w<=760?Math.min(w/1050,h/700):Math.min(w/1550,h/735,1.35),wide=w<=760?scale:Math.min(w/1500,1.40);
   const pos=progress.current,blend=clamp(pos,0,1),smooth=blend*blend*(3-2*blend);
   s.style.setProperty("--progress",String(pos/Math.max(1,entriesRef.current.length)));s.dataset.depth=pos.toFixed(2);
   const idx=clamp(Math.round(pos),0,entriesRef.current.length);
   if(idx!==activeRef.current){activeRef.current=idx;setActive(idx)}
   const cards=s.querySelectorAll<HTMLElement>("[data-orbit-plane]");
   cards.forEach((el,i)=>{
     const o=poses[i%poses.length],d=i+1-pos,side=i%2===0?1:-1,dist=Math.abs(d),curve=Math.tanh(d*1.32);
     const rx=side*(235+Math.min(dist,4)*42)*curve,ry=((i%3)-1)*145*curve,rz=clamp(105-d*245,-1550,600);
     const x=lerp(o.x,rx,smooth)*wide+look.current.x*lerp(.35,clamp((rz+850)/1300,.1,1),smooth);
     const y=lerp(o.y,ry,smooth)*scale+look.current.y*.48;
     const z=lerp(o.z,rz,smooth),sz=lerp(o.s,1.05+.58*Math.exp(-d*d*1.9),smooth);
     const yaw=lerp(o.ry,-side*15*curve,smooth),pitch=lerp(o.rx,4*curve,smooth);
     const depthOpacity=d<0?clamp(1+d*1.38,0,1):clamp(1-dist*.11,.15,1),opacity=lerp(1,depthOpacity,smooth);
     el.style.transform=`translate3d(calc(-50% + ${x.toFixed(2)}px),calc(-50% + ${y.toFixed(2)}px),${z.toFixed(2)}px) rotateY(${yaw.toFixed(2)}deg) rotateX(${pitch.toFixed(2)}deg) scale(${sz.toFixed(4)})`;
     el.style.opacity=opacity.toFixed(3);el.style.visibility=opacity<.035?"hidden":"visible";el.style.pointerEvents=opacity<.17?"none":"auto";
     el.tabIndex=opacity<.17?-1:0;el.setAttribute("aria-hidden",opacity<.035?"true":"false");
     if(idx===i+1){el.dataset.focused="true";el.setAttribute("aria-current","true")}else{delete el.dataset.focused;el.removeAttribute("aria-current")}
   });
 };
 const tick=()=>{raf.current=0;if(document.hidden)return;const eased=reduced()?1:.24;progress.current+= (target.current-progress.current)*eased;look.current.x+=(lookTarget.current.x-look.current.x)*.23;look.current.y+=(lookTarget.current.y-look.current.y)*.23;const done=Math.abs(target.current-progress.current)<.005&&Math.abs(lookTarget.current.x-look.current.x)+Math.abs(lookTarget.current.y-look.current.y)<.12;if(done){progress.current=target.current;look.current={...lookTarget.current}}paint();if(!done)raf.current=requestAnimationFrame(tick);};
 const schedule=()=>{if(!raf.current&&!document.hidden)raf.current=requestAnimationFrame(tick)};
 const navigate=(n:number)=>{stopEditorialPreview();target.current=clamp(n,0,entriesRef.current.length);if(reduced()){progress.current=target.current;paint()}else schedule()};
 const nudge=(step:number)=>navigate(Math.round(target.current)+step);
 // The camera is DOM-only; no frame runs while input is settled. Entries and size use live refs.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 useLayoutEffect(()=>{paint();},[entries.length]);
 // eslint-disable-next-line react-hooks/exhaustive-deps
 useEffect(()=>{const v=viewport.current;if(!v)return;const resize=new ResizeObserver(()=>paint());resize.observe(v);const wheel=(e:WheelEvent)=>{e.preventDefault();const delta=(e.deltaMode===1?e.deltaY*18:e.deltaY)||e.deltaX;stopEditorialPreview();target.current=clamp(target.current+clamp(delta/240,-.9,.9),0,entriesRef.current.length);schedule();};v.addEventListener("wheel",wheel,{passive:false});const hide=()=>{if(document.hidden){stopEditorialPreview();if(raf.current)cancelAnimationFrame(raf.current);raf.current=0}else schedule()};document.addEventListener("visibilitychange",hide);paint();return()=>{resize.disconnect();v.removeEventListener("wheel",wheel);document.removeEventListener("visibilitychange",hide);if(raf.current)cancelAnimationFrame(raf.current);stopEditorialPreview()};},[]);
 const down=(e:PointerEvent<HTMLDivElement>)=>{if(e.pointerType==="mouse"&&e.button!==0)return;pointer.current={id:e.pointerId,x:e.clientX,y:e.clientY,p:target.current,moved:false}};
 const move=(e:PointerEvent<HTMLDivElement>)=>{const p=pointer.current;if(p&&p.id===e.pointerId){const dx=e.clientX-p.x,dy=e.clientY-p.y;if(Math.abs(dx)+Math.abs(dy)>8){if(!p.moved){p.moved=true;stopEditorialPreview();e.currentTarget.setPointerCapture(e.pointerId)}target.current=clamp(p.p-(Math.abs(dx)>Math.abs(dy)?dx:dy)/145,0,entriesRef.current.length);schedule();}return;}if(e.pointerType==="mouse"&&!reduced()){const r=e.currentTarget.getBoundingClientRect();lookTarget.current={x:((e.clientX-r.left)/r.width-.5)*27,y:((e.clientY-r.top)/r.height-.5)*18};schedule()}};
 const up=(e:PointerEvent<HTMLDivElement>)=>{const p=pointer.current;if(!p||p.id!==e.pointerId)return;if(p.moved){suppressed.current=performance.now()+250;if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId)}pointer.current=null};
 const leave=()=>{if(!pointer.current){lookTarget.current={x:0,y:0};schedule()}};
 const key=(e:KeyboardEvent<HTMLDivElement>)=>{if(!["ArrowRight","ArrowDown","ArrowLeft","ArrowUp","Home","End","PageDown","PageUp"].includes(e.key))return;e.preventDefault();if(e.key==="Home")navigate(0);else if(e.key==="End")navigate(entries.length);else nudge(["ArrowRight","ArrowDown","PageDown"].includes(e.key)?1:-1)};
 const open=(entry:ArchiveEntry,el:HTMLButtonElement)=>{if(performance.now()<suppressed.current)return;stopEditorialPreview();onOpen(entry,el)};
 return <section className={styles.orbit} data-orbit-archive id="orbit-work" aria-label="Work in Orbit interactive project archive">
   <div className={styles.viewport} ref={viewport} tabIndex={0} aria-label="Spatial work constellation. Scroll, drag, or use arrow keys to travel through projects. Home returns to the constellation." onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={leave} onKeyDown={key}>
    <div className={styles.atmosphere} aria-hidden="true"/><div className={styles.diagram} aria-hidden="true"><svg viewBox="0 0 1000 720" preserveAspectRatio="xMidYMid meet"><defs><radialGradient id="orbit-fade"><stop stopColor="#d9e2ce" stopOpacity=".32"/><stop offset="1" stopColor="#d9e2ce" stopOpacity=".04"/></radialGradient></defs><ellipse cx="500" cy="360" rx="440" ry="244" fill="none" stroke="url(#orbit-fade)" transform="rotate(-20 500 360)"/><ellipse cx="500" cy="360" rx="414" ry="252" fill="none" stroke="url(#orbit-fade)" transform="rotate(28 500 360)"/><circle cx="500" cy="360" r="306" fill="none" stroke="#a7b3a116" strokeDasharray="3 12"/><path d="M500 32v656M45 360h910" stroke="#b4bca91d" strokeDasharray="3 12"/><path d="M485 360h30M500 345v30" stroke="#d3d9bd88"/><circle cx="500" cy="360" r="7" stroke="#d3d9bd99" fill="none"/><text x="522" y="344">ORIGIN / 00</text><text x="80" y="382">X</text><text x="512" y="63">Y</text><text x="840" y="612">Z / DEPTH</text></svg></div>
    <div className={styles.space} ref={stage} data-orbit-stage data-depth="0.00">{entries.map((entry,index)=><OrbitPlane key={entry.key} entry={entry} index={index} onOpen={open}/>)}</div>
   </div>
   <aside className={styles.microlabel} aria-live="polite" data-orbit-focus><span className={styles.eyebrow}><i/>{current?pad(active)+" / "+pad(entries.length):projectsState==="ready"?pad(entries.length)+" selected projects":projectsState==="loading"?"Selected work · connecting records":"Editorial selection"}</span>{current?<><h2>{current.title}</h2><span className={styles.microKind}>{current.kind}</span><button type="button" className={styles.microOpen} data-orbit-open-key={current.key} onClick={e=>open(current,e.currentTarget)}>Open project <span aria-hidden>↗</span></button></>:<h1>Selected work<span>.</span></h1>}</aside>
   {dock&&createPortal(<div className={styles.travel} aria-label="Depth controls"><button type="button" aria-label="Previous project" disabled={active===0} onClick={()=>nudge(-1)}>←</button><input type="range" min={0} max={entries.length} step={1} value={active} aria-label="Travel through projects" onChange={e=>navigate(Number(e.target.value))}/><output>{pad(active)} / {pad(entries.length)}</output><button type="button" aria-label="Next project" disabled={active===entries.length} onClick={()=>nudge(1)}>→</button><button type="button" className={styles.origin} data-orbit-origin onClick={()=>navigate(0)}>Origin</button></div>,dock)}

 </section>
}

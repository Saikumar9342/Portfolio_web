"use client";
/* eslint-disable @next/next/no-img-element -- existing optimized editorial art and owner-managed project URLs. */
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import type { ArchiveEntry } from "./spatial-archive-data";
import { EditorialMotion, useEditorialPreview, stopEditorialPreview } from "./editorial-motion";
import styles from "./orbit-archive.module.css";

type Props={entries:ArchiveEntry[];projectsState:"loading"|"ready"|"unavailable";onOpen:(entry:ArchiveEntry,el:HTMLButtonElement)=>void;dock:HTMLElement|null;};
/** A ring of one-of-a-kind prints, positioned in 3D. The overview is a camera view,
 * not a flat card grid. The yaw matrix rotates both centers and their plane normals. */
const ringAngles=[-90,-60,-30,0,30,60,90,120,150,180,210,240] as const;
const rad=Math.PI/180;
const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
const pad=(n:number)=>String(n).padStart(2,"0");
const reduced=()=>typeof window!=="undefined"&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function OrbitPlane({entry,index,onOpen}:{entry:ArchiveEntry;index:number;onOpen:(entry:ArchiveEntry,el:HTMLButtonElement)=>void}){
 const preview=useEditorialPreview(entry);
 const [broken,setBroken]=useState(false);
 useEffect(()=>setBroken(false),[entry.cover]);
 return <button id={"orbit-"+entry.key} type="button" className={styles.plane} data-orbit-plane={entry.key} data-orbit-index={index} data-featured={index===0?"true":undefined} data-motion-fallback={preview.active&&!preview.source?"true":undefined}
  aria-label={"Open "+entry.title+" case study"} onPointerEnter={e=>{if(e.pointerType==="mouse"&&!broken)preview.start()}} onPointerLeave={preview.stop}
  onFocus={e=>{if(e.currentTarget.matches(":focus-visible")&&!broken)preview.start()}} onBlur={preview.stop} onPointerDown={preview.stop}
  onClick={e=>{preview.stop();onOpen(entry,e.currentTarget)}}>
   <span className={styles.planeArt}>{entry.cover&&!broken?<img data-orbit-image src={entry.cover} alt={entry.provenance?.startsWith("Project image")?entry.title+" supplied project image":entry.title+" original AI-generated editorial concept artwork"} decoding="async" loading={index<6?"eager":"lazy"} fetchPriority={index===0?"high":index<3?"auto":"low"} onError={()=>setBroken(true)}/>:<span className={styles.fallbackArt}>{entry.title}</span>}<EditorialMotion preview={preview} className={styles.motionVideo}/><span className={styles.planeShade}/><span className={styles.planeNumber}>{pad(index+1)}</span>{preview.active&&(preview.playing||!preview.source)&&<span className={styles.motionTag} aria-hidden="true">Motion preview</span>}</span>
   <span className={styles.planeMeta}>{entry.mark&&<img src={entry.mark} alt="" decoding="async" loading="lazy"/>}<span><strong>{entry.title}</strong><small>{entry.kind}</small></span><i aria-hidden="true">↗</i></span>
 </button>
}

export function OrbitArchive({entries,projectsState,onOpen,dock}:Props){
 const viewport=useRef<HTMLDivElement>(null),stage=useRef<HTMLDivElement>(null);
 const progress=useRef(0),target=useRef(0),raf=useRef(0),look=useRef({x:0,y:0}),lookTarget=useRef({x:0,y:0}),spin=useRef(0),spinTarget=useRef(0),activeRef=useRef(0),entriesRef=useRef(entries);entriesRef.current=entries;
 const [active,setActive]=useState(0);const pointer=useRef<{id:number;x:number;y:number;p:number;spin:number;axis?:"rotate"|"travel";moved:boolean}|null>(null),suppressed=useRef(0);
 const current=active>0?entries[active-1]:null;
 const paint=()=>{
   const v=viewport.current,s=stage.current;if(!v||!s)return;
   const w=v.clientWidth,h=v.clientHeight,mobile=w<=760;
   const scale=mobile?Math.min(w/1150,h/980):Math.min(w/1600,h/720,1.36);
   const pos=progress.current,blend=clamp(pos,0,1),smooth=blend*blend*(3-2*blend);
   const theta=(spin.current+look.current.x)*rad,ph=look.current.y*rad;
   const sin=Math.sin(theta),cos=Math.cos(theta),sinP=Math.sin(ph),cosP=Math.cos(ph);
   const ringScale=scale*(mobile?1:.95)*(1-.26*Math.abs(sin));
   v.parentElement?.style.setProperty("--ring-identity-scale",String(1-.34*Math.abs(sin)));
   s.style.setProperty("--progress",String(pos/Math.max(1,entriesRef.current.length)));
   s.dataset.depth=pos.toFixed(2);s.dataset.sculptureYaw=(spin.current+look.current.x).toFixed(2);
   v.style.setProperty("--ring-yaw",(spin.current+look.current.x).toFixed(2)+"deg");
   v.style.setProperty("--ring-pitch",look.current.y.toFixed(2)+"deg");
   v.style.setProperty("--ring-alpha",String(1-smooth*.89));
   const idx=clamp(Math.round(pos),0,entriesRef.current.length);
   if(idx!==activeRef.current){activeRef.current=idx;setActive(idx)}
   const cards=s.querySelectorAll<HTMLElement>("[data-orbit-plane]");
   cards.forEach((el,i)=>{
     const angle=(entriesRef.current.length===12?ringAngles[i]:-90+i*360/Math.max(1,entriesRef.current.length))*rad;
     const c=Math.cos(angle),q=Math.sin(angle);
     // Ring bends toward the viewer as a physical, gently folded ribbon.
     const bx=(mobile?470:605)*c,by=(mobile?390:252)*q,bz=70*Math.sin(angle+.65)+36*Math.sin(angle*2);
     const ox=bx*cos+bz*sin,zz=bz*cos-bx*sin,oy=by*cosP-zz*sinP,oz=zz*cosP+by*sinP;
     const initialYaw=-15*c+7*Math.sin(angle*2)+(spin.current+look.current.x)*.78;
     const initialPitch=10*q+look.current.y;
     const d=i+1-pos,side=i%2===0?1:-1,dist=Math.abs(d),curve=Math.tanh(d*1.32);
     const rx=side*(250+Math.min(dist,4)*45)*curve,ry=((i%3)-1)*145*curve,rz=clamp(105-d*245,-1550,600);
     const x=lerp(ox*ringScale,rx*scale,smooth),y=lerp(oy*ringScale,ry*scale,smooth)+(mobile?smooth*90:0);
     const z=lerp(oz*ringScale,rz*scale,smooth);
     const ringSize=.58+.19*Math.abs(q)+.06*(i===0?1:0);
     const focusSize=mobile?1.08:1.05+.58*Math.exp(-d*d*1.9);
     const sz=lerp(ringSize*ringScale,focusSize*(mobile?1:scale),smooth)*lerp(1,(1150-z)/1150,smooth);
     const yaw=lerp(initialYaw,-side*15*curve,smooth),pitch=lerp(initialPitch,4*curve,smooth);
     const depthOpacity=d<0?clamp(1+d*1.38,0,1):clamp(1-dist*.11,.15,1),opacity=lerp(1,depthOpacity,smooth);
     el.style.transform=`translate3d(calc(-50% + ${x.toFixed(2)}px),calc(-50% + ${y.toFixed(2)}px),${z.toFixed(2)}px) rotateY(${yaw.toFixed(2)}deg) rotateX(${pitch.toFixed(2)}deg) scale(${sz.toFixed(4)})`;
     el.style.opacity=opacity.toFixed(3);el.style.visibility=opacity<.035?"hidden":"visible";el.style.pointerEvents=opacity<.17?"none":"auto";
     el.tabIndex=opacity<.17?-1:0;el.setAttribute("aria-hidden",opacity<.035?"true":"false");
     if(idx===i+1){el.dataset.focused="true";el.setAttribute("aria-current","true")}else{delete el.dataset.focused;el.removeAttribute("aria-current")}
   });
 };
 const tick=()=>{raf.current=0;if(document.hidden)return;const eased=reduced()?1:.24;progress.current+= (target.current-progress.current)*eased;spin.current+=(spinTarget.current-spin.current)*.21;look.current.x+=(lookTarget.current.x-look.current.x)*.23;look.current.y+=(lookTarget.current.y-look.current.y)*.23;const done=Math.abs(target.current-progress.current)<.005&&Math.abs(spinTarget.current-spin.current)<.03&&Math.abs(lookTarget.current.x-look.current.x)+Math.abs(lookTarget.current.y-look.current.y)<.12;if(done){progress.current=target.current;spin.current=spinTarget.current;look.current={...lookTarget.current}}paint();if(!done)raf.current=requestAnimationFrame(tick);};
 const schedule=()=>{if(!raf.current&&!document.hidden)raf.current=requestAnimationFrame(tick)};
 const navigate=(n:number)=>{stopEditorialPreview();target.current=clamp(n,0,entriesRef.current.length);if(n===0){spinTarget.current=0;lookTarget.current={x:0,y:0}}if(reduced()){progress.current=target.current;paint()}else schedule()};
 const nudge=(step:number)=>navigate(Math.round(target.current)+step);
 // The camera is DOM-only; no frame runs while input is settled. Entries and size use live refs.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 useLayoutEffect(()=>{paint();},[entries.length]);
 // eslint-disable-next-line react-hooks/exhaustive-deps
 useEffect(()=>{const v=viewport.current;if(!v)return;const resize=new ResizeObserver(()=>paint());resize.observe(v);const wheel=(e:WheelEvent)=>{e.preventDefault();const delta=(e.deltaMode===1?e.deltaY*18:e.deltaY)||e.deltaX;stopEditorialPreview();target.current=clamp(target.current+clamp(delta/240,-.9,.9),0,entriesRef.current.length);schedule();};v.addEventListener("wheel",wheel,{passive:false});const hide=()=>{if(document.hidden){stopEditorialPreview();if(raf.current)cancelAnimationFrame(raf.current);raf.current=0}else schedule()};document.addEventListener("visibilitychange",hide);paint();return()=>{resize.disconnect();v.removeEventListener("wheel",wheel);document.removeEventListener("visibilitychange",hide);if(raf.current)cancelAnimationFrame(raf.current);stopEditorialPreview()};},[]);
 const down=(e:PointerEvent<HTMLDivElement>)=>{if(e.pointerType==="mouse"&&e.button!==0)return;pointer.current={id:e.pointerId,x:e.clientX,y:e.clientY,p:target.current,spin:spinTarget.current,moved:false}};
 const move=(e:PointerEvent<HTMLDivElement>)=>{
   const p=pointer.current;
   if(p&&p.id===e.pointerId){
     const dx=e.clientX-p.x,dy=e.clientY-p.y;
     if(Math.abs(dx)+Math.abs(dy)>8){
       if(!p.moved){p.moved=true;p.axis=p.p<.35&&Math.abs(dx)>Math.abs(dy)?"rotate":"travel";stopEditorialPreview();e.currentTarget.setPointerCapture(e.pointerId)}
       if(p.axis==="rotate")spinTarget.current=clamp(p.spin+dx*.12,-33,33);
       else target.current=clamp(p.p-(Math.abs(dx)>Math.abs(dy)?dx:dy)/145,0,entriesRef.current.length);
       schedule();
     }
     return;
   }
   if(e.pointerType==="mouse"&&!reduced()&&target.current<.35){const r=e.currentTarget.getBoundingClientRect();lookTarget.current={x:((e.clientX-r.left)/r.width-.5)*9,y:((e.clientY-r.top)/r.height-.5)*5};schedule()}
 };
 const up=(e:PointerEvent<HTMLDivElement>)=>{const p=pointer.current;if(!p||p.id!==e.pointerId)return;if(p.moved){if(p.axis==="travel"){target.current=Math.round(target.current);schedule()}suppressed.current=performance.now()+250;if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId)}pointer.current=null};
 const leave=()=>{if(!pointer.current){lookTarget.current={x:0,y:0};schedule()}};
 const key=(e:KeyboardEvent<HTMLDivElement>)=>{if(!["ArrowRight","ArrowDown","ArrowLeft","ArrowUp","Home","End","PageDown","PageUp"].includes(e.key))return;e.preventDefault();if(e.key==="Home")navigate(0);else if(e.key==="End")navigate(entries.length);else nudge(["ArrowRight","ArrowDown","PageDown"].includes(e.key)?1:-1)};
 const open=(entry:ArchiveEntry,el:HTMLButtonElement)=>{if(performance.now()<suppressed.current)return;stopEditorialPreview();onOpen(entry,el)};
 return <section className={styles.orbit} data-orbit-archive data-archive-ring data-viewing={current?"true":undefined} id="orbit-work" aria-label="Work in Orbit interactive project archive">
   <div className={styles.viewport} ref={viewport} tabIndex={0} aria-label="Interactive archive ring. Drag sideways to rotate. Scroll, drag vertically, or use arrow keys to travel through projects. Home returns to the ring." onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={leave} onKeyDown={key}>
    <div className={styles.atmosphere} aria-hidden="true"/><div className={styles.diagram} aria-hidden="true" style={{opacity:"calc(var(--ring-alpha, 1) * .7)"}}><svg viewBox="0 0 1600 720" preserveAspectRatio="xMidYMid meet"><defs><radialGradient id="archive-ring-ink"><stop stopColor="#d8b588" stopOpacity=".58"/><stop offset="1" stopColor="#d8b588" stopOpacity=".12"/></radialGradient></defs><ellipse cx="800" cy="360" rx="606" ry="252" fill="none" stroke="url(#archive-ring-ink)" strokeWidth=".8"/><ellipse cx="800" cy="360" rx="528" ry="215" fill="none" stroke="#c3a476" strokeOpacity=".16" strokeDasharray="2 9"/><ellipse cx="800" cy="360" rx="653" ry="280" fill="none" stroke="#c3a476" strokeOpacity=".11"/><path d="M800 100v18m0 484v18M178 360h24m1196 0h24" stroke="#e4be86" strokeOpacity=".48"/><circle cx="800" cy="360" r="168" fill="none" stroke="#c3a476" strokeOpacity=".08"/></svg></div>
    <div className={styles.space} ref={stage} data-orbit-stage data-depth="0.00">{entries.map((entry,index)=><OrbitPlane key={entry.key} entry={entry} index={index} onOpen={open}/>)}</div>
   </div>
   <aside className={styles.microlabel} aria-live="polite" data-orbit-focus data-focused={current?"true":undefined}>
    {current?<><span className={styles.eyebrow}><i/>{pad(active)} / {pad(entries.length)} · {current.status}</span><h2>{current.title}</h2><span className={styles.microKind}>{current.kind}</span><p className={styles.microDescription}>{current.description}</p>{current.role&&<span className={styles.microRole}>{current.role}</span>}<button type="button" className={styles.microOpen} data-orbit-open-key={current.key} onClick={e=>open(current,e.currentTarget)}>Explore project <span aria-hidden="true">↗</span></button></>:<><span className={styles.eyebrow}><i/>{projectsState==="ready"?pad(entries.length)+" selected works":projectsState==="loading"?"Connecting published work":"Editorial selection"}</span><h1>Sai<br/>Kumar<span>.</span></h1><span className={styles.microKind}>Software &amp; product engineer</span><span className={styles.archiveByline}>Web / Mobile / Systems / AI</span></>}
   </aside><div className={styles.archiveHint} aria-hidden="true">{active?"Scroll to travel / hover to play":"Drag sideways to rotate · Scroll to explore"}</div>
   {dock&&createPortal(<div className={styles.travel} aria-label="Project navigation"><output aria-live="polite">{active?pad(active)+" / "+pad(entries.length):pad(entries.length)+" works"}</output><button type="button" className={styles.origin} data-orbit-origin onClick={()=>navigate(0)}>Overview</button></div>,dock)}

 </section>
}

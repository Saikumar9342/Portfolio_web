"use client";
/* eslint-disable @next/next/no-img-element -- the gallery uses verified optimized local concept assets and owner-published artwork URLs. */
import {useEffect,useLayoutEffect,useMemo,useRef,useState,type KeyboardEvent,type PointerEvent} from "react";
import {createPortal} from "react-dom";
import type {PortfolioContent} from "@/hooks/usePortfolio";
import type {ProfileSheet} from "./spatial-profile-routing";
import {HouseRoomScene,HouseMap,changeHouseUrl,initialHouseRoom,prefetchRoomImage,roomImage,roomNames,type HouseRoom,type RoomTransition,type InteriorRoom,type HouseProfileState,type Door} from "./house-rooms";
import type {ArchiveEntry} from "./spatial-archive-data";
import {EditorialMotion,motionSource,stopEditorialPreview,useEditorialPreview} from "./editorial-motion";
import styles from "./house-archive.module.css";

type Props={entries:ArchiveEntry[];data:PortfolioContent;profileState:HouseProfileState;onProfile:(sheet:ProfileSheet,el:HTMLElement)=>void;projectsState:"loading"|"ready"|"unavailable";onOpen:(entry:ArchiveEntry,el:HTMLButtonElement)=>void;dock:HTMLElement|null};
type Phase="entrance"|"approach"|"open"|"threshold"|"inside";
type Bay={entry:ArchiveEntry;number:number;exit?:false}|{entry:null;number:0;exit?:boolean};
const mod=(n:number,m:number)=>((n%m)+m)%m;
const pad=(n:number)=>String(n).padStart(2,"0");
const reduced=()=>typeof window!=="undefined"&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const HOUSE="/spatial-archive/house";
const introText:Record<Phase,string>={entrance:"At the entrance",approach:"Approaching the door",open:"Opening the door",threshold:"Through the threshold",inside:"Inside the house"};

function ProjectBay({entry,number,total,enabled,onOpen,allowPreview}:{entry:ArchiveEntry;number:number;total:number;enabled:boolean;onOpen:(entry:ArchiveEntry,el:HTMLButtonElement)=>void;allowPreview:()=>boolean}){
 const [failed,setFailed]=useState(false);
 useEffect(()=>setFailed(false),[entry.cover]);
 const preview=useEditorialPreview(entry,enabled&&!failed&&Boolean(motionSource(entry)));
 return <section className={styles.wall} data-house-bay data-project={entry.key} aria-label={entry.title}>
  <figure className={styles["gallery-print"]}>
   <button type="button" id={"orbit-"+entry.key} className={styles["print-edge"]} data-orbit-plane={entry.key} data-orbit-index={number-1} aria-label={"Open "+entry.title+" case study"}
     tabIndex={-1} onPointerEnter={e=>{if(e.pointerType==="mouse"&&allowPreview()&&!failed)preview.start()}} onPointerLeave={preview.stop}
     onFocus={e=>{if(e.currentTarget.matches(":focus-visible")&&allowPreview()&&!failed)preview.start()}} onBlur={preview.stop} onPointerDown={preview.stop}
     onClick={e=>{preview.stop();onOpen(entry,e.currentTarget)}}>
     {entry.cover&&!failed?<img className={styles.artwork} data-orbit-image src={entry.cover} alt={entry.provenance?.startsWith("Project image")?entry.title+" supplied project image":entry.title+" original editorial concept artwork"} decoding="async" loading={number<=3?"eager":"lazy"} fetchPriority={number===1?"high":"auto"} onError={()=>setFailed(true)}/>:<span className={styles["fallback-art"]}>{entry.title}</span>}
     <EditorialMotion preview={preview} className={styles["print-video"]}/><span className={styles["print-corner"]}/>
     {preview.active&&<span className={styles["motion-indicator"]}>Motion preview</span>}
   </button>
   <figcaption><span className={styles["panel-index"]}>{pad(number)} / {pad(total)}</span><span className={styles["project-name"]}>{entry.mark&&<img className={styles["app-icon"]} src={entry.mark} alt="" decoding="async" loading="lazy"/>}<span><strong>{entry.title}</strong><small>{entry.kind}</small></span></span><span className={styles["project-arrow"]} aria-hidden="true">↗</span></figcaption>
  </figure>
 </section>
}

function ScreeningBay({entry,enabled,allowAction}:{entry:ArchiveEntry|undefined;enabled:boolean;allowAction:()=>boolean}){
 // Published records do not carry verified publication dates or project-demo video URLs.
 // Screen a real, available editorial loop and explicitly call it a featured motion preview.
 const empty=useMemo<ArchiveEntry>(()=>({key:"screen",title:"Screen",description:"",kind:"",category:"lab",status:"",accent:"#c7af85"}),[]);
 const preview=useEditorialPreview(entry||empty,enabled&&Boolean(entry));
 const available=Boolean(entry&&motionSource(entry));
 const toggle=()=>{if(!enabled||!available||!allowAction())return;preview.active?preview.stop():preview.start(true)};
 return <section className={styles.wall+" "+styles["tv-wall"]} data-house-bay data-project="screen" aria-label="Project screening">
   <figure className={styles["gallery-print"]}>
    <button type="button" className={styles["tv-screen"]} data-house-tv data-playing={preview.playing?"true":"false"} aria-label={preview.active?"Turn project screen off":"Play featured project motion preview"} aria-pressed={preview.active} disabled={!available} tabIndex={-1} onClick={toggle}>
     <span className={styles["tv-reflection"]}/><span className={styles["tv-standby"]}><span className={styles["power-symbol"]}>⏻</span><strong>{preview.active?"Preparing preview…":"Project screening"}</strong><small>{available?"Play a featured motion preview":"Preview not available"}</small></span>
     <EditorialMotion preview={preview} className={styles["tv-video"]}/><span className={styles["tv-bezel"]}/><span className={styles["tv-power"]}/>
    </button>
    <figcaption><span className={styles["panel-index"]}>SCREEN</span><span className={styles["project-name"]}><span><strong>Project screening</strong><small>{entry?entry.title+" · Featured editorial motion preview":"Featured project preview"}</small></span></span><button type="button" className={styles["tv-toggle"]} data-house-tv-toggle disabled={!available} tabIndex={-1} aria-label={preview.active?"Turn screen off":"Turn screen on"} onClick={toggle}>⏻</button></figcaption>
   </figure>
 </section>
}

export function HouseArchive({entries,projectsState,onOpen,dock,data,profileState,onProfile}:Props){
 const [room,setRoom]=useState<HouseRoom>(()=>initialHouseRoom()),roomRef=useRef<HouseRoom>(room),[transition,setTransition]=useState<RoomTransition|null>(null),transitionRef=useRef(false),transitionToken=useRef(0),[roomError,setRoomError]=useState("");
 const [phase,setPhase]=useState<Phase>(()=>initialHouseRoom()!=="entrance"?"inside":"entrance"),phaseRef=useRef<Phase>(phase),stage=useRef<HTMLDivElement>(null),camera=useRef<HTMLDivElement>(null),overlay=useRef<HTMLDivElement>(null);
 const initialScale=useRef(1),timers=useRef<number[]>([]),raf=useRef(0),heading=useRef(0),target=useRef(0),activeRef=useRef(0),suppressed=useRef(0),moving=useRef(false);
 const [currentIndex,setCurrentIndex]=useState(0);
 const pointer=useRef<{id:number;x:number;y:number;a:number;moved:boolean}|null>(null);
 const bays=useMemo<Bay[]>(()=>{const list:Bay[]=entries.map((entry,i)=>({entry,number:i+1}));list.splice(Math.min(2,list.length),0,{entry:null,number:0});list.splice(Math.floor(list.length/2),0,{entry:null,number:0,exit:true});return list},[entries]);
 const baysRef=useRef(bays);baysRef.current=bays;
 const featured=entries.find(e=>e.key==="orbis"&&motionSource(e))||entries.find(e=>motionSource(e));
 const current=bays[Math.min(currentIndex,bays.length-1)];
 const clearTimers=()=>{for(const id of timers.current)window.clearTimeout(id);timers.current=[]};
 const setScene=(next:Phase)=>{phaseRef.current=next;setPhase(next)};
 const settleRoom=(next:HouseRoom,record=true)=>{
   clearTimers();stopEditorialPreview();transitionToken.current++;transitionRef.current=false;setTransition(null);setRoomError("");
   roomRef.current=next;setRoom(next);setScene(next==="entrance"?"entrance":"inside");
   if(record)changeHouseUrl(next);
   if(next==="gallery"){target.current=0;heading.current=0;activeRef.current=0;setCurrentIndex(0);moving.current=false}
   if(raf.current)cancelAnimationFrame(raf.current);raf.current=0;
   requestAnimationFrame(()=>{paint();layoutEntrance();stage.current?.focus({preventScroll:true})});
 };
 const moveRoom=(next:HouseRoom,door?:Door)=>{
   const from=roomRef.current;if(from===next||transitionRef.current)return;
   if(from==="entrance"&&next==="hall"&&phaseRef.current==="entrance"){begin();return}
   if(reduced()){settleRoom(next);return}
   stopEditorialPreview();clearTimers();transitionRef.current=true;setRoomError("");
   const token=++transitionToken.current;
   setTransition({from,to:next,step:"preparing",door});
   void prefetchRoomImage(next).then(ok=>{
     if(token!==transitionToken.current)return;
     if(!ok){transitionRef.current=false;setTransition(null);setRoomError("This room could not load. Please try its door again.");return}
     if(reduced()){settleRoom(next);return}
     const openDoor=()=>{
       if(token!==transitionToken.current)return;
       setTransition({from,to:next,step:"opening",door});
       timers.current.push(window.setTimeout(()=>setTransition({from,to:next,step:"walking",door}),760));
       timers.current.push(window.setTimeout(()=>settleRoom(next),1690));
     };
     if(from==="gallery"&&next==="hall"){
       const list=baysRef.current,i=list.findIndex(b=>b.exit),angle=i*360/list.length;
       travel(angle+Math.round((heading.current-angle)/360)*360);
       timers.current.push(window.setTimeout(openDoor,650));
     }else openDoor();
   });
 };
 const layoutEntrance=()=>{const s=stage.current,o=overlay.current;if(!s||!o)return;initialScale.current=Math.max(s.clientWidth/1672,s.clientHeight/941);if(phaseRef.current==="entrance")o.style.setProperty("--camera-scale",String(initialScale.current))};
 const paint=()=>{
   const s=stage.current,c=camera.current;if(!s||!c||roomRef.current!=="gallery")return;
   const list=baysRef.current,count=list.length,step=360/count,w=s.clientWidth,h=s.clientHeight;
   const scale=Math.min(w/(w<=760?620:1917),h/867,1.18),radius=2000*scale;
   c.style.perspective=(3400*scale).toFixed(2)+"px";
   c.style.setProperty("--wall-scale",String(scale));c.dataset.heading=heading.current.toFixed(2);s.dataset.depth=heading.current.toFixed(2);
   const idx=mod(Math.round(heading.current/step),count);if(idx!==activeRef.current){activeRef.current=idx;setCurrentIndex(idx)}
   c.querySelectorAll<HTMLElement>("[data-house-bay]").forEach((el,i)=>{
      const d=mod(i*step-heading.current+180,360)-180,visible=Math.abs(d)<=103,interactive=roomRef.current==="gallery"&&phaseRef.current==="inside"&&!transitionRef.current&&Math.abs(d)<(w<=760?step*.78:step*1.55);
      el.style.visibility=visible?"visible":"hidden";el.style.pointerEvents=interactive?"auto":"none";
      el.style.transform=`translate(-50%,-50%) rotateY(${(-d).toFixed(4)}deg) translateZ(-${radius.toFixed(2)}px) scale(${scale.toFixed(4)})`;
      el.dataset.current=String(i===idx);el.setAttribute("aria-hidden",interactive?"false":"true");
      el.querySelectorAll<HTMLButtonElement>("button").forEach(b=>{b.tabIndex=interactive&&!b.disabled?0:-1});
   });
 };
 const tick=()=>{raf.current=0;if(document.hidden){moving.current=false;return;}const delta=target.current-heading.current;heading.current+=delta*.19;if(Math.abs(delta)<.025){heading.current=target.current;moving.current=false;paint();return;}moving.current=true;paint();raf.current=requestAnimationFrame(tick)};
 const travel=(n:number)=>{stopEditorialPreview();target.current=n;if(reduced()){heading.current=n;moving.current=false;paint()}else if(!raf.current){moving.current=true;raf.current=requestAnimationFrame(tick)}};
 const nudge=(dir:number)=>{const step=360/baysRef.current.length;if(roomRef.current!=="gallery")return;travel(Math.round(target.current/step)*step+step*dir)};
 const finishEntrance=()=>{const token=++transitionToken.current;clearTimers();transitionRef.current=true;void prefetchRoomImage("hall").then(ok=>{if(token!==transitionToken.current)return;if(ok)settleRoom("hall");else{transitionRef.current=false;setScene("entrance");layoutEntrance();setRoomError("The hall could not load. Please try again.")}})};
 const begin=()=>{
    if(phaseRef.current!=="entrance"||transitionRef.current)return;if(reduced()){finishEntrance();return;}
    clearTimers();stopEditorialPreview();transitionRef.current=true;const o=overlay.current,s=stage.current;if(!o||!s){finishEntrance();return}
    setRoomError("");const token=++transitionToken.current;const started=performance.now();setScene("approach");o.style.setProperty("--camera-scale",String(initialScale.current*1.22));
    void prefetchRoomImage("hall").then(ok=>{
      if(token!==transitionToken.current)return;
      if(!ok){transitionRef.current=false;setScene("entrance");o.style.setProperty("--camera-scale",String(initialScale.current));setRoomError("The hall could not load. Please try again.");return}
      const delay=Math.max(0,1250-(performance.now()-started));
      timers.current.push(window.setTimeout(()=>setScene("open"),delay));
      timers.current.push(window.setTimeout(()=>{setScene("threshold");o.style.setProperty("--camera-scale",String(Math.max(s.clientWidth/345,s.clientHeight/525)*1.05))},delay+1320));
      timers.current.push(window.setTimeout(finishEntrance,delay+2370));
    });
 };
 const reset=()=>moveRoom("entrance");
 // Resize, visibility and navigation use the live camera and entries; no frame runs when settled.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 useLayoutEffect(()=>{paint();layoutEntrance()},[bays.length,phase,room]);
 // eslint-disable-next-line react-hooks/exhaustive-deps
 useEffect(()=>{
    const s=stage.current;if(!s)return;
    const wheel=(e:WheelEvent)=>{e.preventDefault();if(phaseRef.current==="entrance"){if(e.deltaY>0||e.deltaX>0)begin();return}if(phaseRef.current!=="inside"||roomRef.current!=="gallery"||transitionRef.current)return;travel(target.current+(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)*.075*(e.deltaMode===1?18:1))};
    const resize=new ResizeObserver(()=>{paint();layoutEntrance()});resize.observe(s);s.addEventListener("wheel",wheel,{passive:false});
    const visibility=()=>{if(document.hidden){stopEditorialPreview();if(raf.current)cancelAnimationFrame(raf.current);raf.current=0;moving.current=false}else{heading.current=target.current;paint()}};
    const query=window.matchMedia("(prefers-reduced-motion: reduce)"),onMotion=()=>{if(query.matches){stopEditorialPreview();if(phaseRef.current!=="inside")finishEntrance();heading.current=target.current;paint()}};
    const pop=()=>{const next=initialHouseRoom();if(roomRef.current!==next)settleRoom(next,false)};window.addEventListener("popstate",pop);document.addEventListener("visibilitychange",visibility);query.addEventListener("change",onMotion);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- invalidate every pending room request on unmount, rather than a captured token.
    return()=>{transitionToken.current++;clearTimers();window.removeEventListener("popstate",pop);resize.disconnect();s.removeEventListener("wheel",wheel);document.removeEventListener("visibilitychange",visibility);query.removeEventListener("change",onMotion);if(raf.current)cancelAnimationFrame(raf.current);stopEditorialPreview()}
 },[]);
 const down=(e:PointerEvent<HTMLDivElement>)=>{if(roomRef.current!=="gallery"||transitionRef.current||phaseRef.current!=="inside"||(e.pointerType==="mouse"&&e.button!==0))return;pointer.current={id:e.pointerId,x:e.clientX,y:e.clientY,a:target.current,moved:false}};
 const move=(e:PointerEvent<HTMLDivElement>)=>{const p=pointer.current;if(!p||p.id!==e.pointerId)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;if(Math.abs(dx)+Math.abs(dy)>8){if(!p.moved){p.moved=true;stopEditorialPreview();e.currentTarget.setPointerCapture(e.pointerId);e.currentTarget.dataset.drag="true"}travel(p.a-(Math.abs(dx)>Math.abs(dy)?dx:dy)*.12)}};
 const up=(e:PointerEvent<HTMLDivElement>)=>{const p=pointer.current;if(!p||p.id!==e.pointerId)return;if(p.moved){suppressed.current=performance.now()+260;if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId)}delete e.currentTarget.dataset.drag;pointer.current=null};
 const key=(e:KeyboardEvent<HTMLDivElement>)=>{if(phaseRef.current!=="inside"){if(e.key==="Escape")finishEntrance();return}if(roomRef.current!=="gallery")return;if(e.target!==e.currentTarget&&["SELECT","INPUT","BUTTON"].includes((e.target as HTMLElement).tagName)&&e.key!=="Escape")return;if(e.key==="ArrowRight")nudge(1);else if(e.key==="ArrowLeft")nudge(-1);else if(e.key==="Home")travel(Math.round(target.current/360)*360);else if(e.key==="Escape")stopEditorialPreview();else return;e.preventDefault()};
 const open=(entry:ArchiveEntry,el:HTMLButtonElement)=>{if(phaseRef.current!=="inside"||transitionRef.current||performance.now()<suppressed.current)return;stopEditorialPreview();onOpen(entry,el)};
 const allowed=()=>roomRef.current==="gallery"&&phaseRef.current==="inside"&&!transitionRef.current&&!pointer.current&&!moving.current&&performance.now()>=suppressed.current;
 return <section className={styles.house} data-orbit-archive data-house-archive id="orbit-work" aria-label="House of Work interactive 360-degree gallery">
  <div className={styles.stage} ref={stage} data-scene={room==="entrance"?phase:room} data-room={room} data-room-transition={transition?.step} data-transition-target={transition?.to} tabIndex={0} aria-label={room==="gallery"?"Gallery. Drag or use arrow keys to rotate. Home returns to the first work.":roomNames[room]} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key}>
   {room==="gallery"&&<>
    <div className={styles.floor} aria-hidden="true"/>
    <div className={styles.camera} ref={camera} data-orbit-stage data-heading="0.00">{bays.map((bay,i)=>bay.entry?<ProjectBay key={bay.entry.key} entry={bay.entry} number={bay.number} total={entries.length} enabled={!transition} onOpen={open} allowPreview={allowed}/>:bay.exit?<section key="hall-door" className={styles.wall+" "+styles.exitWall} data-house-bay data-project="hall" data-opening={transition?.to==="hall"&&transition.step!=="preparing"} aria-label="Return to hall"><div className={styles.galleryDoorFrame}>{transition?.to==="hall"&&transition.step!=="preparing"&&<div className={styles.galleryDoorPortal}/>}<button type="button" className={styles.galleryDoor} data-house-gallery-exit tabIndex={-1} aria-label="Open door to hall" disabled={Boolean(transition)} onPointerEnter={e=>{if(e.pointerType==="mouse")void prefetchRoomImage("hall")}} onClick={()=>moveRoom("hall")}><span>Hall ↗</span></button></div></section>:<ScreeningBay key="house-screen" entry={featured} allowAction={allowed} enabled={!transition&&Math.abs(i-currentIndex)<=1}/>)}</div>
    <div className={styles.instruction}><i/>Drag or scroll to explore<i/></div>
   </>}
   {room!=="entrance"&&room!=="gallery"&&<HouseRoomScene key={room} room={room as InteriorRoom} transition={transition} entries={entries} data={data} profileState={profileState} onMove={moveRoom} onProfile={onProfile} onOpen={open}/>}
   {room!=="entrance"&&<><HouseMap room={room} disabled={Boolean(transition)} onMove={moveRoom}/><button type="button" className={styles.roomBack} aria-label={room==="hall"?"Return to entrance":"Return to hall"} disabled={Boolean(transition)} onClick={()=>moveRoom(room==="hall"?"entrance":"hall")}>← <span>{room==="hall"?"Outside":"Hall"}</span></button></>}
   {roomError&&<div className={styles.roomError} role="alert">{roomError}</div>}
   {room==="entrance"&&<div ref={overlay} className={styles["entry-overlay"]} data-phase={phase} data-open={phase==="open"||phase==="threshold"?"true":undefined} data-finished={phase==="inside"?"true":undefined} aria-hidden={phase==="inside"} onPointerDown={e=>e.stopPropagation()}>
    <div className={styles["exterior-world"]}><div className={styles.facade}/><div className={styles.housePlaque}><i/><h1>Sai Kumar</h1><span>SOFTWARE &amp; PRODUCT ENGINEER</span></div><div className={styles.doorway} data-house-door>
     <div className={styles.portal} style={phase!=="entrance"?{backgroundImage:`url("${roomImage("hall")}")`,backgroundSize:"cover",backgroundPosition:"center"}:undefined}/>
<button type="button" className={styles["door-leaf"]} aria-label="Open the front door" onPointerEnter={e=>{if(e.pointerType==="mouse")void prefetchRoomImage("hall")}} onFocus={()=>void prefetchRoomImage("hall")} tabIndex={phase==="entrance"?0:-1} onClick={begin}/>
    </div></div>
    <div className={styles["entry-vignette"]}/>


    <div className={styles["entry-action"]}><button type="button" className={styles["enter-button"]} data-house-enter onPointerEnter={e=>{if(e.pointerType==="mouse")void prefetchRoomImage("hall")}} disabled={phase!=="entrance"} tabIndex={phase==="entrance"?0:-1} onClick={begin}><span className={styles["enter-icon"]}>↗</span><span>{phase==="entrance"?"Enter the house":introText[phase]}</span></button><button type="button" className={styles["skip-entry"]} data-house-skip tabIndex={phase==="inside"?-1:0} onClick={finishEntrance}>Skip entrance</button></div>
    <div className={styles["entry-disclosure"]}>Original architectural concept / Interactive portfolio</div>
   </div>}
  </div>
  {dock&&createPortal(<div className={styles.travel} aria-label="House navigation">{room==="gallery"?<><button type="button" aria-label="Previous work" onClick={()=>nudge(-1)}>←</button><output aria-live="polite">{current?.entry?pad(current.number)+" / "+pad(entries.length):current?.exit?"Hall":"Screen"}</output><span className={styles["dock-title"]}>{current?.entry?.title||(current?.exit?"Return to hall":"Project screening")}</span><button type="button" aria-label="Next work" onClick={()=>nudge(1)}>→</button></>:<output aria-live="polite">{transition?`Walking to ${roomNames[transition.to]}`:roomNames[room]}</output>}{room!=="entrance"&&<button className={styles.origin} type="button" data-orbit-origin aria-label="Return to entrance" onClick={reset} disabled={Boolean(transition)}>Entrance</button>}</div>,dock)}
 </section>;
}

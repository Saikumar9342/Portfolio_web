"use client";
/* eslint-disable @next/next/no-img-element -- the gallery uses verified optimized local concept assets and owner-published artwork URLs. */
import {useEffect,useLayoutEffect,useMemo,useRef,useState,type KeyboardEvent,type PointerEvent} from "react";
import {createPortal} from "react-dom";
import type {PortfolioContent} from "@/hooks/usePortfolio";
import type {ProfileSheet} from "./spatial-profile-routing";
import {HouseRoomScene,HouseMap,changeHouseUrl,initialHouseRoom,prefetchRoomImage,roomImage,roomNames,type HouseRoom,type RoomTransition,type InteriorRoom,type HouseProfileState,type Door} from "./house-rooms";
import type {ArchiveEntry} from "./spatial-archive-data";
import {EditorialMotion,motionSource,screeningSource,stopEditorialPreview,useEditorialPreview} from "./editorial-motion";
import styles from "./house-archive.module.css";
import {PanoramaHall,isPanoramaHall,panoramaHeading,panoramaDoorHeading} from "./house-panorama";
import {InterestJournal,ProjectIndexBook} from "./house-objects";
import {ResumeNotebook} from "./house-personal";
import {HouseSoundContext,useHouseAudio,useHouseSound} from "./house-sound";

type Props={entries:ArchiveEntry[];data:PortfolioContent;profileState:HouseProfileState;onProfile:(sheet:ProfileSheet,el:HTMLElement)=>void;projectsState:"loading"|"ready"|"unavailable";onOpen:(entry:ArchiveEntry,el:HTMLButtonElement)=>void;dock:HTMLElement|null};
type Phase="arrival"|"walking"|"returning"|"entrance"|"approach"|"open"|"threshold"|"inside";
type Bay={entry:ArchiveEntry;number:number;exit?:false}|{entry:null;number:0;exit?:boolean};
const mod=(n:number,m:number)=>((n%m)+m)%m;
const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
const pad=(n:number)=>String(n).padStart(2,"0");
const reduced=()=>typeof window!=="undefined"&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const HOUSE="/spatial-archive/house";
let arrivalDecode:Promise<boolean>|undefined;
function prefetchArrival(){if(arrivalDecode)return arrivalDecode;arrivalDecode=new Promise<boolean>(resolve=>{const image=new Image();let settled=false;const finish=(ok:boolean)=>{if(settled)return;settled=true;clearTimeout(timer);if(!ok)arrivalDecode=undefined;resolve(ok)};const timer=window.setTimeout(()=>finish(false),4500);image.onload=()=>image.decode?image.decode().then(()=>finish(true),()=>finish(true)):finish(true);image.onerror=()=>finish(false);image.src=HOUSE+"/arrival.webp"});return arrivalDecode}
const introText:Record<Phase,string>={arrival:"At the garden path",walking:"Walking to the entrance",returning:"Returning to the garden",entrance:"At the entrance",approach:"Approaching the door",open:"Opening the door",threshold:"Through the threshold",inside:"Inside the house"};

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
     {entry.cover&&!failed?<img className={styles.artwork} draggable={false} data-orbit-image src={entry.cover} alt={entry.provenance?.startsWith("Project image")?entry.title+" supplied project image":entry.title+" original editorial concept artwork"} decoding="async" loading={number<=3?"eager":"lazy"} fetchPriority={number===1?"high":"auto"} onError={()=>setFailed(true)}/>:<span className={styles["fallback-art"]}>{entry.title}</span>}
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
 const clip=entry?screeningSource(entry):undefined;const preview=useEditorialPreview(entry||empty,enabled&&Boolean(clip),clip?.source);
 const available=Boolean(clip),sound=useHouseSound();
 const toggle=()=>{if(!enabled||!available||!allowAction())return;sound.effect("power");preview.active?preview.stop():preview.start(true)};
 return <section className={styles.wall+" "+styles["tv-wall"]} data-house-bay data-project="screen" aria-label="Project screening">
   <figure className={styles["gallery-print"]}>
    <button type="button" className={styles["tv-screen"]} data-house-tv data-playing={preview.playing?"true":"false"} aria-label={preview.active?"Turn project screen off":"Play featured project motion preview"} aria-pressed={preview.active} disabled={!available} tabIndex={-1} onClick={toggle}>
     <span className={styles["tv-reflection"]}/><span className={styles["tv-standby"]}><span className={styles["power-symbol"]}>⏻</span><strong>{preview.active?"Preparing preview…":"Project screening"}</strong><small>{available?"Play a featured motion preview":"Preview not available"}</small></span>
     <EditorialMotion preview={preview} className={styles["tv-video"]}/><span className={styles["tv-bezel"]}/><span className={styles["tv-power"]}/>
    </button>
    <figcaption><span className={styles["panel-index"]}>SCREEN</span><span className={styles["project-name"]}><span><strong>Project screening</strong><small>{entry?entry.title+" · "+(clip?.label||"Featured project preview"):"Featured project preview"}</small></span></span><button type="button" className={styles["tv-toggle"]} data-house-tv-toggle disabled={!available} tabIndex={-1} aria-label={preview.active?"Turn screen off":"Turn screen on"} onClick={toggle}>⏻</button></figcaption>
   </figure>
 </section>
}

export function HouseArchive({entries,projectsState,onOpen,dock,data,profileState,onProfile}:Props){
 const [room,setRoom]=useState<HouseRoom>(()=>initialHouseRoom()),roomRef=useRef<HouseRoom>(room),[transition,setTransition]=useState<RoomTransition|null>(null),transitionRef=useRef(false),transitionToken=useRef(0),[roomError,setRoomError]=useState("");
 const sound=useHouseAudio(room);
 const [phase,setPhase]=useState<Phase>(()=>initialHouseRoom()!=="entrance"?"inside":"arrival"),phaseRef=useRef<Phase>(phase),stage=useRef<HTMLDivElement>(null),camera=useRef<HTMLDivElement>(null),overlay=useRef<HTMLDivElement>(null);
 const keyboardLean=useRef(0),leanTarget=useRef(0),initialScale=useRef(1),timers=useRef<number[]>([]),raf=useRef(0),heading=useRef(0),target=useRef(0),pitch=useRef(0),targetPitch=useRef(0),activeRef=useRef(0),suppressed=useRef(0),moving=useRef(false);
 const [currentIndex,setCurrentIndex]=useState(0),[bell,setBell]=useState(false),[hallResume,setHallResume]=useState(false),[hallInterest,setHallInterest]=useState<HTMLElement|null>(null),[galleryIndex,setGalleryIndex]=useState(false),[hint,setHint]=useState(true);
 useEffect(()=>{if(phase!=="arrival"&&phase!=="entrance"&&phase!=="inside"){setHint(false);return}setHint(true);const timer=window.setTimeout(()=>setHint(false),4200);return()=>clearTimeout(timer)},[phase,room]);
 const bellPending=useRef(false);
 const [panoramaUnavailable,setPanoramaUnavailable]=useState(false),panoramaUnavailableRef=useRef(false);
 const panoramic=(r:HouseRoom)=>isPanoramaHall(r)&&!panoramaUnavailableRef.current;
 const fallbackPanorama=()=>{panoramaUnavailableRef.current=true;setPanoramaUnavailable(true);heading.current=0;target.current=0;pitch.current=0;targetPitch.current=0;paint()};
 const pointer=useRef<{id:number;x:number;y:number;a:number;p:number;moved:boolean}|null>(null);
 const bays=useMemo<Bay[]>(()=>{const list:Bay[]=entries.map((entry,i)=>({entry,number:i+1}));list.splice(Math.min(2,list.length),0,{entry:null,number:0});list.splice(Math.floor(list.length/2),0,{entry:null,number:0,exit:true});return list},[entries]);
 const baysRef=useRef(bays);baysRef.current=bays;
 const featured=entries.find(e=>e.title.toLowerCase()==="anithix"&&screeningSource(e)?.recorded)||entries.find(e=>screeningSource(e)?.recorded)||entries.find(e=>screeningSource(e));
 const current=bays[Math.min(currentIndex,bays.length-1)];
 const clearTimers=()=>{for(const id of timers.current)window.clearTimeout(id);timers.current=[];if(bellPending.current){bellPending.current=false;setBell(false);sound.stop("doorbell");sound.cancelWalk()}};
 const setScene=(next:Phase)=>{phaseRef.current=next;setPhase(next)};
 const settleRoom=(next:HouseRoom,record=true)=>{
   clearTimers();sound.cancelWalk();stopEditorialPreview();transitionToken.current++;transitionRef.current=false;setTransition(null);setRoomError("");setHallResume(false);setHallInterest(null);setGalleryIndex(false);
   const previous=roomRef.current;roomRef.current=next;setRoom(next);setScene(next==="entrance"?(previous!=="entrance"&&!reduced()?"returning":"arrival"):"inside");
   if(next==="entrance"&&phaseRef.current==="returning"){transitionRef.current=true;sound.walk();timers.current.push(window.setTimeout(()=>{transitionRef.current=false;setScene("arrival");layoutEntrance()},1600))}
   if(record)changeHouseUrl(next);
   keyboardLean.current=0;leanTarget.current=0;target.current=panoramic(next)?panoramaHeading(next):0;heading.current=target.current;pitch.current=0;targetPitch.current=0;activeRef.current=0;setCurrentIndex(0);moving.current=false;pointer.current=null;
   if(raf.current)cancelAnimationFrame(raf.current);raf.current=0;stage.current?.removeAttribute("data-look-moving");stage.current?.removeAttribute("data-drag");
   requestAnimationFrame(()=>{paint();layoutEntrance();stage.current?.focus({preventScroll:true})});
 };
 const moveRoom=(next:HouseRoom,door?:Door)=>{
   const from=roomRef.current;if(from===next||transitionRef.current)return;
   if(panoramic(from)&&panoramic(next)){roomRef.current=next;setRoom(next);changeHouseUrl(next);const base=panoramaHeading(next);travel(base+Math.round((heading.current-base)/360)*360,0);return}
   if(from==="entrance"&&next==="hall"){if(phaseRef.current==="arrival"){walkToDoor();return}if(phaseRef.current==="entrance"){begin();return}}
   if(reduced()){sound.effect("door");settleRoom(next);return}
   stopEditorialPreview();clearTimers();transitionRef.current=true;setRoomError("");
   const token=++transitionToken.current;
   setTransition({from,to:next,step:"preparing",door});
   if(panoramic(from)){const angle=next==="hall"||next==="passage"?panoramaHeading(next):panoramaDoorHeading(next);if(angle!==undefined)travel(angle+Math.round((heading.current-angle)/360)*360,0)}else if(from!=="gallery")travel(0,0);
   void (next==="entrance"?Promise.all([prefetchArrival(),prefetchRoomImage(next)]).then(results=>results.every(Boolean)):prefetchRoomImage(next)).then(ok=>{
     if(token!==transitionToken.current)return;
     if(!ok){transitionRef.current=false;setTransition(null);setRoomError("This room could not load. Please try its door again.");return}
     if(reduced()){sound.effect("door");settleRoom(next);return}
     const openDoor=()=>{
       if(token!==transitionToken.current)return;
       setTransition({from,to:next,step:"opening",door});sound.effect("door");
       timers.current.push(window.setTimeout(()=>{setTransition({from,to:next,step:"walking",door});sound.walk()},760));
       timers.current.push(window.setTimeout(()=>settleRoom(next),1690));
     };
     if(from==="gallery"&&next==="hall"){
       const list=baysRef.current,i=list.findIndex(b=>b.exit),angle=i*360/list.length;
       travel(angle+Math.round((heading.current-angle)/360)*360,0);
       timers.current.push(window.setTimeout(openDoor,650));
     }else openDoor();
   });
 };
 const layoutEntrance=()=>{const s=stage.current,o=overlay.current;if(!s||!o)return;s.scrollTop=0;s.scrollLeft=0;o.scrollTop=0;o.scrollLeft=0;initialScale.current=Math.max(s.clientWidth/1672,s.clientHeight/941);if(["arrival","walking","returning","entrance"].includes(phaseRef.current)){o.style.setProperty("--camera-scale",String(initialScale.current));o.style.setProperty("--arrival-scale",String(initialScale.current))}};
 const paint=()=>{
   const s=stage.current,c=camera.current;if(!s)return;
   const isGallery=roomRef.current==="gallery",isHall=panoramic(roomRef.current),w=s.clientWidth,h=s.clientHeight;
   s.dataset.lookYaw=heading.current.toFixed(2);s.dataset.lookPitch=pitch.current.toFixed(2);
   if(isHall){s.dispatchEvent(new CustomEvent("house-camera",{detail:{yaw:heading.current,pitch:pitch.current,zoom:1+keyboardLean.current*.15}}));return}
   if(!isGallery){
     const yaw=heading.current/16,p=pitch.current/10,extent=Math.max(Math.abs(yaw),Math.abs(p));
     const zoom=(1+extent*.19)*(1+keyboardLean.current*.14),x=-yaw*w*.086,y=p*(w<=760&&roomRef.current!=="entrance"?h*.38:h)*.086;
     s.style.setProperty("--photo-look-x",x.toFixed(2)+"px");s.style.setProperty("--photo-look-y",y.toFixed(2)+"px");s.style.setProperty("--photo-look-zoom",zoom.toFixed(4));
     return;
   }
   if(!c)return;
   s.style.setProperty("--photo-look-x","0px");s.style.setProperty("--photo-look-y","0px");s.style.setProperty("--photo-look-zoom","1");
   s.style.setProperty("--gallery-floor-shift",(pitch.current*Math.min(10,h*.012)).toFixed(2)+"px");
   const list=baysRef.current,count=list.length,step=360/count;
   const scale=Math.min(w/(w<=760?620:1917),h/867,1.18),radius=2000*scale*(1-keyboardLean.current*.10);
   c.style.perspective=(3400*scale).toFixed(2)+"px";
   c.style.setProperty("--wall-scale",String(scale));c.dataset.heading=heading.current.toFixed(2);c.dataset.pitch=pitch.current.toFixed(2);s.dataset.depth=heading.current.toFixed(2);
   const idx=mod(Math.round(heading.current/step),count);if(idx!==activeRef.current){activeRef.current=idx;setCurrentIndex(idx)}
   c.querySelectorAll<HTMLElement>("[data-house-bay]").forEach((el,i)=>{
      const d=mod(i*step-heading.current+180,360)-180,visible=Math.abs(d)<=103,interactive=roomRef.current==="gallery"&&phaseRef.current==="inside"&&!transitionRef.current&&Math.abs(d)<(w<=760?step*.78:step*1.55);
      el.style.visibility=visible?"visible":"hidden";el.style.pointerEvents=interactive?"auto":"none";
      el.style.transform=`translate(-50%,-50%) rotateX(${pitch.current.toFixed(4)}deg) rotateY(${(-d).toFixed(4)}deg) translateZ(-${radius.toFixed(2)}px) scale(${scale.toFixed(4)})`;
      el.dataset.current=String(i===idx);el.setAttribute("aria-hidden",interactive?"false":"true");
      el.querySelectorAll<HTMLButtonElement>("button").forEach(b=>{b.tabIndex=interactive&&!b.disabled?0:-1});
   });
 };
 const tick=()=>{raf.current=0;if(document.hidden){moving.current=false;return}const dy=target.current-heading.current,dp=targetPitch.current-pitch.current,dz=leanTarget.current-keyboardLean.current;heading.current+=dy*.23;pitch.current+=dp*.23;keyboardLean.current+=dz*.19;if(Math.abs(dy)<.025&&Math.abs(dp)<.025&&Math.abs(dz)<.004){heading.current=target.current;pitch.current=targetPitch.current;keyboardLean.current=leanTarget.current;moving.current=false;paint();stage.current?.removeAttribute("data-look-moving");return}moving.current=true;paint();raf.current=requestAnimationFrame(tick)};
 const travel=(n:number,p=targetPitch.current)=>{stopEditorialPreview();const gallery=roomRef.current==="gallery",hall=panoramic(roomRef.current);target.current=gallery||hall?n:clamp(n,-16,16);targetPitch.current=clamp(p,hall?-42:gallery?-8:-10,hall?42:gallery?8:10);if(reduced()){heading.current=target.current;pitch.current=targetPitch.current;moving.current=false;paint()}else if(!raf.current){moving.current=true;stage.current?.setAttribute("data-look-moving","true");raf.current=requestAnimationFrame(tick)}};
 const centerLook=()=>{const base=panoramic(roomRef.current)?panoramaHeading(roomRef.current):0;travel(roomRef.current==="gallery"||panoramic(roomRef.current)?base+Math.round((target.current-base)/360)*360:0,0)};
 const nudge=(dir:number)=>{const step=360/baysRef.current.length;if(roomRef.current!=="gallery")return;travel(Math.round(target.current/step)*step+step*dir)};
 const awaitEffect=(p:Promise<boolean>|undefined,valid:()=>boolean,cancel:()=>void)=>new Promise<boolean>(resolve=>{let done=false;const timer=window.setTimeout(()=>{if(done)return;done=true;if(valid())cancel();resolve(false)},4000);Promise.resolve(p).then(result=>{if(done)return;done=true;clearTimeout(timer);resolve(Boolean(result))},()=>{if(done)return;done=true;clearTimeout(timer);resolve(false)})});
 const finishEntrance=()=>{const token=++transitionToken.current;clearTimers();sound.cancelWalk();sound.stop("door");transitionRef.current=true;void prefetchRoomImage("hall").then(ok=>{if(token!==transitionToken.current)return;if(ok)settleRoom("hall");else{transitionRef.current=false;setScene("entrance");layoutEntrance();setRoomError("The hall could not load. Please try again.")}})};
 const walkToDoor=()=>{
    if(phaseRef.current!=="arrival"||transitionRef.current)return;clearTimers();transitionRef.current=true;setRoomError("");const token=++transitionToken.current;travel(0,0);
    void prefetchRoomImage("entrance").then(ok=>{if(token!==transitionToken.current)return;if(!ok){transitionRef.current=false;setRoomError("The entrance could not load. Please try again.");return}if(reduced()){transitionRef.current=false;setScene("entrance");layoutEntrance();return}setScene("walking");sound.walk();timers.current.push(window.setTimeout(()=>{transitionRef.current=false;setScene("entrance");layoutEntrance();stage.current?.focus({preventScroll:true})},1650))});
 };
 const begin=(answered=false)=>{
    if(phaseRef.current!=="entrance"||transitionRef.current)return;if(reduced()){clearTimers();sound.effect("door");finishEntrance();return;}
    clearTimers();stopEditorialPreview();transitionRef.current=true;const o=overlay.current,s=stage.current;if(!o||!s){finishEntrance();return}
    setRoomError("");const token=++transitionToken.current;const started=performance.now();travel(0,0);setScene("approach");if(!answered)sound.walk();o.style.setProperty("--camera-scale",String(initialScale.current*1.22));
    void prefetchRoomImage("hall").then(ok=>{
      if(token!==transitionToken.current)return;
      if(!ok){transitionRef.current=false;setScene("entrance");o.style.setProperty("--camera-scale",String(initialScale.current));setRoomError("The hall could not load. Please try again.");return}
      const delay=Math.max(0,1250-(performance.now()-started));
      timers.current.push(window.setTimeout(async()=>{const valid=()=>token===transitionToken.current;if(!valid())return;
        if(answered)await awaitEffect(sound.effect("door",true),valid,()=>sound.stop("door"));else sound.effect("door");
        if(!valid())return;setScene("open");
        timers.current.push(window.setTimeout(()=>{if(!valid())return;setScene("threshold");sound.walk();o.style.setProperty("--camera-scale",String(Math.max(s.clientWidth/345,s.clientHeight/525)*1.05))},1320));
        timers.current.push(window.setTimeout(finishEntrance,2370));
      },delay));
    });
 };

 const ringDoorbell=async()=>{
   if(phaseRef.current!=="entrance"||transitionRef.current||bellPending.current)return;
   sound.cancelWalk();bellPending.current=true;setBell(true);sound.prepare(["doorbell","door","footsteps"]);void prefetchRoomImage("hall");
   const token=transitionToken.current,valid=()=>bellPending.current&&token===transitionToken.current&&phaseRef.current==="entrance";
   // Cold-cache network and decode latency must never reorder physical sounds.
   await awaitEffect(sound.effect("doorbell",true),valid,()=>sound.stop("doorbell"));if(!valid())return;
   timers.current.push(window.setTimeout(async()=>{
    if(!valid())return;
    await awaitEffect(sound.walk(true,true),valid,()=>sound.cancelWalk());if(!valid())return;
    timers.current.push(window.setTimeout(()=>{if(!valid())return;bellPending.current=false;setBell(false);sound.cancelWalk();begin(true)},1490));
   },870));
 };

 // Resize, visibility and navigation use the live camera and entries; no frame runs when settled.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 useLayoutEffect(()=>{if(panoramic(room)&&room==="passage"&&heading.current===0&&target.current===0){heading.current=panoramaHeading(room);target.current=heading.current}paint();layoutEntrance()},[bays.length,phase,room,panoramaUnavailable]);
 // eslint-disable-next-line react-hooks/exhaustive-deps
 useEffect(()=>{
    const s=stage.current;if(!s)return;
    const wheel=(e:WheelEvent)=>{if((e.target as Element|null)?.closest("[data-camera-ui],dialog"))return;e.preventDefault();if(phaseRef.current==="entrance"||phaseRef.current==="arrival"){return}if(phaseRef.current!=="inside"||(roomRef.current!=="gallery"&&!panoramic(roomRef.current))||transitionRef.current)return;travel(target.current+(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)*.075*(e.deltaMode===1?18:1))};
    const resize=new ResizeObserver(()=>{paint();layoutEntrance()});resize.observe(s);s.addEventListener("wheel",wheel,{passive:false});
    const visibility=()=>{if(document.hidden){stopEditorialPreview();if(raf.current)cancelAnimationFrame(raf.current);raf.current=0;moving.current=false}else{heading.current=target.current;pitch.current=targetPitch.current;keyboardLean.current=leanTarget.current;paint()}};
    const query=window.matchMedia("(prefers-reduced-motion: reduce)"),onMotion=()=>{if(query.matches){stopEditorialPreview();if(phaseRef.current==="walking"||phaseRef.current==="returning"){clearTimers();transitionRef.current=false;setScene(phaseRef.current==="walking"?"entrance":"arrival");layoutEntrance()}else if(phaseRef.current==="approach"||phaseRef.current==="open"||phaseRef.current==="threshold")finishEntrance();heading.current=target.current;pitch.current=targetPitch.current;paint()}};
    const pop=()=>{const next=initialHouseRoom();if(roomRef.current!==next)settleRoom(next,false)};const overview=()=>settleRoom("entrance");window.addEventListener("house-return-overview",overview);window.addEventListener("popstate",pop);document.addEventListener("visibilitychange",visibility);query.addEventListener("change",onMotion);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- invalidate every pending room request on unmount, rather than a captured token.
    return()=>{transitionToken.current++;clearTimers();window.removeEventListener("popstate",pop);window.removeEventListener("house-return-overview",overview);resize.disconnect();s.removeEventListener("wheel",wheel);document.removeEventListener("visibilitychange",visibility);query.removeEventListener("change",onMotion);if(raf.current)cancelAnimationFrame(raf.current);stopEditorialPreview()}
 },[]);
 const down=(e:PointerEvent<HTMLDivElement>)=>{
   if(transitionRef.current||!(phaseRef.current==="inside"||phaseRef.current==="entrance"||phaseRef.current==="arrival")||(e.pointerType==="mouse"&&e.button!==0)||!e.isPrimary)return;
   if((e.target as HTMLElement).closest("[data-camera-ui],input,select,textarea"))return;
   pointer.current={id:e.pointerId,x:e.clientX,y:e.clientY,a:target.current,p:targetPitch.current,moved:false};
 };
 const move=(e:PointerEvent<HTMLDivElement>)=>{
   const p=pointer.current;if(!p||p.id!==e.pointerId||transitionRef.current)return;
   const dx=e.clientX-p.x,dy=e.clientY-p.y;
   if(Math.hypot(dx,dy)>7||p.moved){
     if(!p.moved){p.moved=true;stopEditorialPreview();try{e.currentTarget.setPointerCapture(e.pointerId)}catch{}e.currentTarget.dataset.drag="true"}
     const gallery=roomRef.current==="gallery",hall=panoramic(roomRef.current);travel(p.a-dx*(hall?(e.pointerType==="touch"?.48:.22):gallery?.12:.075),p.p+dy*(hall?.14:gallery?.045:.065));
   }
 };
 const up=(e:PointerEvent<HTMLDivElement>)=>{const p=pointer.current;if(!p||p.id!==e.pointerId)return;if(p.moved){suppressed.current=performance.now()+240;if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);e.currentTarget.focus({preventScroll:true})}delete e.currentTarget.dataset.drag;pointer.current=null};
 const key=(e:KeyboardEvent<HTMLDivElement>|globalThis.KeyboardEvent)=>{
   if(e.altKey||e.ctrlKey||e.metaKey||document.querySelector("dialog[open]"))return;
   if(transitionRef.current){if(e.key==="Escape"&&roomRef.current==="entrance")finishEntrance();return}
   const origin=e.target as HTMLElement|null;if(origin?.closest("input,textarea,select,button,a,[contenteditable],details,[data-camera-ui]")&&e.key!=="Escape")return;
   const gallery=roomRef.current==="gallery",hall=panoramic(roomRef.current),roomNow=roomRef.current,k=e.key.toLowerCase();
   const lean=(delta:number)=>{const next=clamp(leanTarget.current+delta,0,1);if(next===leanTarget.current)return;leanTarget.current=next;if(!e.repeat)sound.walk();if(reduced()){keyboardLean.current=next;paint()}else if(!raf.current)raf.current=requestAnimationFrame(tick)};
   switch(k){
    case "arrowright":gallery?nudge(1):travel(target.current+(hall?15:4));break;
    case "arrowleft":gallery?nudge(-1):travel(target.current-(hall?15:4));break;
    case "d":travel(target.current+(hall?7:gallery?7:3));break;
    case "a":travel(target.current-(hall?7:gallery?7:3));break;
    case "arrowup":travel(target.current,targetPitch.current+3);break;
    case "arrowdown":travel(target.current,targetPitch.current-3);break;
    case "w":{
      if(e.repeat){if(roomNow!=="entrance")lean(.12);break}
      sound.gesture();
      if(roomNow==="entrance"){if(phaseRef.current==="arrival")walkToDoor();else if(phaseRef.current==="entrance")begin();break}
      if(hall){const doors:HouseRoom[]=["screening","entrance","office","gallery","study","bedroom","kitchen"],facing=doors.map(r=>({room:r,angle:panoramaDoorHeading(r)})).filter(d=>d.angle!==undefined).map(d=>({...d,distance:Math.abs(mod(d.angle!-heading.current+180,360)-180)})).sort((a,b)=>a.distance-b.distance)[0];if(facing&&facing.distance<15&&Math.abs(pitch.current)<14){moveRoom(facing.room);break}}
      if(gallery&&baysRef.current[activeRef.current]?.exit){moveRoom("hall");break}
      lean(.38);break
    }
    case "s":{
      if(leanTarget.current>.05){lean(-.38);break}
      if(e.repeat)break;sound.gesture();
      if(roomNow==="entrance"){if(phaseRef.current==="entrance"){clearTimers();sound.cancelWalk();if(reduced()){setScene("arrival");layoutEntrance()}else{transitionRef.current=true;setScene("returning");sound.walk();timers.current.push(window.setTimeout(()=>{transitionRef.current=false;setScene("arrival");layoutEntrance()},1600))}}break}
      moveRoom(roomNow==="hall"?"entrance":roomNow==="office"||roomNow==="kitchen"?"passage":"hall");break
    }
    case "home":keyboardLean.current=0;leanTarget.current=0;centerLook();paint();break;
    case "t":if(roomNow==="hall"||roomNow==="passage"){if(hall)travel(target.current+180,0);else moveRoom(roomNow==="hall"?"passage":"hall");break}return;
    case "escape":stopEditorialPreview();return;
    default:return;
   }e.preventDefault();
 };
 const keyboardHandler=useRef(key);keyboardHandler.current=key;
 useEffect(()=>{const globalKey=(e:globalThis.KeyboardEvent)=>{if(e.target===document.body||e.target===document.documentElement){if(document.querySelector("dialog[open]"))return;keyboardHandler.current(e);if(e.defaultPrevented)stage.current?.focus({preventScroll:true})}};window.addEventListener("keydown",globalKey);return()=>window.removeEventListener("keydown",globalKey)},[]);
 const open=(entry:ArchiveEntry,el:HTMLButtonElement)=>{if(phaseRef.current!=="inside"||transitionRef.current||performance.now()<suppressed.current)return;stopEditorialPreview();sound.effect("paper");onOpen(entry,el)};
 const allowed=()=>roomRef.current==="gallery"&&phaseRef.current==="inside"&&!transitionRef.current&&!pointer.current&&!moving.current&&performance.now()>=suppressed.current;
 return <HouseSoundContext.Provider value={sound}><section className={styles.house} data-orbit-archive data-house-archive id="orbit-work" aria-label="House of Work interactive first-person portfolio" onClickCapture={e=>{if(!e.nativeEvent.isTrusted||performance.now()<suppressed.current&&e.detail!==0)return;const target=(e.target as HTMLElement).closest("button,a");if(target&&!target.closest("[data-house-sound-toggle]"))sound.gesture()}}>
  <div className={styles.stage} ref={stage} data-scene={room==="entrance"?phase:room} data-room={room} data-room-transition={transition?.step} data-transition-target={transition?.to} tabIndex={0} aria-label={roomNames[room]+". Drag or use arrow keys to look around. W approaches or enters, S steps back, A and D look left and right. Home centers the view."} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onDragStart={e=>e.preventDefault()} onLostPointerCapture={e=>{if(e.target===e.currentTarget)up(e)}} onClickCapture={e=>{if(performance.now()<suppressed.current&&e.detail!==0){e.preventDefault();e.stopPropagation()}}} onKeyDown={key}>
   {room==="gallery"&&<>
    <div className={styles.floor} aria-hidden="true"/>
    <div className={styles.camera} ref={camera} data-orbit-stage data-heading="0.00">{bays.map((bay,i)=>bay.entry?<ProjectBay key={bay.entry.key} entry={bay.entry} number={bay.number} total={entries.length} enabled={!transition} onOpen={open} allowPreview={allowed}/>:bay.exit?<section key="hall-door" className={styles.wall+" "+styles.exitWall} data-house-bay data-project="hall" data-opening={transition?.to==="hall"&&transition.step!=="preparing"} aria-label="Return to hall"><div className={styles.galleryDoorFrame}>{transition?.to==="hall"&&transition.step!=="preparing"&&<div className={styles.galleryDoorPortal}/>}<button type="button" className={styles.galleryDoor} data-house-gallery-exit tabIndex={-1} aria-label="Open door to hall" disabled={Boolean(transition)} onPointerEnter={e=>{if(e.pointerType==="mouse")void prefetchRoomImage("hall")}} onClick={()=>moveRoom("hall")}><span>Hall ↗</span></button></div><button type="button" className={styles.galleryIndexPlaque} data-gallery-index aria-label="Read the printed project index" onClick={()=>{sound.effect("paper");setGalleryIndex(true)}}><small>THE GALLERY</small><strong>Project<br/>index.</strong><span>{entries.length} works ↗</span></button></section>:<ScreeningBay key="house-screen" entry={featured} allowAction={allowed} enabled={!transition&&Math.abs(i-currentIndex)<=1}/>)}</div>

   </>}
   {(room==="hall"||room==="passage")&&!panoramaUnavailable&&<PanoramaHall room={room} transition={transition} onMove={moveRoom} onFallback={fallbackPanorama} onResume={()=>{sound.effect("paper");setHallResume(true)}} onInterest={el=>{sound.effect("paper");setHallInterest(el)}}/>}
   {room!=="entrance"&&room!=="gallery"&&(!isPanoramaHall(room)||panoramaUnavailable)&&<HouseRoomScene key={room} room={room as InteriorRoom} transition={transition} entries={entries} data={data} profileState={profileState} onMove={moveRoom} onProfile={onProfile} onOpen={open}/>}
   {hint&&!transition&&<span className={styles.sceneHint} role="status">{room==="entrance"?(phase==="arrival"?"Follow the illuminated path":"Touch the door or ring the bell"):(room==="hall"||room==="passage"||room==="gallery")?"Drag or arrows to look · W / A / S / D to explore":"Drag or arrows to look · W / A / S / D to explore"}</span>}
   {roomError&&<div className={styles.roomError} role="alert">{roomError}</div>}
   {room==="entrance"&&<div ref={overlay} className={styles["entry-overlay"]} data-phase={phase} data-open={phase==="open"||phase==="threshold"?"true":undefined} data-finished={phase==="inside"?"true":undefined} aria-hidden={phase==="inside"}>
    {(phase==="arrival"||phase==="walking"||phase==="returning")&&<div className={styles.arrivalWorld} data-arrival-world aria-hidden={phase!=="arrival"}><div className={styles.arrivalPhoto}/><div className={styles.arrivalPlaque}><small>HOUSE OF WORK</small><h1>Sai Kumar</h1><span>Software &amp; product engineer</span></div><button type="button" className={styles.arrivalDoor} aria-label="Walk up the garden path to the front door" onClick={walkToDoor} onPointerEnter={e=>{if(e.pointerType==="mouse")void prefetchRoomImage("entrance")}} onFocus={()=>void prefetchRoomImage("entrance")} tabIndex={phase==="arrival"?0:-1}><i/><span>Walk to the door</span></button></div>}
    {phase!=="arrival"&&<div className={styles["exterior-world"]} aria-hidden={phase==="walking"||phase==="returning"}><div className={styles.facade}/><div className={styles.housePlaque}><i/><h1>Sai Kumar</h1><span>SOFTWARE &amp; PRODUCT ENGINEER</span></div>{phase==="entrance"&&<button type="button" className={styles.exteriorDoorbell} data-doorbell data-ringing={bell} aria-label="Ring the doorbell" onClick={ringDoorbell}><span role={bell?"status":undefined}>{bell?"Someone is coming":"Ring bell"}</span></button>}<div className={styles.doorway} data-house-door>
     <div className={styles.portal} style={["approach","open","threshold"].includes(phase)?{backgroundImage:`url("${roomImage("hall")}")`,backgroundSize:"cover",backgroundPosition:"center"}:undefined}/>
<button type="button" className={styles["door-leaf"]} aria-label="Open the front door" onPointerEnter={e=>{if(e.pointerType==="mouse")void prefetchRoomImage("hall")}} onFocus={()=>void prefetchRoomImage("hall")} tabIndex={phase==="entrance"?0:-1} onClick={()=>begin()}/>
    </div></div>}
    <div className={styles["entry-vignette"]}/>


    {!dock&&<div className={styles["entry-action"]} data-camera-ui><button type="button" className={styles["enter-button"]} data-house-enter onPointerEnter={e=>{if(e.pointerType==="mouse")void prefetchRoomImage(phase==="arrival"?"entrance":"hall")}} disabled={phase!=="entrance"&&phase!=="arrival"} tabIndex={phase==="entrance"||phase==="arrival"?0:-1} onClick={phase==="arrival"?walkToDoor:()=>begin()}><span className={styles["enter-icon"]} aria-hidden="true">↗</span><span>{phase==="arrival"?"Walk to the door":phase==="entrance"?"Open the door":introText[phase]}</span></button><button type="button" className={styles["skip-entry"]} data-house-skip tabIndex={phase==="inside"?-1:0} onClick={finishEntrance}>Skip entrance</button></div>}
    <div className={styles["entry-disclosure"]+" "+styles.srOnly}>Original architectural concept / Interactive portfolio</div>
   </div>}
  </div>
  {hallInterest&&<InterestJournal initial="travel" onClose={()=>setHallInterest(null)} onAbout={()=>onProfile("about",hallInterest)}/>}
  {hallResume&&<ResumeNotebook data={data} profileState={profileState} entries={entries} onClose={()=>setHallResume(false)}/> }
  {galleryIndex&&<ProjectIndexBook entries={entries} onClose={()=>setGalleryIndex(false)} onOpen={open}/> }
  {dock&&createPortal(<div className={styles.travel+" "+styles.travelPlain} aria-label="House navigation">
    {room==="entrance"?<><button type="button" data-house-enter disabled={phase!=="arrival"&&phase!=="entrance"} onClick={phase==="arrival"?walkToDoor:()=>begin()}>{phase==="arrival"?"Walk to the door":phase==="entrance"?"Open the door":introText[phase]}</button><span aria-hidden="true">·</span><button type="button" data-house-skip onClick={finishEntrance}>Skip entrance</button></>:<>
    {room==="gallery"&&<><button type="button" aria-label="Previous work" className={styles.galleryNavText} onClick={()=>nudge(-1)}>←</button><output aria-live="polite">{current?.entry?pad(current.number)+" / "+pad(entries.length):current?.exit?"Hall":"Screen"}</output><button type="button" aria-label="Next work" className={styles.galleryNavText} onClick={()=>nudge(1)}>→</button></>}
    {room!=="gallery"&&<output className={styles.roomLabel} aria-live="polite">{transition?"Walking to "+roomNames[transition.to]:roomNames[room]}</output>}
    <button type="button" aria-label={room==="hall"?"Return to entrance":(room==="kitchen"||room==="office")?"Return to kitchen passage":"Return to hall"} disabled={Boolean(transition)} onClick={()=>moveRoom(room==="hall"?"entrance":(room==="kitchen"||room==="office")?"passage":"hall")}>{room==="hall"?"Outside":(room==="kitchen"||room==="office")?"Hall":"Hall"}</button>
    <HouseMap room={room} disabled={Boolean(transition)} onMove={moveRoom} onCenter={centerLook} footer/>
    {room==="gallery"&&<button type="button" className={styles.galleryIndexText} onClick={()=>{sound.effect("paper");setGalleryIndex(true)}}>Index</button>}</>}
    <button type="button" className={styles.soundToggle} data-house-sound-toggle aria-label={sound.active?"Mute house sound":"Enable house sound"} aria-pressed={sound.active} onClick={sound.toggle}><span aria-hidden="true">♪</span> Sound<span className={styles.soundState}> {sound.active?"on":"off"}</span></button>
  </div>,dock)}
 </section></HouseSoundContext.Provider>;
}

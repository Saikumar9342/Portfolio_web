"use client";
/* eslint-disable @next/next/no-img-element -- local optimized photographs and the existing approved project art are intentionally rendered as direct DOM images. */
import {useCallback,useEffect,useLayoutEffect,useMemo,useRef,useState,type CSSProperties} from "react";
import {createPortal} from "react-dom";
import type {PortfolioContent} from "@/hooks/usePortfolio";
import type {ArchiveEntry} from "./spatial-archive-data";
import type {ProfileSheet} from "./spatial-profile-routing";
import {EditorialMotion,motionSource,screeningSource,stopEditorialPreview,useEditorialPreview} from "./editorial-motion";
import styles from "./house-rooms.module.css";
import {KitchenWorkbench} from "./house-kitchen";
import {HiddenPhone,ResumeNotebook,OfficePC} from "./house-personal";
import {RoomRefreshments} from "./house-refreshments";
import {InterestJournal,LocalClock,type Interest} from "./house-objects";
import {useHouseSound} from "./house-sound";

export type HouseRoom="entrance"|"hall"|"gallery"|"study"|"screening"|"bedroom"|"kitchen"|"passage"|"office";
export type InteriorRoom=Exclude<HouseRoom,"entrance"|"gallery">;
export type HouseProfileState="loading"|"ready"|"unavailable";
export type Rect={x:number;y:number;w:number;h:number};
export type Door={room:HouseRoom;rect:Rect;hinge?:"left"|"right";label?:string;clip?:string};
type Geometry={width:number;height:number;doors:Door[];wall?:Rect;screen?:Rect;wardrobe?:Rect;kitchenBoard?:Rect;officeScreen?:Rect};
export const roomNames:Record<HouseRoom,string>={entrance:"Entrance",hall:"Hall",gallery:"Project gallery",study:"Career study",screening:"Screening room",bedroom:"Quiet room",kitchen:"Skills kitchen",passage:"Kitchen passage",office:"Office"};
const HOUSE="/spatial-archive/house";
export function roomImage(room:HouseRoom){return `${HOUSE}/${room==="entrance"?"entrance-refined":room==="study"?"study-curated":room==="screening"?"house-screening-snacks":room==="gallery"?"gallery":room}.webp`;}
const decodedRooms=new Set<HouseRoom>();
let pendingImage:{room:HouseRoom;promise:Promise<boolean>}|null=null;
export function prefetchRoomImage(room:HouseRoom):Promise<boolean>{
 if(decodedRooms.has(room))return Promise.resolve(true);
 if(pendingImage)return pendingImage.room===room?pendingImage.promise:pendingImage.promise.then(()=>prefetchRoomImage(room));
 const image=new Image();
 const promise=new Promise<boolean>(resolve=>{
  let settled=false;const finish=(ok:boolean)=>{if(settled)return;settled=true;clearTimeout(timer);if(ok)decodedRooms.add(room);if(pendingImage?.room===room)pendingImage=null;resolve(ok)};
  const timer=window.setTimeout(()=>finish(false),4500);
  image.onload=()=>{if(image.decode)image.decode().then(()=>finish(true),()=>finish(true));else finish(true)};
  image.onerror=()=>finish(false);image.src=roomImage(room);
 });
 pendingImage={room,promise};return promise;
}
export function validHouseRoom(value:string|null):HouseRoom|undefined{return value&&Object.hasOwnProperty.call(roomNames,value)?value as HouseRoom:undefined;}
export function initialHouseRoom():HouseRoom{
 if(typeof window==="undefined")return "entrance";
 const query=new URLSearchParams(location.search);
 return validHouseRoom(query.get("room"))||(query.has("project")?"gallery":undefined)||(query.get("view")==="profile"||/^(#about|#contact|#skills|#experience|#credits)$/.test(location.hash)?"hall":"entrance");
}
export function changeHouseUrl(room:HouseRoom,replace=false){
 const url=new URL(location.href);
 url.searchParams.delete("project");
 if(room==="entrance")url.searchParams.delete("room");else url.searchParams.set("room",room);
 if(url.searchParams.get("view")==="profile")url.searchParams.delete("view");
 if(/^(#about|#contact|#skills|#experience|#credits)$/.test(url.hash))url.hash="";
 const next=url.pathname+url.search+url.hash;
 if(next!==location.pathname+location.search+location.hash)window.history[replace?"replaceState":"pushState"](window.history.state,"",next);
}
// Source-image coordinates, calibrated against each original architectural scene.
export const geometry:Record<InteriorRoom,Geometry>={
 hall:{width:1672,height:941,doors:[
  {room:"gallery",rect:{x:526,y:316,w:164,h:359},clip:"polygon(0 0,100% 0,100% 73%,56% 73%,56% 100%,0 100%)"},
  {room:"study",rect:{x:1001,y:316,w:166,h:359}},
  {room:"screening",rect:{x:126,y:53,w:171,h:888},clip:"polygon(0 0,100% 12.61%,100% 91%,40.35% 100%,0 100%)"},
  {room:"bedroom",rect:{x:1380,y:53,w:163,h:888},hinge:"right",clip:"polygon(0 12.61%,100% 0,100% 100%,60.12% 100%,0 91.55%)"}
 ]},
 study:{width:1672,height:941,doors:[{room:"hall",rect:{x:1431,y:84,w:234,h:774},hinge:"right"}],wall:{x:245,y:126,w:1110,h:380}},
 screening:{width:1672,height:941,doors:[{room:"hall",rect:{x:32,y:151,w:224,h:634},hinge:"right"}],screen:{x:471,y:140,w:883,h:447}},
 bedroom:{width:1672,height:941,doors:[{room:"hall",rect:{x:1528,y:22,w:106,h:885},hinge:"right",label:"Hall",clip:"polygon(0 8.81%,100% 0,100% 100%,0 92.32%)"}],wardrobe:{x:715,y:46,w:729,h:763}},
 passage:{width:1671,height:941,doors:[{room:"entrance",rect:{x:427,y:278,w:199,h:457},label:"Outside"},{room:"kitchen",rect:{x:1040,y:278,w:210,h:457},clip:"polygon(0 0,100% 0,100% 72%,80% 72%,80% 100%,0 100%)"},{room:"office",rect:{x:1467,y:53,w:103,h:888},hinge:"right",clip:"polygon(0 12%,100% 0,100% 100%,0 92%)"},{room:"bedroom",rect:{x:108,y:53,w:107,h:888},clip:"polygon(0 0,100% 12%,100% 92%,0 100%)"}]},
 kitchen:{width:1672,height:941,doors:[{room:"passage",rect:{x:116,y:183,w:239,h:578},label:"Hall"}],kitchenBoard:{x:535,y:662,w:221,h:102}},
 office:{width:1672,height:940,doors:[{room:"passage",rect:{x:117,y:162,w:313,h:655},label:"Hall"}],officeScreen:{x:773,y:272,w:555,h:285}}
};
export type RoomTransition={from:HouseRoom;to:HouseRoom;step:"preparing"|"opening"|"walking";door?:Door};
const mobile=()=>typeof window!=="undefined"&&innerWidth<=760;
const box=(r:Rect):CSSProperties=>({left:r.x,top:r.y,width:r.w,height:r.h});
type Experience={company?:string;position?:string;startDate?:string;endDate?:string};
type StudyProps={data:PortfolioContent;profileState:HouseProfileState;entries:ArchiveEntry[];onProfile:(sheet:ProfileSheet,el:HTMLElement)=>void;onOpen:(entry:ArchiveEntry,el:HTMLButtonElement)=>void};
function StudyWall({data,profileState,entries,onProfile,onOpen,onResume}:{onResume:()=>void}&StudyProps){
 const experience=((data.about as typeof data.about&{experience?:Experience[]})?.experience||[])[0],edu=data.about?.education?.[0];
 const professional=entries.find(e=>e.key==="bebridg")||entries.find(e=>e.category==="work");
 const studio=entries.find(e=>e.title.toLowerCase().includes("anithix studio"))||entries.find(e=>e.category==="products");
 return <div className={styles.curatedWall} aria-label="Framed portfolio work and engineering records">
  {professional&&<button className={styles.curatedPrint+" "+styles.photoFrame} style={box({x:304,y:248,w:244,h:161})} aria-label={"Open "+professional.title+" case study"} onClick={e=>onOpen(professional,e.currentTarget)}>{professional.cover&&<img src={professional.cover} alt="" data-orbit-image decoding="async"/>}<span>{professional.title} / Selected work</span></button>}
  <button className={styles.curatedPrint+" "+styles.typePrint} style={box({x:672,y:193,w:135,h:292})} aria-label="Read professional experience in the portfolio notebook" onClick={onResume}><small>01 / PRACTICE</small><i className={styles.structuralMark}><b/><b/><b/></i><strong>Engineering<br/>practice.</strong><small>{profileState==="ready"?(experience?.position||"Software engineer"):"Professional experience"}</small>{profileState==="ready"&&experience?.company&&<small>{experience.company}</small>}<span>Read the notebook ↗</span></button>
  {studio&&<button className={styles.curatedPrint+" "+styles.photoFrame} style={box({x:907,y:232,w:174,h:136})} aria-label={"Open "+studio.title+" case study"} onClick={e=>onOpen(studio,e.currentTarget)}>{studio.cover&&<img src={studio.cover} alt="" data-orbit-image decoding="async"/>}<span>{studio.title} / Product work</span></button>}
  <button className={styles.curatedPrint+" "+styles.typePrint} style={box({x:1178,y:228,w:122,h:201})} aria-label={"Read education: "+(profileState==="ready"?edu?.degree||"Education":"Education")} onClick={()=>onResume()}><small>02 / ROOTS</small><i className={styles.mechanicalMark} aria-hidden="true"><b/><b/><b/></i><strong>Engineering<br/>roots.</strong><small>{profileState==="ready"&&edu?.degree&&/mechanical/i.test(edu.degree)?"B.Tech · Mechanical engineering":"Education record"}</small><span>Read record ↗</span></button>
 </div>
}
function RoomScreen({entries,rect,controlHost}:{entries:ArchiveEntry[];rect:Rect;controlHost:HTMLDivElement|null}){
 const sound=useHouseSound();
 const eligible=useMemo(()=>entries.filter(e=>Boolean(screeningSource(e))).sort((a,b)=>Number(Boolean(screeningSource(b)?.recorded))-Number(Boolean(screeningSource(a)?.recorded))),[entries]);
 const [key,setKey]=useState(""),[notice,setNotice]=useState(""),[remote,setRemote]=useState(false);
 const entry=eligible.find(e=>e.key===key)||eligible.find(e=>e.title.toLowerCase()==="anithix")||eligible[0];
 const empty=useMemo<ArchiveEntry>(()=>({key:"screen",title:"Screen",description:"",kind:"",category:"lab",status:"",accent:"#c7af85"}),[]);
 const clip=entry?screeningSource(entry):undefined;const preview=useEditorialPreview(entry||empty,Boolean(clip),clip?.source);
 const toggle=()=>{if(!entry)return;if(window.matchMedia("(prefers-reduced-motion: reduce)").matches){setNotice("Motion previews are disabled by your reduced-motion preference.");return}setNotice("");sound.effect("power");if(preview.active)preview.stop();else{setRemote(true);preview.start(true)}};
 return <>
  <button style={box(rect)} className={styles.roomScreen} data-house-room-tv data-playing={preview.playing} aria-pressed={preview.active} aria-label={preview.active?"Turn screening room TV off":"Turn screening room TV on"} disabled={!entry} onClick={toggle}>
   <span className={styles.screenStandby}><span aria-hidden="true">⏻</span><strong>{preview.active?"Preparing preview":"Project screening"}</strong><small>{entry?.title||"No preview available"}</small></span>
   <EditorialMotion preview={preview} className={styles.roomVideo}/><span className={styles.screenLed}/>
  </button>
  <button type="button" className={styles.furniture+" "+styles.remoteHotspot} data-room-remote aria-pressed={remote} aria-label={remote?"Put TV remote down":"Pick up TV remote"} style={box({x:780,y:770,w:120,h:67})} onClick={()=>{sound.effect("controller");setRemote(v=>!v)}}><span>{remote?"Put remote down":"Pick up remote"}</span></button>
  {remote&&controlHost&&createPortal(<div className={styles.screenControls+" "+styles.physicalRemote} data-camera-ui aria-label="Screening room controls"><div className={styles.remoteHeader}><small>SCREENING / REMOTE</small><button type="button" onClick={()=>{sound.effect("controller");setRemote(false)}} aria-label="Put remote back">×</button></div><label>Project screening<select value={entry?.key||""} onChange={e=>{sound.effect("controller");preview.stop();setNotice("");setKey(e.target.value)}} aria-label="Choose project motion preview">{eligible.length?eligible.map(e=><option key={e.key} value={e.key}>{e.title} ({screeningSource(e)?.recorded?"recorded":"artwork"})</option>):<option value="">No previews</option>}</select></label><button onClick={toggle} disabled={!entry}>{preview.active?"Turn off":"Play preview"}</button><small>{notice||("Muted · "+(clip?.label||"No recording available"))}</small></div>,controlHost)}
 </>;
}
function Wardrobe({rect,entries,onOpen,source,width,height,controlHost}:{rect:Rect;entries:ArchiveEntry[];onOpen:StudyProps["onOpen"];source:string;width:number;height:number;controlHost:HTMLDivElement|null}){
 const [open,setOpen]=useState(false);
 const sound=useHouseSound();
 const labs=entries.filter(e=>e.category==="lab");
 return <div className={styles.wardrobe} style={box(rect)} data-wardrobe-open={open} aria-label="Walnut wardrobe">
   <div className={styles.secretInterior} aria-hidden={!open}><span>THE HIDDEN LAB</span><p>Independent experiments</p><div>{labs.map(entry=><button key={entry.key} tabIndex={open?0:-1} aria-label={"Open "+entry.title+" case study"} onClick={e=>onOpen(entry,e.currentTarget)}>{entry.cover&&<img src={open?entry.cover:undefined} alt="" decoding="async" data-orbit-image/>}<strong>{entry.title}</strong><small>{entry.status}</small></button>)}</div><button className={styles.secretClose} tabIndex={open?0:-1} onClick={()=>{sound.effect("drawer");setOpen(false)}}>Close compartment</button></div>
   {(["left","right"] as const).map((side,i)=>{const leaf=i===0?370:359;const x=i===0?rect.x:rect.x+370;return <button key={side} className={styles.wardrobeLeaf} data-side={side} aria-expanded={open} aria-label={open?"Close hidden compartment":i===0?"Open wardrobe":"Open right wardrobe door"} tabIndex={open?-1:0} onClick={()=>{sound.effect("drawer");setOpen(v=>!v)}} style={{left:i===0?0:370,width:leaf,backgroundImage:`url("${source}")`,backgroundSize:`${width}px ${height}px`,backgroundPosition:`-${x}px -${rect.y}px`}}><span>{open?"":"Look inside"}</span></button>})}{open&&controlHost&&createPortal(<div className={styles.mobileSecret} data-camera-ui><span>THE HIDDEN LAB</span>{labs.map(entry=><button key={entry.key} onClick={e=>onOpen(entry,e.currentTarget)}>{entry.title} ↗</button>)}<button onClick={()=>{sound.effect("drawer");setOpen(false)}}>Close compartment</button></div>,controlHost)}
 </div>;
}
export function HouseRoomScene({room,transition,entries,data,profileState,onMove,onProfile,onOpen}:{room:InteriorRoom;transition:RoomTransition|null;onMove:(room:HouseRoom,door?:Door)=>void}&StudyProps){
 const sound=useHouseSound();
 const cfg=geometry[room],source=roomImage(room),host=useRef<HTMLDivElement|null>(null),[controlHost,setControlHost]=useState<HTMLDivElement|null>(null),[scale,setScale]=useState(1),[seated,setSeated]=useState(false),[lamp,setLamp]=useState(true),[ac,setAc]=useState(false),[resumeOpen,setResumeOpen]=useState(false),[pcFocused,setPcFocused]=useState(false),[interest,setInterest]=useState<Interest|null>(null);
 const setAcAudio=sound.ac;useEffect(()=>{setAcAudio(room==="hall"&&ac&&!transition);return()=>setAcAudio(false)},[room,ac,transition,setAcAudio]);
 const openResume=()=>{sound.effect("paper");setResumeOpen(true)};
 const active=transition?.from===room?transition:null;const registerHost=useCallback((el:HTMLDivElement|null)=>{host.current=el;setControlHost(el)},[]);
 const door=active?.door||cfg.doors.find(d=>d.room===active?.to);
 useEffect(()=>{if(active?.step==="preparing"){setSeated(false);setPcFocused(false)}},[active?.step]);
 useLayoutEffect(()=>{const el=host.current;if(!el)return;const measure=()=>setScale(mobile()?Math.min(el.clientWidth/cfg.width*1.20,el.clientHeight/cfg.height*.44):Math.max(el.clientWidth/cfg.width,el.clientHeight/cfg.height));measure();const ro=new ResizeObserver(measure);ro.observe(el);return()=>ro.disconnect()},[cfg.width,cfg.height]);
 const zoom=active?.step==="walking"?(door?Math.max(cfg.width/door.rect.w,cfg.height/door.rect.h)*1.12:1.65):1;
 const cx=door?door.rect.x+door.rect.w/2:cfg.width/2,cy=door?door.rect.y+door.rect.h/2:cfg.height/2;const turning=(room==="hall"&&active?.to==="passage")||(room==="passage"&&active?.to==="hall");const cameraTransform=active?.step==="walking"?(turning?`translate(${room==="hall"?-cfg.width*.18:cfg.width*.02}px,-40px) scale(1.13)`:`translate(${cfg.width/2-cx*zoom}px,${cfg.height/2-cy*zoom}px) scale(${zoom})`):pcFocused&&room==="office"?`translate(${cfg.width/2-1050.5*1.48}px,${cfg.height/2-414.5*1.48}px) scale(1.48)`:seated?`translate(-${cfg.width*.025}px,-${cfg.height*.055}px) scale(1.05)`:"none";
 return <div className={styles.roomScene} data-interior-room={room} data-seated={seated} data-lamp={lamp} data-turning={Boolean(turning&&active?.step==="walking")} ref={registerHost} style={{"--room-photo":`url("${source}")`} as CSSProperties}>
  <div className={styles.roomPlane} style={{width:cfg.width,height:cfg.height,transform:`translate(-50%,-50%) translate3d(var(--photo-look-x,0px),var(--photo-look-y,0px),0) scale(${scale}) scale(var(--photo-look-zoom,1))`}}>
   <div className={styles.roomWorld} style={{backgroundImage:`url("${source}")`,transform:cameraTransform,transformOrigin:"0 0"}}>
    {cfg.doors.map(d=><div key={d.room} className={styles.door} data-room-door={d.room} data-opening={active?.to===d.room&&active.step!=="preparing"} data-hinge={d.hinge||"left"} style={{...box(d.rect),clipPath:d.clip}}>
       {active?.to===d.room&&active.step!=="preparing"&&<div className={styles.doorPortal} style={{backgroundImage:`url("${roomImage(d.room)}")`}}>{d.room==="gallery"&&entries[0]?.cover&&<div className={styles.portalGallery}><img src={entries[0].cover} alt="" decoding="async"/></div>}</div>}
       <button className={styles.roomLeaf} type="button" aria-label={d.room==="hall"?"Open door to hall":"Open door to "+roomNames[d.room]} disabled={Boolean(transition)} onPointerEnter={e=>{if(e.pointerType==="mouse")void prefetchRoomImage(d.room)}} onFocus={()=>void prefetchRoomImage(d.room)} onClick={()=>onMove(d.room,d)} style={{backgroundImage:`url("${source}")`,backgroundSize:`${cfg.width}px ${cfg.height}px`,backgroundPosition:`-${d.rect.x}px -${d.rect.y}px`}}><span>{d.label||roomNames[d.room]} <i>↗</i></span></button>
    </div>)}
    {(room==="hall"||room==="passage"||room==="study"||room==="screening")&&<button type="button" className={styles.furniture} data-furniture-seat aria-pressed={seated} aria-label={seated?"Stand up":"Sit down"} onClick={()=>setSeated(v=>!v)} style={box(room==="hall"?{x:706,y:526,w:300,h:165}:room==="passage"?{x:1217,y:575,w:218,h:242}:room==="study"?{x:580,y:817,w:446,h:124}:{x:20,y:851,w:1630,h:90})}><span>{seated?"Stand up":"Sit down"}</span></button>}
    {room==="hall"&&ac&&<div className={styles.airflow} data-ac-airflow aria-hidden="true" style={box({x:768,y:305,w:155,h:126})}><i/><i/><i/><i/></div>}
    {room==="hall"&&<button type="button" className={styles.furniture+" "+styles.airConditioner} data-furniture-ac aria-pressed={ac} aria-label={ac?"Switch air conditioner off":"Switch air conditioner on"} style={box({x:758,y:259,w:174,h:55})} onClick={()=>{sound.effect("power");setAc(v=>!v)}}><i data-power={ac}/><span>AC · {ac?"On":"Off"}</span></button>}
    {(room==="bedroom"||room==="passage")&&<><div className={styles.lampShade} data-lit={lamp} style={box(room==="bedroom"?{x:365,y:375,w:318,h:336}:{x:851,y:402,w:200,h:211})}/><button type="button" className={styles.furniture} data-furniture-lamp aria-pressed={lamp} aria-label={lamp?"Switch lamp off":"Switch lamp on"} style={box(room==="bedroom"?{x:499,y:458,w:126,h:180}:{x:915,y:478,w:61,h:92})} onClick={()=>{sound.effect("power");setLamp(v=>!v)}}><span>Lamp · {lamp?"On":"Off"}</span></button></>}
    {room==="study"&&<button type="button" className={styles.furniture} aria-label="Open resume notebook" style={box({x:735,y:714,w:173,h:43})} onClick={openResume}><span>Résumé notebook</span></button>}
    {room==="bedroom"&&<><HiddenPhone data={data} profileState={profileState} onProfile={onProfile}/>{([{id:"travel",x:62,y:192,w:186,h:196},{id:"music",x:270,y:190,w:172,h:204},{id:"engineering",x:466,y:192,w:170,h:195}] as (Rect&{id:Interest})[]).map(f=><button key={f.id} type="button" className={styles.furniture+" "+styles.interestFrame} data-interest-frame={f.id} style={box(f)} aria-label={"Read personal notes about "+f.id} onClick={()=>{sound.effect("paper");setInterest(f.id)}}><span>{f.id.charAt(0).toUpperCase()+f.id.slice(1)} · View note</span></button>)}</>}
    {room==="office"&&<button type="button" className={styles.furniture} aria-label="Read portfolio resume notebook" style={box({x:1360,y:621,w:130,h:42})} onClick={openResume}><span>Résumé notebook</span></button>}
    {room==="office"&&cfg.officeScreen&&<OfficePC data={data} profileState={profileState} entries={entries} rect={cfg.officeScreen} onProfile={onProfile} onOpen={onOpen} onResume={openResume} onPower={setPcFocused}/>}
    {room==="study"&&<><StudyWall data={data} profileState={profileState} entries={entries} onProfile={onProfile} onOpen={onOpen} onResume={openResume}/><button type="button" className={styles.furniture} data-study-caliper aria-label="Read mechanical engineering education" style={box({x:598,y:718,w:112,h:63})} onClick={openResume}><span>Engineering roots</span></button><button type="button" className={styles.furniture} data-study-sketchbook aria-label="Read technical practice notebook" style={box({x:1036,y:733,w:220,h:59})} onClick={openResume}><span>Technical practice</span></button><div className={styles.studyClock} style={box({x:949,y:668,w:50,h:50})}><LocalClock/></div></>}
    {room==="screening"&&cfg.screen&&<><RoomScreen entries={entries} rect={cfg.screen} controlHost={controlHost}/>{entries.find(e=>e.key==="pulse")&&<button type="button" className={styles.furniture} data-screening-controller aria-label="Explore Pulse desktop game activity project" style={box({x:927,y:770,w:118,h:59})} onClick={e=>onOpen(entries.find(e=>e.key==="pulse")!,e.currentTarget)}><span>Pulse / Gaming</span></button>}</>}
    {["hall","screening","kitchen","office"].includes(room)&&<RoomRefreshments room={room} source={source} height={cfg.height}/>}
    {room==="office"&&<><div className={styles.officeLightShade} data-lit={lamp} aria-hidden="true"/><button className={styles.furniture} type="button" data-office-light aria-pressed={lamp} aria-label={lamp?"Turn office light off":"Turn office light on"} style={box({x:489,y:383,w:35,h:36})} onClick={()=>{void sound.effect("power");setLamp(v=>!v)}}><span>{lamp?"Switch light off":"Switch light on"}</span></button></>}
    {room==="hall"&&([{x:726,y:352,w:118,h:139},{x:859,y:352,w:111,h:139}]).map((rect,i)=><button key={i} className={styles.furniture} type="button" data-hall-picture aria-label="Read travel journal from coastal picture" style={box(rect)} onClick={()=>{void sound.effect("paper");setInterest("travel")}}><span>Read travel journal</span></button>)}
    {room==="kitchen"&&cfg.kitchenBoard&&<KitchenWorkbench entries={entries} rect={cfg.kitchenBoard} controlHost={controlHost} onOpen={onOpen}/>}
    {room==="bedroom"&&cfg.wardrobe&&<Wardrobe rect={cfg.wardrobe} entries={entries} onOpen={onOpen} source={source} width={cfg.width} height={cfg.height} controlHost={controlHost}/>}
   </div>
  </div>
  {interest&&<InterestJournal initial={interest} onClose={()=>setInterest(null)} onAbout={el=>onProfile("about",document.querySelector<HTMLElement>(`[data-interest-frame="${interest}"]`)||el)}/>}
  {resumeOpen&&<ResumeNotebook data={data} profileState={profileState} entries={entries} onClose={()=>setResumeOpen(false)}/>}
  <div className={styles.roomVignette}/>
  {(room==="hall"||room==="passage")&&<button type="button" className={styles.turnAround} data-camera-ui data-hall-turn aria-label={room==="hall"?"Turn around toward kitchen":"Turn around toward main hall"} disabled={Boolean(transition)} onClick={()=>onMove(room==="hall"?"passage":"hall")}>↻ <span>{room==="hall"?"Turn around · Kitchen":"Turn around · Main hall"}</span></button>}
  {seated&&<button type="button" className={styles.standControl} data-camera-ui onClick={()=>setSeated(false)}>Stand up ↑</button>}
  <div className={styles.mobileDoorList} data-camera-ui>{cfg.doors.map(d=><button key={d.room} disabled={Boolean(transition)} onClick={()=>onMove(d.room,d)}>{roomNames[d.room]} ↗</button>)}{room==="study"&&<button onClick={openResume}>Experience & skills ↗</button>}{room==="bedroom"&&<button onClick={()=>{sound.effect("paper");setInterest("travel")}}>Personal notes ↗</button>}</div>
 </div>;
}
export function HouseMap({room,disabled,onMove,onCenter,footer=false}:{room:HouseRoom;disabled:boolean;onMove:(room:HouseRoom)=>void;onCenter?:()=>void;footer?:boolean}){
 const [open,setOpen]=useState(false);
 useEffect(()=>setOpen(false),[room]);
 return <div className={styles.mapWrap+(footer?" "+styles.footerMap:"")} data-camera-ui onKeyDown={e=>{if(e.key==="Escape"){e.stopPropagation();setOpen(false);e.currentTarget.querySelector<HTMLButtonElement>(`button[aria-expanded]`)?.focus()}}}>
  {open&&<nav className={styles.floorPlan} aria-label="House floor plan"><span>THE HOUSE / FLOOR PLAN</span><div className={styles.mapRooms}>{(["gallery","study","hall","screening","bedroom","passage","kitchen","office","entrance"] as HouseRoom[]).map(r=><button key={r} data-map-room={r} aria-current={room===r?"location":undefined} disabled={disabled} onClick={()=>{setOpen(false);onMove(r)}}><small>{r===room?"YOU ARE HERE":"VISIT"}</small>{roomNames[r]}</button>)}</div>{onCenter&&<button className={styles.mapCenter} type="button" aria-label="Center camera view" onClick={()=>{setOpen(false);onCenter()}}>Center view</button>}</nav>}
  <button className={styles.mapToggle} aria-expanded={open} aria-label="House floor plan" onClick={()=>setOpen(v=>!v)}>{footer?"Rooms":<>⌘ <span>Rooms</span></>}</button>
 </div>;
}

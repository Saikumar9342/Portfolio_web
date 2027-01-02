"use client";
/* eslint-disable @next/next/no-img-element -- the served recipe uses the actual project artwork and shared-image case transition. */
import {useEffect,useMemo,useRef,useState,type CSSProperties,type PointerEvent} from "react";
import {createPortal} from "react-dom";
import type {ArchiveEntry} from "./spatial-archive-data";
import type {Rect} from "./house-rooms";
import styles from "./house-kitchen.module.css";
import {RecipeBook} from "./house-objects";
import {useHouseSound} from "./house-sound";

type Ingredient={key:string;label:string;count:number};
type Recipe={entry:ArchiveEntry;matched:string[]};
type Flying={label:string;x:number;y:number;toX?:number;toY?:number;flight?:boolean};
const skillKey=(s:string)=>s.trim().toLocaleLowerCase();
const ink=["#b48749","#b26846","#8e9456","#a8a184","#855e3e","#c69c5d","#71856e","#9b745e"];
const ingredientInk=(s:string)=>ink[Array.from(s).reduce((n,c)=>n+c.charCodeAt(0),0)%ink.length];
const reduced=()=>window.matchMedia("(prefers-reduced-motion: reduce)").matches;
function recipeMatches(entries:ArchiveEntry[],keys:Set<string>):Recipe[]{
 return entries.flatMap(entry=>{
  const matched=Array.from(new Set((entry.techStack||[]).filter(s=>typeof s==="string"&&keys.has(skillKey(s)))));
  return matched.length?[{entry,matched}]:[];
 }).sort((a,b)=>b.matched.length-a.matched.length||a.entry.title.localeCompare(b.entry.title));
}
function Jar({label}:{label:string}){return <span className={styles.jar} style={{"--jar-fill":ingredientInk(label)} as CSSProperties}><i className={styles.jarCap}/><i className={styles.jarGlass}/><strong>{label}</strong></span>}

export function KitchenWorkbench({entries,rect,controlHost,onOpen}:{entries:ArchiveEntry[];rect:Rect;controlHost:HTMLDivElement|null;onOpen:(entry:ArchiveEntry,el:HTMLButtonElement)=>void}){
 const sound=useHouseSound(),stopSound=sound.stop;
 const ingredients=useMemo(()=>{
  const map=new Map<string,Ingredient>();
  for(const entry of entries){const seen=new Set<string>();for(const label of entry.techStack||[]){if(typeof label!=="string")continue;const key=skillKey(label);if(!key||seen.has(key))continue;seen.add(key);const previous=map.get(key);map.set(key,{key,label:previous?.label||label.trim(),count:(previous?.count||0)+1})}}
  return Array.from(map.values()).sort((a,b)=>b.count-a.count||a.label.localeCompare(b.label));
 },[entries]);
 const [mobile,setMobile]=useState(false),[heat,setHeat]=useState(false),[boxOpen,setBoxOpen]=useState(false),[chosen,setChosen]=useState<string[]>([]),[page,setPage]=useState(0),[cooking,setCooking]=useState<"idle"|"stir"|"simmer"|"ready">("idle"),[cooked,setCooked]=useState<Recipe[]|null>(null),[dish,setDish]=useState(0),[flying,setFlying]=useState<Flying|null>(null),[status,setStatus]=useState("Turn the stove knob to begin."),[bookOpen,setBookOpen]=useState(false),[guide,setGuide]=useState<ArchiveEntry|null>(null);
 const pot=useRef<HTMLButtonElement|null>(null),timers=useRef<number[]>([]),flyingRef=useRef(false),drag=useRef<{id:number;key:string;label:string;x:number;y:number;moved:boolean}|null>(null),noClick=useRef(0);
 const busy=cooking==="stir"||cooking==="simmer";
 const clear=()=>{timers.current.forEach(window.clearTimeout);timers.current=[];flyingRef.current=false;drag.current=null};
 useEffect(()=>()=>{clear();stopSound("sizzle");stopSound("ignition")},[stopSound]);
 useEffect(()=>{const m=window.matchMedia("(max-width:760px)");const sync=()=>setMobile(m.matches);sync();m.addEventListener("change",sync);return()=>m.removeEventListener("change",sync)},[]);
 const pageSize=5,maxPage=Math.max(0,Math.ceil(ingredients.length/pageSize)-1),safePage=Math.min(page,maxPage),current=cooked?.[Math.min(dish,Math.max(0,cooked.length-1))];
 const reset=()=>{sound.stop("sizzle");sound.stop("ignition");sound.effect("controller");clear();setHeat(false);setBoxOpen(false);setChosen([]);setPage(0);setCooking("idle");setCooked(null);setDish(0);setFlying(null);setGuide(null);setStatus("Turn the stove knob to begin.")};
 const toggleHeat=()=>{if(heat){sound.stop("sizzle");sound.stop("ignition");sound.effect("power");clear();setFlying(null);setHeat(false);setCooking("idle");setCooked(null);setStatus("Stove off. Turn it on to continue.");return}sound.effect("ignition");setHeat(true);setStatus("Open the ingredient box on the island.")};
 const toggleBox=()=>{if(!heat){setStatus("First, turn the stove knob on.");return}if(busy)return;sound.effect("drawer");setBoxOpen(v=>!v);setStatus(boxOpen?"Ingredient box closed.":"Drag a jar into the pot, or tap it to add.")};
 const land=(key:string,label:string)=>{sound.effect("controller");setChosen(prev=>prev.includes(key)?prev:[...prev,key]);setCooked(null);setCooking("idle");setDish(0);setStatus(label+" added. Add more or tap the pot to cook.");setFlying(null);flyingRef.current=false};
 const fly=(key:string,label:string,x:number,y:number)=>{
  if(!heat||!boxOpen||busy||chosen.includes(key)||flyingRef.current)return;
  flyingRef.current=true;const r=pot.current?.getBoundingClientRect();
  if(reduced()||!r){land(key,label);return}
  setFlying({label,x,y,toX:r.left+r.width*.5,toY:r.top+r.height*.32,flight:true});
  timers.current.push(window.setTimeout(()=>land(key,label),480));
 };
 const jarDown=(e:PointerEvent<HTMLButtonElement>,v:Ingredient)=>{if(!heat||!boxOpen||busy||chosen.includes(v.key)||flyingRef.current||!e.isPrimary||(e.pointerType==="mouse"&&e.button!==0))return;drag.current={id:e.pointerId,key:v.key,label:v.label,x:e.clientX,y:e.clientY,moved:false}};
 const jarMove=(e:PointerEvent<HTMLButtonElement>)=>{const d=drag.current;if(!d||d.id!==e.pointerId)return;if(!d.moved&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<7)return;if(!d.moved){d.moved=true;try{e.currentTarget.setPointerCapture(e.pointerId)}catch{}setStatus("Drop the jar on the highlighted pot.");}setFlying({label:d.label,x:e.clientX,y:e.clientY})};
 const jarEnd=(e:PointerEvent<HTMLButtonElement>,cancel=false)=>{const d=drag.current;if(!d||d.id!==e.pointerId)return;drag.current=null;if(!d.moved)return;noClick.current=performance.now()+300;if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);const r=pot.current?.getBoundingClientRect(),pad=mobile?32:40;const hit=r&&e.clientX>=r.left-pad&&e.clientX<=r.right+pad&&e.clientY>=r.top-pad&&e.clientY<=r.bottom+pad;
  if(!cancel&&hit)fly(d.key,d.label,e.clientX,e.clientY);else{setFlying(null);setStatus("The jar is back in its box. Drop it on the pot, or tap it.")}};
 const cook=()=>{if(!heat){setStatus("First, turn on the stove.");return}if(!chosen.length){setStatus("Add at least one ingredient to the pot.");return}if(busy||flyingRef.current)return;sound.effect("sizzle");const results=recipeMatches(entries,new Set(chosen));if(guide)results.sort((a,b)=>b.matched.length-a.matched.length||Number(b.entry.key===guide.key)-Number(a.entry.key===guide.key)||a.entry.title.localeCompare(b.entry.title));setBoxOpen(false);setCooked(null);setDish(0);
  const done=()=>{setCooked(results);setCooking("ready");setHeat(false);setStatus(results.length?"Ready to serve. Open the project on the recipe card.":"No matching published project. Reset and try another mix.")};
  if(reduced()){done();return}setCooking("stir");setStatus("Stirring the ingredients…");timers.current.push(window.setTimeout(()=>{setCooking("simmer");setStatus("Simmering… matching the published project stacks.")},720));timers.current.push(window.setTimeout(done,1700));
 };
 const crate=<div className={styles.crate} data-camera-ui data-kitchen-crate data-open={boxOpen} data-mobile={mobile} style={mobile?undefined:({left:rect.x,top:rect.y,width:rect.w,height:rect.h} as CSSProperties)}>
  {boxOpen&&<div className={styles.crateInside}>
   <div className={styles.shelf}>{ingredients.slice(safePage*pageSize,(safePage+1)*pageSize).map(v=><button type="button" key={v.key} className={styles.jarButton} aria-label={"Add "+v.label+" ingredient"} aria-pressed={chosen.includes(v.key)} data-recipe-match={Boolean(guide?.techStack?.some(s=>skillKey(s)===v.key))} disabled={!boxOpen||!heat||busy||chosen.includes(v.key)} onPointerDown={e=>jarDown(e,v)} onPointerMove={jarMove} onPointerUp={e=>jarEnd(e)} onPointerCancel={e=>jarEnd(e,true)} onClick={e=>{if(performance.now()<noClick.current&&e.detail!==0)return;const r=e.currentTarget.getBoundingClientRect();fly(v.key,v.label,r.x+r.width/2,r.y+r.height/2)}}><Jar label={v.label}/>{chosen.includes(v.key)&&<i className={styles.used} aria-hidden="true">✓</i>}</button>)}</div>
   <div className={styles.crateTrim}><button type="button" aria-label="Previous ingredient shelf" disabled={safePage===0||!boxOpen||busy} onClick={()=>setPage(safePage-1)}>‹</button><span>SKILL INGREDIENTS · {safePage+1}/{maxPage+1}</span><button type="button" aria-label="Next ingredient shelf" disabled={safePage===maxPage||!boxOpen||busy} onClick={()=>setPage(safePage+1)}>›</button></div>
  </div>}
  {boxOpen&&!mobile&&<div className={styles.boxCavity}/>}<button className={styles.crateLid} type="button" data-kitchen-box aria-label={boxOpen?"Close ingredient box":"Open ingredient box"} aria-expanded={boxOpen} tabIndex={boxOpen?-1:0} onClick={toggleBox}><span>Ingredient box</span><small>Open</small><i/></button>
  {boxOpen&&<button className={styles.boxLatch} type="button" aria-label="Close ingredient box" onClick={toggleBox}>Close</button>}
 </div>;
 const recipe=current&&cooking==="ready"?<div className={styles.served} data-kitchen-result data-camera-ui data-mobile={mobile}><span>READY TO SERVE / {dish+1} OF {cooked?.length}</span><button type="button" aria-label={"Open "+current.entry.title+" case study"} onClick={e=>onOpen(current.entry,e.currentTarget)}>{current.entry.cover&&<img src={current.entry.cover} alt="" data-orbit-image decoding="async"/>}<span><strong>{current.entry.title}</strong><small>{current.matched.length}/{chosen.length} selected ingredients · {current.matched.join(", ")}</small><i>Open the real project ↗</i></span></button>{(cooked?.length||0)>1&&<div className={styles.pager}><button type="button" disabled={dish===0} onClick={()=>setDish(v=>v-1)}>← Previous</button><button type="button" disabled={dish===(cooked?.length||0)-1} onClick={()=>setDish(v=>v+1)}>Next →</button></div>}</div>:null;
 const guidance=<div className={styles.recipeNote} data-camera-ui data-mobile={mobile} aria-live="polite"><span>SKILLS KITCHEN</span><strong>{status}</strong>{guide&&<small className={styles.guideNote}>Recipe: {guide.title} · {guide.techStack?.join(", ")}</small>}{chosen.length>0&&<small>{chosen.length} in pot · {chosen.map(k=>ingredients.find(v=>v.key===k)?.label||k).join(", ")}</small>}{mobile&&cooking!=="ready"&&<div className={styles.mobileActions}><button type="button" onClick={()=>{sound.effect("paper");setBookOpen(true)}}>Recipe book</button><button type="button" onClick={toggleHeat}>{heat?"Turn stove off":"Turn stove on"}</button><button type="button" onClick={cook} disabled={!heat||!chosen.length||busy}>Stir & cook</button></div>}<button type="button" className={styles.reset} onClick={reset}>Reset recipe</button></div>;
 return <>
  <button type="button" className={styles.recipeCardBook} data-kitchen-recipe-book data-camera-ui aria-label="Open recipe book" onClick={()=>{sound.effect("paper");setBookOpen(true)}}><small>THE KITCHEN</small><strong>Project recipes.</strong><span>Pick a recipe ↗</span></button>
  {bookOpen&&<RecipeBook entries={entries} onClose={()=>setBookOpen(false)} onChoose={entry=>{setGuide(entry);setStatus(heat?"Choose the highlighted recipe ingredients.":"Turn on the stove, then follow your chosen recipe.");const first=ingredients.findIndex(v=>entry.techStack?.some(s=>skillKey(s)===v.key));if(first>=0)setPage(Math.floor(first/pageSize))}}/>}
  <div className={styles.stove} data-heat={heat} data-camera-ui><span className={styles.flameMask}/><button type="button" className={styles.knob} data-kitchen-stove aria-label={heat?"Turn stove off":"Turn stove on"} aria-pressed={heat} onClick={toggleHeat}><i/><span>{heat?"Stove on":"Turn on stove"}</span></button></div>
  <button type="button" ref={pot} className={styles.pot} data-kitchen-pot data-heat={heat} data-cooking={cooking} data-chosen={chosen.length} data-dragging={Boolean(flying&&!flying.flight)} data-camera-ui aria-label="Stir and cook selected ingredients" onClick={cook}>
   <span className={styles.potMouth}/><span className={styles.lid}/>
   {busy&&<><span className={styles.steam}/><span className={styles.steam}/><span className={styles.steam}/><i className={styles.spoon}/></>}
   <span className={styles.potHint}>{busy?cooking==="stir"?"Stirring…":"Simmering…":cooking==="ready"?"Ready to serve":chosen.length?chosen.length+" in pot · Cook":"Drop ingredients"}</span>
  </button>
  {mobile&&controlHost?createPortal(<>{recipe||crate}{guidance}</>,controlHost):<>{recipe||crate}{guidance}</>}
  {flying&&typeof document!=="undefined"&&createPortal(<div className={styles.flyingJar} style={{left:flying.x,top:flying.y,"--fly-x":((flying.toX||flying.x)-flying.x)+"px","--fly-y":((flying.toY||flying.y)-flying.y)+"px"} as CSSProperties} data-flight={flying.flight||false}><Jar label={flying.label}/></div>,document.body)}
 </>;
}

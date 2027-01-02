"use client";
/* eslint-disable @next/next/no-img-element -- all illustrations use existing portfolio artwork or crops of the original architectural concept. */
import {useEffect,useRef,useState,type CSSProperties,type ReactNode} from "react";
import type {ArchiveEntry} from "./spatial-archive-data";
import styles from "./house-objects.module.css";
import {useHouseSound} from "./house-sound";
export function HouseBook({title,eyebrow,subtitle,children,onClose}:{title:string;eyebrow:string;subtitle:string;children:ReactNode;onClose:()=>void}){
 const ref=useRef<HTMLDialogElement>(null),sound=useHouseSound();
 useEffect(()=>{const el=ref.current;el?.showModal();return()=>{if(el?.open)el.close()}},[]);
 return <dialog ref={ref} className={styles.bookDesk} aria-label={title} onCancel={e=>{e.preventDefault();sound.effect("paper");onClose()}} onClick={e=>{if(e.target===ref.current){sound.effect("paper");onClose()}}}>
  <div className={styles.bookWrap}><header><span>{eyebrow}</span><button type="button" onClick={()=>{sound.effect("paper");onClose()}}>Put book back ×</button></header><article className={styles.book}><div className={styles.bookFront}><i/><small>SAI KUMAR / HOUSE OF WORK</small><h2>{title}</h2><p>{subtitle}</p><span>PERSONAL PORTFOLIO · PUBLIC RECORDS</span></div><div className={styles.bookPage}>{children}</div></article></div>
 </dialog>
}
export function ProjectIndexBook({entries,onClose,onOpen}:{entries:ArchiveEntry[];onClose:()=>void;onOpen:(entry:ArchiveEntry,el:HTMLButtonElement)=>void}){
 const sound=useHouseSound(),[page,setPage]=useState(0),pages=Math.max(1,Math.ceil(entries.length/6));
 return <HouseBook title="The project index." eyebrow="GALLERY / CATALOGUE" subtitle={entries.length+" published projects, from professional work to independent experiments."} onClose={onClose}><p className={styles.pageKicker}>SELECTED WORK / {entries.length}</p><div className={styles.indexList}>{entries.slice(page*6,(page+1)*6).map((entry,i)=><button type="button" key={entry.key} onClick={e=>{onClose();onOpen(entry,e.currentTarget)}} aria-label={"Open "+entry.title+" case study"}><small>{String(page*6+i+1).padStart(2,"0")}</small>{entry.cover&&<img src={entry.cover} alt="" data-orbit-image loading="eager" decoding="async"/>}<span><strong>{entry.title}</strong><small>{entry.kind}</small></span><i>↗</i></button>)}</div><div className={styles.bookPager}><button type="button" disabled={page===0} onClick={()=>{sound.effect("paper");setPage(v=>v-1)}}>← Previous page</button><span>{page+1} / {pages}</span><button type="button" disabled={page>=pages-1} onClick={()=>{sound.effect("paper");setPage(v=>v+1)}}>Turn page →</button></div></HouseBook>
}
export type Interest="travel"|"music"|"engineering";
const INTERESTS:Record<Interest,{title:string;caption:string;crop:[number,number,number,number];body:string}>={
 travel:{title:"Travel.",caption:"Places and perspectives",crop:[84,215,142,150],body:"I enjoy travelling and discovering new places. This coastal scene represents that interest, rather than a photograph of a trip."},
 music:{title:"Music.",caption:"A little time away from the screen",crop:[290,212,130,160],body:"Music is one of my everyday interests. The record and headphones are an editorial illustration, not a personal collection."},
 engineering:{title:"Engineering.",caption:"Learning by making",crop:[489,216,125,150],body:"I enjoy exploring engineering and creating software products, from web and mobile interfaces to systems and experiments. The drawing is an illustrative study."}
};
export function InterestJournal({initial,onClose,onAbout}:{initial:Interest;onClose:()=>void;onAbout:(el:HTMLElement)=>void}){
 const sound=useHouseSound(),[selected,setSelected]=useState<Interest>(initial),item=INTERESTS[selected],r=item.crop;
 return <HouseBook title="A few things I enjoy." eyebrow="QUIET ROOM / PERSONAL NOTES" subtitle="A small collection beyond software and product work." onClose={onClose}><div className={styles.interestTabs} aria-label="Browse personal interests">{(Object.keys(INTERESTS) as Interest[]).map(k=><button key={k} type="button" aria-pressed={selected===k} onClick={()=>{if(k!==selected)sound.effect("paper");setSelected(k)}}>{INTERESTS[k].title}</button>)}</div><div className={styles.photoPrint}><div className={styles.photoCrop} style={{"--crop-w":r[2],"--crop-h":r[3],"--crop-x":r[0],"--crop-y":r[1],"--photo-scale":1.8} as CSSProperties}/><span>{item.caption} · Illustrative artwork</span></div><h3>{item.title}</h3><p>{item.body}</p><button type="button" className={styles.inkLink} onClick={e=>{onClose();onAbout(e.currentTarget)}}>More about me ↗</button></HouseBook>
}
export function RecipeBook({entries,onClose,onChoose}:{entries:ArchiveEntry[];onClose:()=>void;onChoose:(entry:ArchiveEntry)=>void}){
 const sound=useHouseSound(),recipes=entries.filter(e=>e.techStack?.length),[page,setPage]=useState(0),pages=Math.max(1,Math.ceil(recipes.length/5));
 return <HouseBook title="Recipes for projects." eyebrow="SKILLS KITCHEN / RECIPE BOOK" subtitle="The ingredients are the technologies used in the real published projects. Choose one to guide your own mix." onClose={onClose}><p className={styles.pageKicker}>RECIPE CARDS / {recipes.length}</p><div className={styles.recipeList}>{recipes.slice(page*5,(page+1)*5).map(entry=><button key={entry.key} type="button" onClick={()=>{sound.effect("paper");onChoose(entry);onClose()}}><strong>{entry.title}</strong><small>{entry.techStack?.join(" · ")}</small><i>Choose recipe ↗</i></button>)}</div><div className={styles.bookPager}><button type="button" disabled={page===0} onClick={()=>{sound.effect("paper");setPage(v=>v-1)}}>← Previous page</button><span>{page+1} / {pages}</span><button type="button" disabled={page>=pages-1} onClick={()=>{sound.effect("paper");setPage(v=>v+1)}}>Turn page →</button></div></HouseBook>
}
export function LocalClock({className}:{className?:string}){
 const [time,setTime]=useState<Date|null>(null);
 useEffect(()=>{const update=()=>setTime(new Date());update();const id=window.setInterval(update,30000);return()=>clearInterval(id)},[]);
 const parts=time?new Intl.DateTimeFormat("en-IN",{timeZone:"Asia/Kolkata",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(time):[];
 const hour=Number(parts.find(v=>v.type==="hour")?.value||0),minute=Number(parts.find(v=>v.type==="minute")?.value||0);
 return <span className={className||styles.clock} role="img" aria-label={time?new Intl.DateTimeFormat("en-IN",{timeZone:"Asia/Kolkata",hour:"numeric",minute:"2-digit",hour12:true}).format(time)+" India Standard Time":"India Standard Time clock"}><i style={{transform:`rotate(${(hour%12)*30+minute*.5}deg)`}}/><i style={{transform:`rotate(${minute*6}deg)`}}/><b/></span>
}

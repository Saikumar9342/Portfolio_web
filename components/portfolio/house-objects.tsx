"use client";
/* eslint-disable @next/next/no-img-element -- all illustrations use existing portfolio artwork or crops of the original architectural concept. */
import {useEffect,useRef,useState,type ReactNode} from "react";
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
const INTERESTS:Record<Interest,{title:string;caption:string;image:string;body:string}>={
 travel:{title:"A change of scenery.",caption:"Travel · coastal light",image:"/spatial-archive/house/journal-travel.webp",body:"I enjoy travelling and discovering new places. There is something refreshing about stepping away from a familiar routine and seeing things from another perspective."},
 music:{title:"A little time away.",caption:"Music · analogue listening",image:"/spatial-archive/house/journal-music.webp",body:"Music is one of my everyday interests. It gives me a moment away from the screen, whether I am taking a break or getting back into the rhythm of making something."},
 engineering:{title:"Learning by making.",caption:"Engineering · practical curiosity",image:"/spatial-archive/house/journal-engineering.webp",body:"I enjoy exploring engineering and creating software products. From mechanical ideas to web, mobile and systems, I like understanding how something works and turning ideas into things people can use."}
};
export function InterestJournal({initial,onClose,onAbout}:{initial:Interest;onClose:()=>void;onAbout:(el:HTMLElement)=>void}){
 const sound=useHouseSound(),ref=useRef<HTMLDialogElement>(null),keys=Object.keys(INTERESTS) as Interest[],[page,setPage]=useState(keys.indexOf(initial)),selected=keys[page],item=INTERESTS[selected];
 const close=()=>{sound.effect("paper");onClose()},turn=(next:number)=>{if(next<0||next>=keys.length)return;sound.effect("paper");setPage(next)};
 useEffect(()=>{const el=ref.current;el?.showModal();return()=>{if(el?.open)el.close()}},[]);
 return <dialog ref={ref} className={styles.bookDesk+" "+styles.scrapDesk} aria-label="Personal notes scrapbook" onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===ref.current)close()}}>
  <div className={styles.scrapWrap}><header><span>QUIET ROOM / PERSONAL NOTES</span><button type="button" onClick={close}>Put book back ×</button></header>
   <article key={selected} className={styles.scrapSpread}><section className={styles.scrapLeft}><span>FIELD NOTES / {String(page+1).padStart(2,"0")}</span><figure><img src={item.image} alt={item.caption+" — illustrative editorial artwork"} decoding="async" loading="eager"/><figcaption>{item.caption} <span>Illustrative artwork</span></figcaption></figure><p>Collected interests, not personal photographs.</p></section>
   <section className={styles.scrapRight}><span className={styles.scrapNumber}>{String(page+1).padStart(2,"0")} / PERSONAL NOTES</span><h2>{item.title}</h2><div className={styles.scrapRule}/><p>{item.body}</p><span className={styles.scrapCategory}>{selected}</span><button type="button" className={styles.inkLink} onClick={e=>{sound.effect("paper");onClose();onAbout(e.currentTarget)}}>More about me ↗</button><span className={styles.scrapSignature}>Sai Kumar</span></section></article>
   <nav className={styles.scrapPager} aria-label="Turn scrapbook pages"><button type="button" disabled={page===0} onClick={()=>turn(page-1)}>← Previous page</button><span>{page+1} / {keys.length}</span><button type="button" disabled={page===keys.length-1} onClick={()=>turn(page+1)}>Turn page →</button></nav>
  </div>
 </dialog>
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

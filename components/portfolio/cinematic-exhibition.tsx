"use client";
/* eslint-disable @next/next/no-img-element -- existing pre-optimized local campaign art or owner-supplied images. */
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import type { ArchiveEntry } from "./spatial-archive-data";
import styles from "./cinematic-exhibition.module.css";
import { EditorialMotion, useEditorialPreview } from "./editorial-motion";

const art="/spatial-archive/v18-art/engineer.webp";
const chapters=[
 {key:"orbis",number:"01",eyebrow:"Independent product / Creative systems",line:"Make room for ideas.",tone:"film"},
 {key:"studio",number:"02",eyebrow:"Independent product / Design systems",line:"Make complexity visible.",tone:"paper"},
 {key:"atom",number:"03",eyebrow:"Independent product / Mobile experience",line:"Own your story.",tone:"blue"},
 {key:"bebridg",number:"04",eyebrow:"Professional work / Procurement",line:"Make real work flow.",tone:"work"},
 {key:"graviton",number:"05",eyebrow:"Independent exploration / AI",line:"Explore new interfaces.",tone:"signal"},
 {key:"pulse",number:"06",eyebrow:"Independent exploration / Desktop",line:"Find focus in the noise.",tone:"pulse"},
] as const;
const reduce=()=>typeof window!=="undefined"&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
type Props={entries:ArchiveEntry[];projectsState:"loading"|"ready"|"unavailable";onBrowse:()=>void;onOpen:(entry:ArchiveEntry,button:HTMLButtonElement)=>void;onContact:(el:HTMLElement)=>void;dock:HTMLElement|null};

function SceneArtwork({entry,parallax,leave}:{entry:ArchiveEntry;parallax:(e:PointerEvent<HTMLElement>)=>void;leave:(e:PointerEvent<HTMLElement>)=>void}){
 const preview=useEditorialPreview(entry);
 return <figure className={styles.art} tabIndex={0} aria-label={"Motion preview of "+entry.title} onFocus={e=>{if(e.currentTarget.matches(":focus-visible"))preview.start()}} onBlur={preview.stop} data-motion-fallback={preview.active&&!preview.source?"true":undefined} onPointerEnter={e=>{if(e.pointerType==="mouse")preview.start()}} onPointerMove={parallax} onPointerLeave={e=>{preview.stop();leave(e)}}>{entry.cover?<img src={entry.cover} alt={entry.provenance?.startsWith("Project image")?entry.title+" supplied project image":entry.title+" original AI-generated editorial concept artwork"} decoding="async" loading="lazy"/>:<span className={styles.textArt}>{entry.title}</span>}<EditorialMotion preview={preview} className={styles.motionVideo}/><figcaption>{entry.provenance?.startsWith("Project image")?"Published project image":"Original editorial concept artwork"}</figcaption></figure>
}
export function CinematicExhibition({entries,projectsState,onBrowse,onOpen,onContact,dock}:Props){
 const ref=useRef<HTMLDivElement>(null);const [active,setActive]=useState(0);const [mounted,setMounted]=useState(false);
 useEffect(()=>setMounted(true),[]);
 const ordered=chapters.map(chapter=>({chapter,entry:entries.find(entry=>entry.key===chapter.key)})).filter((item):item is {chapter:typeof chapters[number];entry:ArchiveEntry}=>!!item.entry);
 const names=["Introduction",...ordered.map(({entry})=>entry.title),"Full archive"];
 const goto=(i:number)=>{const el=ref.current?.querySelector<HTMLElement>('[data-exhibit-index="'+i+'"]');el?.scrollIntoView({behavior:reduce()?"instant":"smooth",block:"start"});};
 useEffect(()=>{
   const nodes=Array.from(ref.current?.querySelectorAll<HTMLElement>("[data-exhibit-index]")||[]);
   if(!("IntersectionObserver" in window)){nodes.forEach(el=>el.dataset.revealed="true");return;}
   const observer=new IntersectionObserver(records=>{
     records.forEach(record=>{if(record.isIntersecting){const el=record.target as HTMLElement;el.dataset.revealed="true";if(record.intersectionRatio>=.45)setActive(Number(el.dataset.exhibitIndex));}});
   },{threshold:[.12,.45,.65],rootMargin:"-12% 0px -12% 0px"});
   nodes.forEach(el=>observer.observe(el));return()=>observer.disconnect();
 },[ordered.length]);
 const parallax=(e:PointerEvent<HTMLElement>)=>{if(e.pointerType!=="mouse"||reduce())return;const r=e.currentTarget.getBoundingClientRect();e.currentTarget.style.setProperty("--move-x",((e.clientX-r.left)/r.width-.5)*20+"px");e.currentTarget.style.setProperty("--move-y",((e.clientY-r.top)/r.height-.5)*13+"px");};
 const leave=(e:PointerEvent<HTMLElement>)=>{e.currentTarget.style.setProperty("--move-x","0px");e.currentTarget.style.setProperty("--move-y","0px");};
 return <div ref={ref} className={styles.exhibition} id="exhibition-main" data-cinematic-exhibition>
   {mounted&&dock&&createPortal(<nav className={styles.chapterNav+" "+styles.dockChapterNav} aria-label="Exhibition chapters"><span className={styles.chapterNumber}>{String(active+1).padStart(2,"0")} / {String(names.length).padStart(2,"0")}</span><div>{names.map((name,i)=><button key={name} aria-label={"Go to "+name} aria-current={active===i?"step":undefined} onClick={()=>goto(i)} type="button"><i aria-hidden="true"/><span>{name}</span></button>)}</div></nav>,dock)}
   <section className={styles.hero} data-exhibit-index="0" data-revealed="true" aria-labelledby="exhibit-hero-title">
     <figure className={styles.heroMedia} onPointerMove={parallax} onPointerLeave={leave}><img src={art} alt="Original AI-generated editorial artwork of a software engineering workspace; not a photograph of Sai" decoding="async" fetchPriority="high"/><figcaption>Original concept artwork / Engineering</figcaption></figure>
     <div className={styles.heroContent}><span className={styles.eyebrow}><i/> Independent &amp; professional work <span> / 2027</span></span><h1 id="exhibit-hero-title">Sai<br/>Kumar<span>.</span></h1><p className={styles.heroRole}>Software &amp;<br/>product engineer.</p><p className={styles.heroText}>Web. Mobile. Systems. AI. An exploration through things I build.</p><div className={styles.actions}><button className={styles.primary} onClick={()=>goto(1)} type="button">Enter the exhibition <span aria-hidden>↓</span></button><button className={styles.secondary} onClick={onBrowse} type="button">Browse all work <span aria-hidden>↗</span></button></div></div>
     <div className={styles.heroBottom}><span>01 — Opening frame</span><span>Scroll to explore <b>↓</b></span></div>
   </section>
   {ordered.map(({chapter,entry},i)=><section key={entry.key} className={styles.scene+" "+styles[chapter.tone]} data-exhibit-index={i+1} data-scene={entry.key} aria-labelledby={"exhibit-title-"+entry.key} style={{"--scene-accent":entry.accent} as CSSProperties}>
     <SceneArtwork entry={entry} parallax={parallax} leave={leave}/>
     <div className={styles.sceneCopy}><div className={styles.sceneTop}><span>{chapter.eyebrow}</span><span>{chapter.number} / 06</span></div><div className={styles.sceneIdentity}>{entry.mark&&<img src={entry.mark} alt="" decoding="async" loading="lazy"/>}<span>{entry.status}</span></div><h2 id={"exhibit-title-"+entry.key}>{entry.title}<span>.</span></h2><p className={styles.sceneLine}>{chapter.line}</p><p className={styles.sceneDescription}>{entry.description}</p><button className={styles.caseAction} type="button" onClick={(e:MouseEvent<HTMLButtonElement>)=>onOpen(entry,e.currentTarget)}>Explore project <span aria-hidden>↗</span></button></div><span className={styles.sceneIndex} aria-hidden="true">{chapter.number}</span>
   </section>)}
   <section className={styles.ending} data-exhibit-index={ordered.length+1} aria-labelledby="exhibit-end-title"><span className={styles.eyebrow}><i/> The work continues.</span><h2 id="exhibit-end-title">More than<br/>a showcase<span>.</span></h2><p>{projectsState==="ready"?entries.length+" projects, including independent products and professional engineering work.":projectsState==="loading"?"The editorial exhibition is ready. Connecting published portfolio records.":"Published portfolio records are unavailable; editorial work remains accessible."}</p><div className={styles.actions}><button type="button" className={styles.primary} onClick={onBrowse}>Open the work archive <span aria-hidden>↗</span></button><button type="button" className={styles.secondary} onClick={e=>onContact(e.currentTarget)}>Get in touch <span aria-hidden>↗</span></button></div><span className={styles.endMark} aria-hidden="true">SK.</span></section>
 </div>;
}

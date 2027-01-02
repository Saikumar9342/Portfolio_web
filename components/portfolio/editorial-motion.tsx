"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ArchiveEntry } from "./spatial-archive-data";

const clips=new Set(["anithix","atom","banking","bebridg","cards","graviton","orbis","pulse","studio","sugarerp","webview","wfm"]);
let releaseActive:(()=>void)|null=null;
export function stopEditorialPreview(){releaseActive?.()}
export function screeningSource(entry:ArchiveEntry):{source:string;label:string;recorded:boolean}|undefined{
 const title=entry.title.trim().toLowerCase(),dir="/spatial-archive/screenings/";
 if(title==="anithix")return {source:dir+"anithix-real.mp4",label:"Actual public site walkthrough",recorded:true};
 if(entry.key==="atom")return {source:dir+"atom-real.mp4",label:"Actual public marketing page walkthrough",recorded:true};
 if(entry.key==="studio")return {source:dir+"studio-real-public.mp4",label:"Actual public sign-in screen",recorded:true};
 if(entry.key==="orbis")return {source:dir+"orbis-real-public.mp4",label:"Actual public sign-in screen",recorded:true};
 const source=motionSource(entry);return source?{source,label:"Editorial motion artwork, not a product demo",recorded:false}:undefined;
}
export function motionSource(entry:ArchiveEntry):string|undefined{
  // A published owner image must never be substituted with our editorial loop.
  if(!entry.cover||entry.provenance?.startsWith("Project image")) return;
  const match=/^\/spatial-archive\/v18-art\/([a-z]+)\.webp$/.exec(entry.cover);
  if(match&&clips.has(match[1]))return "/spatial-archive/motion/"+match[1]+".webm";
}
function motionAllowed(){return typeof window!=="undefined"&&!window.matchMedia("(prefers-reduced-motion: reduce)").matches&&!document.hidden}
export function useEditorialPreview(entry:ArchiveEntry,enabled=true,sourceOverride?:string){
  const [active,setActive]=useState(false),[playing,setPlaying]=useState(false);
  const timer=useRef<number|null>(null),video=useRef<HTMLVideoElement>(null);
  const source=sourceOverride||motionSource(entry);
  const stop=useCallback(()=>{
    if(timer.current!==null){window.clearTimeout(timer.current);timer.current=null}
    if(video.current){video.current.pause();video.current.removeAttribute("src");video.current.load()}
    setPlaying(false);setActive(false);
    if(releaseActive===stop)releaseActive=null;
  },[]);
  const start=useCallback((immediate=false)=>{
    if(!enabled||!entry.cover||!motionAllowed()||timer.current!==null||releaseActive===stop)return;
    // Touch-only devices use the explicit case Play control; ignore incidental compatibility focus/hover.
    if(!immediate&&!window.matchMedia("(any-hover: hover)").matches)return;
    const activate=()=>{timer.current=null;if(!motionAllowed())return;releaseActive?.();releaseActive=stop;setActive(true)};
    if(immediate)activate();else timer.current=window.setTimeout(activate,140);
  },[enabled,entry.cover,stop]);
  useEffect(()=>{if(!enabled)stop();return stop},[enabled,entry.cover,stop]);
  useEffect(()=>{if(!active)return;const query=window.matchMedia("(prefers-reduced-motion: reduce)");const visibility=()=>{if(!motionAllowed())stop()};document.addEventListener("visibilitychange",visibility);query.addEventListener("change",visibility);return()=>{document.removeEventListener("visibilitychange",visibility);query.removeEventListener("change",visibility)}},[active,stop]);
  return {active,playing,source,video,start,stop,setPlaying};
}
type Preview=ReturnType<typeof useEditorialPreview>;
export function EditorialMotion({preview,className}:{preview:Preview;className:string}){
  if(!preview.active||!preview.source)return null;
  return <video className={className} ref={preview.video} src={preview.source} poster={undefined} muted loop playsInline autoPlay preload="none" aria-hidden="true" tabIndex={-1} data-preview-video data-playing={preview.playing?"true":"false"} onPlaying={()=>preview.setPlaying(true)} onError={()=>preview.setPlaying(false)} />;
}

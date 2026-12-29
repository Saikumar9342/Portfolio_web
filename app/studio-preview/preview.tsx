'use client';
import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {MotionConfig} from 'framer-motion';
import {usePortfolio} from '@/hooks/usePortfolio';
import {PortfolioContent} from '@/components/portfolio/portfolio-content';
import {STUDIO_ORIGIN,ready,applied,disconnected,parseConfig,type Config} from '@/lib/studio-preview/bridge.mjs';
import './preview.css';
export function Preview({nonce,profile}:{nonce:string;profile:string}){
 const [embedded,setEmbedded]=useState(false);
 useEffect(()=>{setEmbedded(window.parent!==window)},[]);
 return embedded?<Connected nonce={nonce} profile={profile}/>:<section className="studio-preview-notice" role="status">Open this read-only preview from Anithix Studio.</section>;
}
function Connected({nonce,profile}:{nonce:string;profile:string}){
 const [request,setRequest]=useState<{requestId:number;mode:'draft'|'published';config:Config}|null>(null),sequence=useRef(0),lastAck=useRef(0);
 const {data,loading,notFound,resolvedUid}=usePortfolio(profile,true);
 useEffect(()=>{
  function onMessage(e:MessageEvent){const next=parseConfig(e,window.parent,nonce,sequence.current);if(next){sequence.current=next.requestId;setRequest(next)}}
  window.addEventListener('message',onMessage);window.parent.postMessage(ready(nonce),STUDIO_ORIGIN);
  return()=>window.removeEventListener('message',onMessage);
 },[nonce]);
 useLayoutEffect(()=>{
  if(request&&!loading&&!notFound&&resolvedUid&&request.requestId===sequence.current&&lastAck.current!==request.requestId){
   lastAck.current=request.requestId;window.parent.postMessage(applied(nonce,request.requestId),STUDIO_ORIGIN);
  }
 },[request,loading,notFound,resolvedUid,nonce]);
 useEffect(()=>{if(notFound)window.parent.postMessage(disconnected(nonce),STUDIO_ORIGIN)},[notFound,nonce]);
 if(notFound)return <section className="studio-preview-notice" role="status">Published portfolio unavailable. No preview is connected.</section>;
 if(loading||!resolvedUid)return <section className="studio-preview-notice" role="status">Loading the verified public portfolio…</section>;
 const config=request?.config||{};
 return <MotionConfig reducedMotion={config.motion==='reduced'?'always':'user'}>
  <div className="studio-real-portfolio" data-preview-mode={request?.mode||'published'} data-density={config.density} data-radius={config.radius} data-motion={config.motion}>
   <div className="studio-preview-label" role="status">Published portfolio · Read-only {request?.mode==='draft'?'draft visuals':'native view'}</div>
   <PortfolioContent data={data} userId={resolvedUid} previewReadOnly/>
  </div>
 </MotionConfig>;
}

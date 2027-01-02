"use client";
/* eslint-disable @next/next/no-img-element -- small, local transparent photo props, decoded on interaction. */
import {useEffect,useRef,useState,type CSSProperties} from "react";
import {createPortal} from "react-dom";
import {useHouseSound} from "./house-sound";
import styles from "./house-refreshments.module.css";
type Kind="coffee"|"cookie";
type Lift={kind:Kind;id:string;x:number;y:number;scale:number};
const ROOT="/spatial-archive/house/";
const art=(kind:Kind)=>ROOT+(kind==="coffee"?"mug-lift.webp":"cookie-lift.webp");
const reduced=()=>window.matchMedia("(prefers-reduced-motion: reduce)").matches;
export function useRefreshments(){
 const sound=useHouseSound(),stopSound=sound.stop,[lift,setLift]=useState<Lift|null>(null),[bites,setBites]=useState(0),[reaction,setReaction]=useState(false),busy=useRef(false),count=useRef(0),token=useRef(0),timers=useRef<number[]>([]);
 const later=(fn:()=>void,ms:number)=>timers.current.push(window.setTimeout(fn,ms));
 useEffect(()=>()=>{token.current++;for(const id of timers.current)clearTimeout(id);for(const fx of ["sip","mug-setdown","crunch","burp"] as const)stopSound(fx)},[stopSound]);
 const start=async(kind:Kind,id:string,source:HTMLElement)=>{
  if(busy.current||kind==="cookie"&&count.current>=4)return;
  busy.current=true;sound.prepare(kind==="coffee"?["sip","mug-setdown"]:["crunch","burp"]);const turn=++token.current,rect=source.getBoundingClientRect();
  const current=()=>turn===token.current;
  const pic=new Image();pic.src=art(kind);
  try{await Promise.race([pic.decode(),new Promise<void>((_,reject)=>later(()=>reject(Error("prop unavailable")),3200))])}catch{if(current())busy.current=false;return}
  if(!current())return;
  const width=Math.min(kind==="coffee"?268:190,window.innerWidth*.46),x=rect.x+rect.width/2-window.innerWidth*.5,y=rect.y+rect.height/2-window.innerHeight*.70;
  setLift({kind,id,x,y,scale:Math.max(.12,Math.min(.8,rect.width/width))});
  const quick=reduced();
  if(kind==="coffee"){
   later(()=>{if(current())void sound.effect("sip",true)},quick?60:480);
   later(()=>{if(current())void sound.effect("mug-setdown",true)},quick?900:1750);
   later(()=>{if(current()){setLift(null);busy.current=false}},quick?1050:1900);
  }else{
   later(()=>{if(current()){count.current++;setBites(count.current);void sound.effect("crunch",true)}},quick?70:520);
   later(()=>{if(current()){setLift(null);if(count.current===4){void sound.effect("burp",true);setReaction(true);later(()=>{if(current()){setReaction(false);busy.current=false}},1250)}else busy.current=false}},quick?1050:1450);
  }
 };
 const layer=typeof document!=="undefined"&&(lift||reaction)?createPortal(<div className={styles.overlay} aria-live="polite">
  {lift&&<div data-refreshment-lift={lift.kind} className={styles.lift} style={{"--lift-x":lift.x+"px","--lift-y":lift.y+"px","--lift-scale":lift.scale} as CSSProperties}><img src={art(lift.kind)} alt={lift.kind==="coffee"?"Coffee lifted for a sip":"Cookie lifted for a bite"}/></div>}
  {reaction&&<span role="status" className={styles.reaction}>*tiny burp* &nbsp; Excuse me.</span>}
 </div>,document.body):null;
 return {start,lift,bites,reaction,layer};
}
type Prop={id:string;x:number;y:number;w:number;h:number;patchX?:number;patchY?:number;leftHandle?:boolean};
const MUGS:Record<string,Prop>={hall:{id:"hall-coffee",x:643,y:563,w:30,h:25,patchX:674,patchY:563,leftHandle:true},screening:{id:"screening-coffee",x:638,y:753,w:74,h:61,patchX:712,patchY:753,leftHandle:true},kitchen:{id:"kitchen-coffee",x:1256,y:621,w:73,h:50,patchX:1183,patchY:621,leftHandle:true},office:{id:"office-coffee",x:746,y:574,w:60,h:55,patchX:811,patchY:574,leftHandle:false}};
const xy=(r:Prop):CSSProperties=>({left:r.x,top:r.y,width:r.w,height:r.h});
export function RoomRefreshments({room,source,height=941}:{room:string;source:string;height?:number}){
 const refresh=useRefreshments(),mug=MUGS[room];
 if(!mug&&room!=="screening")return null;
 return <>
  {mug&&<div className={styles.prop} style={xy(mug)}>
   {refresh.lift?.id===mug.id&&<span className={styles.mugPatch} data-left-handle={mug.leftHandle} style={{backgroundImage:`url("${source}")`,backgroundSize:`1672px ${height}px`,backgroundPosition:`-${mug.patchX}px -${mug.patchY}px`}}/>}
   <button data-coffee-prop={mug.id} aria-label="Pick up coffee and take a sip" type="button" disabled={!!refresh.lift} onClick={e=>void refresh.start("coffee",mug.id,e.currentTarget)}><span>Take a sip</span></button>
  </div>}
  {room==="screening"&&<div className={styles.snackProp} style={{left:1066,top:779,width:84,height:45}} data-snack-remaining={Math.max(0,4-refresh.bites)}>
   {refresh.bites>0&&<div className={styles.cookiePlate} aria-hidden="true">{Array.from({length:4-refresh.bites},(_,i)=><img key={i} src={art("cookie")} style={{left:11+i*14,top:i%2===0?6:14,transform:`rotate(${i*21-14}deg)`}} alt=""/>)}</div>}
   <button data-cookie-prop aria-label={refresh.bites>=4?"The cookie plate is empty":"Take a cookie from the snack plate"} disabled={!!refresh.lift||refresh.bites>=4} type="button" onClick={e=>void refresh.start("cookie","screening-cookies",e.currentTarget)}><span>{refresh.bites>=4?"All gone":"Take a cookie"}</span></button>
  </div>}
  {refresh.layer}
 </>;
}

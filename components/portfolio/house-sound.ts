"use client";
import {createContext,useCallback,useContext,useEffect,useRef,useState} from "react";
export type HouseEffect="footsteps"|"door"|"doorbell"|"drawer"|"paper"|"ignition"|"sizzle"|"controller"|"power"|"sip"|"mug-setdown"|"crunch"|"burp";
type SoundName=HouseEffect|"music"|"garden"|"room";
type Atmosphere="garden"|"room";
type Loop={source:AudioBufferSourceNode;gain:GainNode;name:SoundName};
const BASE="/spatial-archive/house/audio";
const KEY="house-of-work-sound-muted-v1";
const MUSIC_GAIN=.21,AMBIENCE_GAIN={garden:.24,room:.13},MASTER=.68;
const EFFECT_GAIN:Record<HouseEffect,number>={footsteps:.29,door:.34,doorbell:.29,drawer:.31,paper:.24,ignition:.28,sizzle:.22,controller:.22,power:.23,sip:.28,"mug-setdown":.22,crunch:.27,burp:.20};
function fade(gain:AudioParam,value:number,ctx:AudioContext,seconds=.28){const now=ctx.currentTime;gain.cancelScheduledValues(now);gain.setValueAtTime(gain.value,now);gain.linearRampToValueAtTime(value,now+seconds)}
class HouseAudio{
 private ctx:AudioContext|null=null;private master:GainNode|null=null;private music:Loop|null=null;private atmosphere:Loop|null=null;private pendingMusic=false;private pendingAtmosphere=0;private desired:Atmosphere="garden";private cache=new Map<SoundName,Promise<AudioBuffer|null>>();private abort=new AbortController();private last=new Map<HouseEffect,number>();private effectTokens=new Map<HouseEffect,number>();private effects=new Map<AudioBufferSourceNode,{name:HouseEffect;gain:GainNode}>();private walkToken=0;private suspendTimer:number|null=null;private extension:"ogg"|"mp3"="ogg";private disposed=false;private acOn=false;private fan:{source:AudioBufferSourceNode;gain:GainNode;filter:BiquadFilterNode}|null=null;
 muted=false;visible=true;unlocked=false;
 get destroyed(){return this.disposed}
 private get enabled(){return this.unlocked&&!this.muted&&this.visible&&!this.disposed}
 private init(){
  if(this.ctx)return true;
  const Ctor=window.AudioContext||(window as typeof window&{webkitAudioContext?:typeof AudioContext}).webkitAudioContext;
  if(!Ctor)return false;
  try{this.ctx=new Ctor({latencyHint:"playback"});this.master=this.ctx.createGain();this.master.gain.value=0;this.master.connect(this.ctx.destination);const probe=document.createElement("audio");this.extension=probe.canPlayType("audio/mpeg")?"mp3":"ogg";return true}catch{return false}
 }
 private load(name:SoundName):Promise<AudioBuffer|null>{
  const existing=this.cache.get(name);if(existing)return existing;
  const ctx=this.ctx;if(!ctx)return Promise.resolve(null);
  const get=async(ext:"ogg"|"mp3")=>{const response=await fetch(BASE+"/"+name+"."+ext,{signal:this.abort.signal,cache:"force-cache"});if(!response.ok)throw Error("Sound unavailable");const bytes=await response.arrayBuffer();return ctx.decodeAudioData(bytes)};
  const pending=get(this.extension).catch(async()=>{if(this.disposed||this.abort.signal.aborted)return null;try{return await get(this.extension==="ogg"?"mp3":"ogg")}catch{return null}});
  this.cache.set(name,pending);return pending
 }
 private makeLoop(name:SoundName,buffer:AudioBuffer,target:number):Loop|null{
  const ctx=this.ctx,master=this.master;if(!ctx||!master||!this.enabled)return null;
  try{const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=buffer;source.loop=true;source.loopEnd=Math.min(buffer.duration,name==="music"?40:name==="garden"?14:10);gain.gain.value=0;source.connect(gain);gain.connect(master);source.start();fade(gain.gain,target,ctx,.85);return{source,gain,name}}catch{return null}
 }
 private stopLoop(loop:Loop,seconds=.65){const ctx=this.ctx;if(!ctx)return;try{fade(loop.gain.gain,0,ctx,seconds);loop.source.onended=()=>{loop.source.disconnect();loop.gain.disconnect()};loop.source.stop(ctx.currentTime+seconds+.02)}catch{try{loop.source.disconnect();loop.gain.disconnect()}catch{}}}
 private ensureMusic(){
  if(!this.enabled||this.music||this.pendingMusic)return;this.pendingMusic=true;
  void this.load("music").then(buffer=>{this.pendingMusic=false;if(buffer&&!this.music&&this.enabled)this.music=this.makeLoop("music",buffer,MUSIC_GAIN)})
 }
 private ensureAtmosphere(){
  if(!this.enabled||this.atmosphere?.name===this.desired)return;
  const name=this.desired,token=++this.pendingAtmosphere;
  void this.load(name).then(buffer=>{if(this.disposed||!this.enabled||token!==this.pendingAtmosphere||name!==this.desired||!buffer)return;const next=this.makeLoop(name,buffer,AMBIENCE_GAIN[name]);if(!next)return;const previous=this.atmosphere;this.atmosphere=next;if(previous)this.stopLoop(previous,.8)})
 }
 private updateFan(){
  const ctx=this.ctx,master=this.master;
  if(!this.acOn||!this.enabled||!ctx||!master){if(this.fan){const f=this.fan;this.fan=null;try{f.source.onended=()=>{f.source.disconnect();f.filter.disconnect();f.gain.disconnect()};fade(f.gain.gain,0,ctx!,.16);f.source.stop(ctx!.currentTime+.18)}catch{}}return}
  if(this.fan)return;
  try{const samples=Math.round(ctx.sampleRate*2),buffer=ctx.createBuffer(1,samples,ctx.sampleRate),track=buffer.getChannelData(0);let seed=17,low=0;for(let i=0;i<samples;i++){seed=(1664525*seed+1013904223)>>>0;const noise=seed/2147483648-1;low=.94*low+.06*noise;const edge=Math.min(1,i/240,(samples-1-i)/240);track[i]=low*edge}
   const source=ctx.createBufferSource(),gain=ctx.createGain(),filter=ctx.createBiquadFilter();source.buffer=buffer;source.loop=true;filter.type="lowpass";filter.frequency.value=380;gain.gain.value=0;source.connect(filter);filter.connect(gain);gain.connect(master);source.start();fade(gain.gain,.11,ctx,.5);this.fan={source,gain,filter}
  }catch{}
 }
 setAc(on:boolean){this.acOn=on;this.updateFan()}
 prepare(names:HouseEffect[]){if(this.enabled&&this.ctx)for(const name of names)void this.load(name)}
 private clearSuspend(){if(this.suspendTimer!==null){window.clearTimeout(this.suspendTimer);this.suspendTimer=null}}
 async gesture(){
  if(this.muted||this.disposed||!this.visible||!this.init())return false;
  this.unlocked=true;this.clearSuspend();
  const ctx=this.ctx!;try{if(ctx.state!=="running")await ctx.resume();if(!this.enabled||ctx.state!=="running")return false;fade(this.master!.gain,MASTER,ctx,.25);this.ensureMusic();this.ensureAtmosphere();this.updateFan();return true}catch{return false}
 }
 private pause(){
  this.clearSuspend();this.cancelSteps();this.updateFan();
  this.effects.forEach((_,effect)=>{try{effect.stop()}catch{}})
  const ctx=this.ctx;if(!ctx||!this.master)return;
  fade(this.master.gain,0,ctx,.12);this.suspendTimer=window.setTimeout(()=>{this.suspendTimer=null;if(!this.enabled&&ctx.state==="running")void ctx.suspend().catch(()=>{})},150)
 }
 setMuted(value:boolean){this.muted=value;if(value)this.pause()}
 setVisible(value:boolean){this.visible=value;if(!value)this.pause();else if(this.unlocked&&!this.muted)void this.gesture()}
 setAtmosphere(value:Atmosphere){if(this.desired===value)return;this.desired=value;this.pendingAtmosphere++;this.ensureAtmosphere()}
 async play(name:HouseEffect,muffled=false,indoor=false,awaited=false):Promise<boolean>{
  if(!this.enabled||!this.ctx||!this.master)return false;
  if(name!=="footsteps"&&Array.from(this.effects.values()).some(e=>e.name===name))return false;const now=performance.now(),prior=this.last.get(name)??-Infinity,walkToken=this.walkToken,effectToken=this.effectTokens.get(name)||0;if(now-prior<160)return false;this.last.set(name,now);
  return this.load(name).then(buffer=>{
   const ctx=this.ctx,master=this.master;
   if(!buffer||!ctx||!master||!this.enabled||performance.now()-now>(awaited?4200:1400)||this.effects.size>=5||(name==="footsteps"&&walkToken!==this.walkToken)||effectToken!==(this.effectTokens.get(name)||0))return false;
   try{const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=buffer;gain.gain.value=EFFECT_GAIN[name]*(muffled?.58:indoor?.82:1);const filter=muffled||indoor?ctx.createBiquadFilter():null;if(filter){filter.type="lowpass";filter.frequency.value=muffled?850:2400;source.connect(filter);filter.connect(gain)}else source.connect(gain);gain.connect(master);this.effects.set(source,{name,gain});source.onended=()=>{this.effects.delete(source);source.disconnect();filter?.disconnect();gain.disconnect()};source.start();
    if(this.music){const g=this.music.gain.gain,t=ctx.currentTime;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(MUSIC_GAIN*.52,t+.08);g.linearRampToValueAtTime(MUSIC_GAIN,t+Math.min(buffer.duration+.3,1.8))}
   return true}catch{return false}
  })
 }
 stop(name:HouseEffect){this.effectTokens.set(name,(this.effectTokens.get(name)||0)+1);const ctx=this.ctx;if(!ctx)return;this.effects.forEach((data,node)=>{if(data.name===name)try{fade(data.gain.gain,0,ctx,.12);node.stop(ctx.currentTime+.14)}catch{}})}
 cancelSteps(){this.walkToken++;const ctx=this.ctx;if(!ctx)return;this.effects.forEach((data,node)=>{if(data.name==="footsteps")try{fade(data.gain.gain,0,ctx,.12);node.stop(ctx.currentTime+.14)}catch{}})}
 walk(muffled=false,indoor=false,awaited=false){this.cancelSteps();if(!this.enabled)return Promise.resolve(false);return this.play("footsteps",muffled,indoor,awaited);/* The supplied clip contains a short walking cadence, so never layer repeated loops. */ }
 dispose(){if(this.disposed)return;this.disposed=true;this.updateFan();this.abort.abort();this.cancelSteps();this.clearSuspend();this.effects.forEach((_,e)=>{try{e.stop()}catch{}});this.effects.clear();for(const loop of [this.music,this.atmosphere])if(loop){try{loop.source.stop()}catch{}}this.music=null;this.atmosphere=null;const ctx=this.ctx;this.ctx=null;this.master=null;if(ctx)void ctx.close().catch(()=>{});this.cache.clear()}
}
type HouseSoundActions={effect:(name:HouseEffect,awaited?:boolean)=>Promise<boolean>|undefined;stop:(name:HouseEffect)=>void;walk:(muffled?:boolean,awaited?:boolean)=>Promise<boolean>|undefined;cancelWalk:()=>void;ac:(on:boolean)=>void;prepare:(names:HouseEffect[])=>void};
export function emitHouseSound(name:HouseEffect){if(typeof window!=="undefined")window.dispatchEvent(new CustomEvent("house-sound-action",{detail:name}))}
const noop:HouseSoundActions={effect:()=>undefined,stop:()=>{},walk:()=>undefined,cancelWalk:()=>{},ac:()=>{},prepare:()=>{}};
export const HouseSoundContext=createContext<HouseSoundActions>(noop);
export function useHouseSound(){return useContext(HouseSoundContext)}
export function useHouseAudio(room:string){
 const engine=useRef<HouseAudio|null>(null),[muted,setMuted]=useState(false),[active,setActive]=useState(false);
 const indoor=useRef(room!=="entrance");indoor.current=room!=="entrance";
 if(!engine.current)engine.current=new HouseAudio();
 useEffect(()=>{let value=false;try{value=localStorage.getItem(KEY)==="1"}catch{}if(engine.current?.destroyed)engine.current=new HouseAudio();const current=engine.current!;current.setMuted(value);setMuted(value);const visibility=()=>current.setVisible(!document.hidden);visibility();document.addEventListener("visibilitychange",visibility);return()=>{document.removeEventListener("visibilitychange",visibility);current.dispose()}},[]);
 useEffect(()=>{engine.current?.setAtmosphere(room==="entrance"?"garden":"room")},[room]);
 const gesture=useCallback(()=>{void engine.current?.gesture().then(ok=>{if(ok)setActive(true)})},[]);
 const toggle=useCallback(()=>{const current=engine.current!;const next=active&&!current.muted;current.setMuted(next);setMuted(next);try{localStorage.setItem(KEY,next?"1":"0")}catch{}if(!next)gesture()},[active,gesture]);
 const effect=useCallback((name:HouseEffect,awaited=false)=>engine.current?.play(name,false,false,awaited),[]);
 const stop=useCallback((name:HouseEffect)=>engine.current?.stop(name),[]);
 const walk=useCallback((muffled=false,awaited=false)=>engine.current?.walk(muffled,indoor.current,awaited),[]);
 const cancelWalk=useCallback(()=>engine.current?.cancelSteps(),[]);
 const ac=useCallback((on:boolean)=>engine.current?.setAc(on),[]);
 const prepare=useCallback((names:HouseEffect[])=>engine.current?.prepare(names),[]);
 useEffect(()=>{const onAction=(event:Event)=>{const name=(event as CustomEvent<HouseEffect>).detail;if(Object.hasOwnProperty.call(EFFECT_GAIN,name)){gesture();effect(name)}};window.addEventListener("house-sound-action",onAction);return()=>window.removeEventListener("house-sound-action",onAction)},[gesture,effect]);
 return {muted,active:active&&!muted,gesture,toggle,effect,stop,walk,cancelWalk,ac,prepare}
}

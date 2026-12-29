"use client";
import {useEffect,useState} from "react";
import {readManifest,nextPreferences,type UIPreferences} from "@/lib/ui-config/ui-consumer.mjs";
export function usePublishedUI(id:"atom"|"lumen"){
 const [preferences,setPreferences]=useState<UIPreferences>({});
 useEffect(()=>{
  if(process.env.NEXT_PUBLIC_ANITHIX_UI_ENABLED!=="1")return;
  let active=true; let pending=false;
  let state:{revision:number;preferences:UIPreferences}={revision:0,preferences:{}};
  const controller=new AbortController();
  const refresh=async()=>{
   if(pending)return; pending=true;
   try {
    const response=await fetch("/api/ui/v1",{credentials:"omit",redirect:"error",cache:"no-store",signal:AbortSignal.any([controller.signal,AbortSignal.timeout(5000)]),headers:{Accept:"application/json"}});
    const snapshot=await readManifest(response,id);
    state=nextPreferences(state,snapshot,id);
   }catch {state={...state,preferences:{}};}
   finally{pending=false;}
   if(active)setPreferences(state.preferences);
  };
  void refresh(); const timer=window.setInterval(refresh,15*60*1000);
  return ()=>{active=false;controller.abort();window.clearInterval(timer);};
 },[id]);
 return preferences;
}

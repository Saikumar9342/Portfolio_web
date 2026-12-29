import {readManifest,supportedPreferences} from "@/lib/ui-config/ui-consumer.mjs";
export const dynamic="force-dynamic";
const unavailable=()=>Response.json({error:"Published UI preferences unavailable"},{status:503,headers:{"Cache-Control":"no-store"}});
export async function GET(){
 if(process.env.ANITHIX_UI_ENABLED!=="1") return unavailable();
 try {
  const response=await fetch("https://anithix-studio.netlify.app/api/ui/v1",{credentials:"omit",redirect:"error",signal:AbortSignal.timeout(3500),cache:"no-store",headers:{Accept:"application/json"}});
  const manifest=await readManifest(response,"lumen");
  // Return only public enum preferences for this app; no other product data.
  return Response.json({...manifest,products:manifest.products['lumen']?{['lumen']:supportedPreferences(manifest.products['lumen'])}:{}},{headers:{"Cache-Control":"no-store"}});
 } catch { return unavailable(); }
}

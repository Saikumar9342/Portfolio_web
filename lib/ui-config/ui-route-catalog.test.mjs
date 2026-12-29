import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const source=new URL("../../app/api/ui/v1/route.ts",import.meta.url);
const moduleUrl=new URL("./ui-consumer.mjs",import.meta.url);
const code=readFileSync(source,"utf8").replace('"@/lib/ui-config/ui-consumer.mjs"',JSON.stringify(moduleUrl.href));
// Handler contains standard JS; substitute only Next's path alias for the Node fixture.
const {GET}=await import("data:text/javascript;base64,"+Buffer.from(code).toString("base64"));
const id='lumen';
const snapshot={schemaVersion:1,revision:20,publishedAt:"2026-12-28T20:00:00Z",products:{orbis:{navigation:"future-nav",cardStyle:"future-card",buttonStyle:"future-button",tabStyle:"future-tab",inputStyle:"future-input",chipStyle:"future-chip"},atom:{radius:"soft",cardStyle:"glass",buttonStyle:"outline"},lumen:{radius:"rounded",buttonStyle:"raised",chipStyle:"outline"}}};
test("actual route accepts full expanded v1 catalog and relays supported own values only",async()=>{
 const previous=process.env.ANITHIX_UI_ENABLED, old=globalThis.fetch;
 let calls=0;
 try {
  globalThis.fetch=async(url,init)=>{
   calls++;assert.equal(url,"https://anithix-studio.netlify.app/api/ui/v1");assert.equal(init.credentials,"omit");assert.equal(init.redirect,"error");assert.equal(init.cache,"no-store");assert.deepEqual(init.headers,{Accept:"application/json"});
   return new Response(JSON.stringify(snapshot),{headers:{"content-type":"application/json"}});
  };
  process.env.ANITHIX_UI_ENABLED="0";let r=await GET();assert.equal(r.status,503);assert.equal(calls,0);assert.equal(r.headers.get("Cache-Control"),"no-store");
  process.env.ANITHIX_UI_ENABLED="1";r=await GET();assert.equal(r.status,200);assert.equal(calls,1);assert.equal(r.headers.get("Cache-Control"),"no-store");
  const expected=id==="atom"?{radius:"soft",buttonStyle:"outline"}:{radius:"rounded",chipStyle:"outline"};
  assert.deepEqual(await r.json(),{...snapshot,products:{[id]:expected}});
  globalThis.fetch=async()=>new Response(JSON.stringify({...snapshot,products:{lumen:{radius:"future-radius"}}}),{headers:{"content-type":"application/json"}});
  r=await GET();assert.equal(r.status,503);
  globalThis.fetch=async()=>new Response(JSON.stringify({...snapshot,products:{orbis:{buttonStyle:"evil()"}}}),{headers:{"content-type":"application/json"}});
  r=await GET();assert.equal(r.status,503);assert.deepEqual(await r.json(),{error:"Published UI preferences unavailable"});
 } finally {globalThis.fetch=old;if(previous===undefined)delete process.env.ANITHIX_UI_ENABLED;else process.env.ANITHIX_UI_ENABLED=previous;}
});

import test from "node:test";
import assert from "node:assert/strict";
import {validateUI,uiAttributes,readManifest,nextPreferences,FIELDS,MAX_BYTES,SUPPORTED,supportedPreferences} from "./ui-consumer.mjs";
const snapshot=(products={},revision=1)=>({schemaVersion:1,revision,publishedAt:"2026-12-28T20:00:00.000Z",products});
const res=(body,headers={"content-type":"application/json"})=>new Response(body,{headers});
test("accepts independent empty manifest",()=>assert.deepEqual(validateUI(snapshot()),snapshot()));
test("accepts exact enum list and seven public keys",()=>{
 const p=Object.fromEntries(Object.entries(FIELDS).map(([k,v])=>[k,v[0]]));
 const s=snapshot(Object.fromEntries(["atom","orbis","graviton","lumen","forge","univault","pulse"].map(id=>[id,p])));
 assert.deepEqual(validateUI(s),s);
});
test("rejects unknown fields or arbitrary CSS/script",()=>{for(const p of [{css:"body{}"},{radius:"url(javascript:1)"},{buttonStyle:{value:"solid"}},{navigation:"bogus"},JSON.parse('{"__proto__":{}}')])assert.throws(()=>validateUI(snapshot({atom:p})))});
test("rejects private or unexpected IDs",()=>{for(const id of ["lifeos","glance","__proto__","unknown"])assert.throws(()=>validateUI(snapshot({[id]:{}})))});
test("rejects malformed schema/revision/date/array",()=>{for(const x of [{...snapshot(),schemaVersion:2},{...snapshot(),revision:Number.MAX_SAFE_INTEGER+1},{...snapshot(),revision:0},{...snapshot(),publishedAt:"2026-12-28"},{...snapshot(),products:[]},{...snapshot(),unexpected:"x"},snapshot({atom:[]})])assert.throws(()=>validateUI(x))});
test("attributes include only supported visual enums",()=>{
 const p=Object.fromEntries(Object.entries(FIELDS).map(([k,v])=>[k,v[0]]));
 assert.equal(Object.keys(uiAttributes(p)).length,SUPPORTED.length);
 assert.deepEqual(uiAttributes({radius:"rounded",navigation:"mega",loadingStyle:"spinner",cardStyle:"script()",css:"bad"}),{"data-ui-radius":"rounded"});
 assert.deepEqual(uiAttributes({}),{});
});
test("invalid preference snapshots cannot become attributes",()=>assert.deepEqual(uiAttributes({density:"url(x)",motion:33,radius:null}),{}));
test("latest revision with missing product clears old settings",()=>assert.deepEqual(nextPreferences({revision:1,preferences:{radius:"soft"}},snapshot({},2),"atom"),{revision:2,preferences:{}}));
test("older revision clears preferences without lowering watermark",()=>assert.deepEqual(nextPreferences({revision:3,preferences:{radius:"soft"}},snapshot({atom:{radius:"rounded"}},2),"atom"),{revision:3,preferences:{}}));
test("per-product configuration does not leak to another product",()=>assert.deepEqual(nextPreferences({revision:0,preferences:{}},snapshot({atom:{radius:"rounded"}}),"lumen"),{revision:1,preferences:{}}));
test("bounded JSON response read",async()=>assert.deepEqual(await readManifest(res(JSON.stringify(snapshot({lumen:{cardStyle:"filled"}})))),snapshot({lumen:{cardStyle:"filled"}})));
test("rejects malformed JSON and MIME",async()=>{await assert.rejects(readManifest(res("{invalid")));await assert.rejects(readManifest(res(JSON.stringify(snapshot()),{"content-type":"text/html"})))});
test("rejects oversize declared and streamed response without relying on header",async()=>{await assert.rejects(readManifest(res("a",{"content-type":"application/json","content-length":String(MAX_BYTES+1)})));await assert.rejects(readManifest(res("x".repeat(MAX_BYTES+1))))});
test("rejects unsuccessful response",async()=>await assert.rejects(readManifest(new Response("{}",{status:503,headers:{"content-type":"application/json"}}))));

const expanded={navigation:"rail",cardStyle:"glass",buttonStyle:"split-border",tabStyle:"line-top",inputStyle:"minimal",chipStyle:"strong"};
test("accept expanded Orbis values in shared public snapshot; keep Atom/Lumen preferences",()=>{
 const m=snapshot({orbis:expanded,atom:{radius:"soft"},lumen:{cardStyle:"filled"}},17);
 assert.deepEqual(validateUI(m),m);
 assert.deepEqual(nextPreferences({revision:1,preferences:{}},m,"atom"),{revision:17,preferences:{radius:"soft"}});
 assert.deepEqual(nextPreferences({revision:1,preferences:{}},m,"lumen"),{revision:17,preferences:{cardStyle:"filled"}});
});
test("all enumerated expanded values validate on transport but only own implemented choices can apply",()=>{
 const expandedFields=["navigation","cardStyle","buttonStyle","tabStyle","inputStyle","chipStyle"];
 for(const field of expandedFields)for(const value of FIELDS[field]){
  assert.deepEqual(validateUI(snapshot({orbis:{[field]:value}})).products.orbis,{[field]:value});
 }
 assert.deepEqual(supportedPreferences({...expanded,radius:"rounded",motion:"reduced"}),{radius:"rounded",motion:"reduced"});
 assert.deepEqual(uiAttributes({...expanded,radius:"rounded",motion:"reduced"}),{"data-ui-radius":"rounded","data-ui-motion":"reduced"});
 assert.deepEqual(nextPreferences({revision:1,preferences:{cardStyle:"outlined"}},snapshot({atom:expanded},2),"atom"),{revision:2,preferences:{}});
 assert.throws(()=>validateUI(snapshot({orbis:{cardStyle:"glass;display:none"}})));
});

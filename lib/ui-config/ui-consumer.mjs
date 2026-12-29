// Public presentation preferences only. Every field has an explicit finite enum.
export const FIELDS = Object.freeze({
 navigation:["sidebar","top","main","mega","rail","dock","split","compact"], density:["compact","comfortable","spacious"], radius:["square","soft","rounded"],
 layout:["balanced","media-first","list-first"], motion:["standard","reduced"], cardStyle:["outlined","filled","elevated","flat","accent","inset","glass","framed"],
 buttonStyle:["solid","outline","soft","ghost","tonal","pill","raised","split-border"], inputStyle:["outlined","filled","underline","soft","inset","strong","pill","minimal"], tabStyle:["underline","pill","segmented","bordered","solid","line-top","vertical","raised"],
 chipStyle:["solid","outline","soft","dot","mono","pill","square","strong"], modalStyle:["dialog","sheet"], tableStyle:["plain","striped"], loadingStyle:["skeleton","spinner"]
});
const IDS = ["atom","orbis","graviton","lumen","forge","univault","pulse"];
export const MAX_BYTES = 16000;
const own = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
const object = o => o !== null && typeof o === "object" && Object.getPrototypeOf(o) === Object.prototype;
export function validateUI(x, ownProduct) {
 if(ownProduct!==undefined&&!IDS.includes(ownProduct))throw Error("Unknown consumer product");
 if (!object(x) || Object.keys(x).sort().join(",") !== "products,publishedAt,revision,schemaVersion" || x.schemaVersion!==1 || !Number.isSafeInteger(x.revision) || x.revision<1 || typeof x.publishedAt!=="string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(x.publishedAt) || !Number.isFinite(Date.parse(x.publishedAt)) || !object(x.products)) throw Error("Invalid UI manifest");
 const products = {};
 for (const [id,p] of Object.entries(x.products)) {
  if (!IDS.includes(id) || !object(p)) throw Error("Invalid UI product");
  const result = {};
  const ownScope=ownProduct===undefined||id===ownProduct;
  for (const [k,v] of Object.entries(p)) {
   if (!own(FIELDS,k) || typeof v !== "string" || (ownScope?!FIELDS[k].includes(v):!/^([a-z0-9][a-z0-9-]{0,39})$/.test(v))) throw Error("Invalid UI preference");
   if(ownScope)result[k]=v;
  }
  if(ownScope)products[id]=result;
 }
 return {schemaVersion:1,revision:x.revision,publishedAt:x.publishedAt,products};
}
// The catalog is a transport allowlist, not a declaration of product capabilities.
const SUPPORTED_VALUES = Object.freeze({
 density:["compact","comfortable","spacious"], radius:["square","soft","rounded"],
 cardStyle:["outlined","filled","elevated"], buttonStyle:["solid","outline"],
 chipStyle:["solid","outline"], motion:["standard","reduced"]
});
export const SUPPORTED = Object.freeze(Object.keys(SUPPORTED_VALUES));
export function supportedPreferences(p) {
 const result={};
 if (!object(p)) return result;
 for (const k of SUPPORTED) if (SUPPORTED_VALUES[k].includes(p[k])) result[k]=p[k];
 return result;
}
export function uiAttributes(p) {
 const attrs={};
 for (const [k,v] of Object.entries(supportedPreferences(p))) attrs["data-ui-"+k.replace(/[A-Z]/g,c=>"-"+c.toLowerCase())]=v;
 return attrs;
}
export async function readManifest(response,ownProduct) {
 if (!response.ok || !response.headers.get("content-type")?.match(/^application\/json(?:;|$)/i)) throw Error("Unavailable");
 const declared=response.headers.get("content-length");
 if (declared!==null && (!/^\d+$/.test(declared) || Number(declared)>MAX_BYTES)) throw Error("Too large");
 const reader=response.body?.getReader();
 if (!reader) throw Error("Missing body");
 let size=0; const decoder=new TextDecoder("utf-8",{fatal:true}); let body="";
 try {
  for (;;) { const {done,value}=await reader.read(); if(done)break; size+=value.byteLength; if(size>MAX_BYTES)throw Error("Too large"); body+=decoder.decode(value,{stream:true}); }
  body+=decoder.decode();
 } finally { await reader.cancel().catch(()=>{}); reader.releaseLock(); }
 return validateUI(JSON.parse(body),ownProduct);
}
export function nextPreferences(previous, snapshot, id) {
 if (snapshot.revision < previous.revision) return {...previous, preferences:{}};
 return {revision:snapshot.revision,preferences:supportedPreferences(snapshot.products[id])};
}

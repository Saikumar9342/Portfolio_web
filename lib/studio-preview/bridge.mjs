export const STUDIO_ORIGIN='https://studio.anithix.com';
export const SUPPORTED=Object.freeze({density:Object.freeze(['compact','comfortable','spacious']),radius:Object.freeze(['square','soft','rounded']),motion:Object.freeze(['standard','reduced'])});
const exact=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
export const validNonce=x=>typeof x==='string'&&/^[a-f0-9]{32}$/.test(x);
export const validProfile=x=>typeof x==='string'&&/^[a-z0-9][a-z0-9_-]{2,29}$/.test(x)&&!['admin','api','atom','lumen','anithix','orbis','root','support','www','index'].includes(x);
const base=(nonce)=>({schemaVersion:1,productId:'lumen',nonce});
export const ready=nonce=>({...base(nonce),type:'ANITHIX_UI_PREVIEW_READY'});
export const disconnected=nonce=>({...base(nonce),type:'ANITHIX_UI_PREVIEW_DISCONNECTED'});
export const applied=(nonce,requestId)=>({...base(nonce),requestId,type:'ANITHIX_UI_PREVIEW_APPLIED'});
export function parseConfig(event,parent,nonce,lastRequest){
 if(!parent||!validNonce(nonce)||event.origin!==STUDIO_ORIGIN||event.source!==parent)return null;
 const d=event.data;if(!exact(d,['type','schemaVersion','nonce','productId','requestId','mode','config'])||d.type!=='ANITHIX_UI_PREVIEW_CONFIG'||d.schemaVersion!==1||d.nonce!==nonce||d.productId!=='lumen'||!Number.isSafeInteger(d.requestId)||d.requestId<=lastRequest||d.requestId<=0)return null;
 if(d.mode==='published')return d.config===null?{requestId:d.requestId,mode:'published',config:{}}:null;
 if(d.mode!=='draft'||!d.config||typeof d.config!=='object'||Object.getPrototypeOf(d.config)!==Object.prototype)return null;
 const config={};for(const [k,v] of Object.entries(d.config)){if(!Object.hasOwn(SUPPORTED,k)||typeof v!=='string'||!SUPPORTED[k].includes(v))return null;config[k]=v}
 return {requestId:d.requestId,mode:'draft',config};
}

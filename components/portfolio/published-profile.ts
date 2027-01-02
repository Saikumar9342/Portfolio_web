import type {PortfolioContent} from "@/hooks/usePortfolio";

type CareerRecord={company?:string;position?:string;startDate?:string;endDate?:string;description?:string};
export function publishedExperience(data:PortfolioContent):CareerRecord[]{
 const about=data.about as typeof data.about & {experience?:CareerRecord[]};
 return Array.isArray(about?.experience)?about.experience.map(e=>e.company==="Finsol Consultancy Pvt Ltd"&&e.position==="Associate Software Engineer"&&e.startDate==="2022"&&e.endDate==="Present"?{...e,startDate:undefined,endDate:undefined}:e):[];
}
/** The legacy English profile has a stale two-year tenure. Only replace that known
 * wording in presentation, never override a revised authored profile or locale. */
export function isLegacyBiography(bio:string|undefined):boolean{
 return Boolean(bio?.startsWith("Saikumar has built a professional career over the last 2 years primarily within the Fintech and Enterprise Resource Planning (ERP) domains."));
}
export function publishedBiography(data:PortfolioContent):string{
 const bio=data.about?.biography?.trim()||"";
 if(!isLegacyBiography(bio))return bio;
 const record=publishedExperience(data).find(e=>e.company==="Finsol Consultancy Pvt Ltd"&&e.position==="Associate Software Engineer");
 if(!record)return bio;
 return "I am a software and product engineer working across web, mobile, backend integrations and delivery. At Finsol Consultancy, my work has covered fintech and enterprise systems, from commercial banking portals built with Angular and React to cross-platform Flutter applications, server configuration and deployments.";
}
export function profileSkillGroups(data:PortfolioContent){
 const order=["frontend","mobile","backend","frameworks","tools"];
 const keys=Object.keys(data.skills||{}).filter(k=>!k.endsWith("Title")&&Array.isArray(data.skills[k])&&(data.skills[k] as unknown[]).length>0);
 const names:Record<string,string>={frontend:"Frontend",mobile:"Mobile development",backend:"Backend & cloud",frameworks:"Frameworks",tools:"Tools"};
 return [...order,...keys.filter(k=>!order.includes(k))].filter(k=>keys.includes(k)).map(k=>{
  const values=data.skills[k] as (string|{name:string;level?:number})[],label=data.skills[k+"Title"];
  return {key:k,title:typeof label==="string"&&label?label:names[k]||k,values:values.map(v=>typeof v==="string"?v:v?.name).filter(Boolean)};
 });
}

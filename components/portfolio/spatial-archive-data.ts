import type { Project } from "@/types";

export type ArchiveCategory = "products" | "work" | "lab";
export type ArchiveEntry = {
  key: string; title: string; kind: string; category: ArchiveCategory; status: string;
  description: string; detail?: string; role?: string; techStack?: string[];
  cover?: string; mark?: string; provenance?: string; accent: string;
  sourceId?: string; liveLink?: string; githubLink?: string;
};

// The six independently verified editorial works approved for the new visual archive.
// This is a supplemental showcase, not a database replacement. The user's Firestore
// records remain canonical, retain their IDs, and take precedence on exact matches.
const artDir = "/spatial-archive/v18-art";
const marks = "/spatial-archive/real-logos";
const artworkNote = "Original AI-generated concept artwork illustrating the project domain; not an application's screenshot or a photograph of an actual employer facility.";
export const archiveEditorial: readonly ArchiveEntry[] = [
  { key:"orbis", title:"Orbis", kind:"Content creation & review", category:"products", status:"Live personal product", description:"A media-first workspace for preparing content, reviewing drafts and making publishing decisions.", role:"Independent product engineering", detail:"The workspace brings draft preparation, review, scheduling and explicit publishing approval into a single creator workflow.", cover:artDir+"/orbis.webp", mark:marks+"/orbis.png", accent:"#ad6848", provenance:artworkNote, liveLink:"https://orbis.anithix.com/" },
  { key:"studio", title:"Anithix Studio", kind:"Product design control", category:"products", status:"Live personal product", description:"A configurable workspace for product appearance, draft preview and reviewed publication.", role:"Independent product design and engineering", detail:"The Studio provides product-specific design controls, draft previews and reviewed publication. Orbis is the connected web-product preview.", cover:artDir+"/studio.webp", mark:marks+"/studio-dark.svg", accent:"#ad9273", provenance:artworkNote, liveLink:"https://studio.anithix.com/" },
  { key:"bebridg", title:"BeBridg", kind:"B2B procurement", category:"work", status:"Professional / Finsol", description:"Purchase-order interfaces and warehouse-stock REST API integration, giving buyers visibility before ordering.", role:"Front-end Developer · Finsol", cover:artDir+"/bebridg.webp", accent:"#7e9071", provenance:artworkNote },
  { key:"atom", title:"Atom", kind:"Portfolio management", category:"products", status:"Native product preview", description:"Native portfolio management for projects, résumé uploads and website preferences.", role:"Independent Flutter product", detail:"The native mobile workspace organizes portfolio content, project records, résumé uploads and website preferences.", techStack:["Flutter"], cover:artDir+"/atom.webp", mark:marks+"/atom.png", accent:"#7d91bb", provenance:artworkNote },
  { key:"graviton", title:"Graviton", kind:"AI conversation workspace", category:"lab", status:"Design review", description:"An experimental multi-provider AI conversation interface.", role:"Independent project", detail:"An experimental workspace for organizing AI conversations across providers.", techStack:["React","Vite","Python","FastAPI"], cover:artDir+"/graviton.webp", accent:"#7ba29e", provenance:artworkNote },
  { key:"pulse", title:"Pulse", kind:"Desktop game activity", category:"lab", status:"Prototype", description:"A compact gaming-activity prototype with a clear activity and focus interface.", role:"Independent project", detail:"A desktop prototype exploring foreground game detection and activity presentation.", techStack:["Electron","Python"], cover:artDir+"/pulse.webp", accent:"#897ca4", provenance:artworkNote },
];

function normalize(title: string) { return String(title || "").toLowerCase().replace(/[^a-z0-9]/g, ""); }
function editorialKey(title:string):string | undefined {
  const t=normalize(title);
  if(t==="orbis" || t.startsWith("orbisai")) return "orbis";
  if(t==="anithixstudio") return "studio";
  if(t==="bebridg" || t==="bebridge") return "bebridg";
  if(t==="atom" || t==="portfolioapp" || t==="portfoliomobile") return "atom";
  if(t==="graviton" || t.startsWith("gravitonai")) return "graviton";
  if(t==="pulse" || t==="gamesenseai" || t==="gamesense") return "pulse";
}
export function safeWebUrl(value?:string): string | undefined {
  if(!value) return undefined;
  try { const url=new URL(value); return url.protocol==="https:" || url.protocol==="http:" ? url.href : undefined; } catch { return undefined; }
}
export function imageUrl(value?:string): string | undefined {
  if(value?.startsWith("/") && !value.startsWith("//")) return value;
  return safeWebUrl(value);
}
function knownProfessionalCover(title:string):string|undefined {
  const t=normalize(title);
  if(t==="sugarerp") return artDir+"/sugarerp.webp";
  if(t.startsWith("commercialcardsportal")) return artDir+"/cards.webp";
  if(t==="boiwebcardmanagementportal") return artDir+"/banking.webp";
  if(t==="internalwebviewbasedmobileapps") return artDir+"/webview.webp";
  if(t==="wfmmobileapp"||t==="wfmmobileappworkforcemanagement") return artDir+"/wfm.webp";
  if(t==="anithix") return artDir+"/anithix.webp";
}
export function assembleArchive(projects: Project[]): ArchiveEntry[] {
  const matched = new Map<string,Project>();
  const extra: Project[] = [];
  (Array.isArray(projects)?projects:[]).forEach(p=>{
    const key=editorialKey(p.title);
    if(key && !matched.has(key)) matched.set(key,p); else extra.push(p);
  });
  const leading=archiveEditorial.map(entry=>{
    const current=matched.get(entry.key);
    if(!current) return {...entry};
    // If a portfolio manager publishes a real image, it takes precedence over our campaign cover.
    const dynamicCover=imageUrl(current.imageUrl);
    return {...entry, sourceId:current.id, title:entry.title, description:current.description||entry.description, detail:current.fullDescription||entry.detail, role:current.role||entry.role, techStack:current.techStack?.length?current.techStack:entry.techStack, cover:dynamicCover||entry.cover, provenance:dynamicCover?"Project image supplied through the portfolio manager.":entry.provenance, liveLink:safeWebUrl(current.liveLink)||entry.liveLink, githubLink:safeWebUrl(current.githubLink)};
  });
  return [...leading,...extra.map((p,i):ArchiveEntry=>({key:"live-"+p.id,title:p.title||"Untitled project",kind:p.category||"Portfolio project",category:normalize(p.title)==="anithix"?"products":"work",status:"Portfolio record",description:p.description||"",detail:p.fullDescription,role:p.role,techStack:p.techStack,sourceId:p.id,cover:imageUrl(p.imageUrl)||knownProfessionalCover(p.title),provenance:imageUrl(p.imageUrl)?"Project image supplied through the portfolio manager.":knownProfessionalCover(p.title)?artworkNote:undefined,accent:["#a58f78","#7f9279","#7b8c9d"][i%3],liveLink:safeWebUrl(p.liveLink),githubLink:safeWebUrl(p.githubLink)}))];
}


// Resolve old Firestore IDs only against the exact public records already present
// in the canonical archive. Editorial slugs remain the preferred share URL.
export function resolveArchiveProject(entries: ArchiveEntry[], key: string): ArchiveEntry | undefined {
  return entries.find(entry => entry.key === key) ||
    (key.startsWith("live-") ? entries.find(entry => entry.sourceId === key.slice(5)) : undefined);
}

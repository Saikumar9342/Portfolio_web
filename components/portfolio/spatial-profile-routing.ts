export type ProfileSheet = "about" | "experience" | "contact" | "credits";

/** Map previously shared profile links to the same content inside the new archive. */
export function getProfileSheet(hash:string, search:string):ProfileSheet|null {
  const anchor=hash.replace(/^#/, "").toLowerCase();
  if(anchor==="about") return "about";
  if(["experience","skills","expertise"].includes(anchor)) return "experience";
  if(anchor==="contact") return "contact";
  if(anchor==="credits") return "credits";
  if(anchor==="hero" || anchor==="projects" || anchor==="spatial-work") return null;
  return new URLSearchParams(search).get("view")==="profile" ? "about" : null;
}
export function profileLocation(pathname:string,search:string,hash:string,sheet:ProfileSheet|null):string {
  const query=new URLSearchParams(search);
  if(query.get("view")==="profile") query.delete("view");
  const oldProfileAnchor=["#about","#experience","#skills","#expertise","#contact","#credits","#hero"].includes(hash.toLowerCase());
  const nextHash=sheet?`#${sheet}`:oldProfileAnchor?"":hash;
  const nextSearch=query.toString();
  return pathname+(nextSearch?`?${nextSearch}`:"")+nextHash;
}

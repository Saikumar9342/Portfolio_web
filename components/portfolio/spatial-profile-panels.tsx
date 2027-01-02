"use client";

import { FormEvent, MouseEvent, useRef, useState } from "react";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { PortfolioContent } from "@/hooks/usePortfolio";
import type { AboutData } from "@/types";
import { safeWebUrl } from "./spatial-archive-data";
import type { ProfileSheet } from "./spatial-profile-routing";
import styles from "./spatial-profile.module.css";

type PublishedExperience={company?:string;position?:string;startDate?:string;endDate?:string;description?:string};
type PublishedAbout=AboutData & {experience?:PublishedExperience[];resumeUrl?:string};

function getResume(data:PortfolioContent){
  const configured=data.contact?.resumeUrl || (data.about as PublishedAbout)?.resumeUrl;
  const valid=safeWebUrl(configured) || (configured?.startsWith("/")&&!configured.startsWith("//")?configured:undefined);
  const href=valid||"/Saikumar.p_FrontendDeveloper.pdf";
  try{if(new URL(href).hostname==="res.cloudinary.com")return `/api/resume?url=${encodeURIComponent(href)}`;}catch{}
  return href;
}
function ResumeButton({data}:{data:PortfolioContent}){
  const href=getResume(data),[loading,setLoading]=useState(false);
  const download=async(e:MouseEvent<HTMLAnchorElement>)=>{
    e.preventDefault();if(loading)return;setLoading(true);
    try{const r=await fetch(href);if(!r.ok)throw new Error("Resume unavailable");const blob=await r.blob();const filename=r.headers.get("content-disposition")?.match(/filename\*?=(?:UTF-8''|\")?([^\";]+)/i)?.[1]||"resume.pdf";const object=URL.createObjectURL(blob);const link=document.createElement("a");link.href=object;try{link.download=decodeURIComponent(filename)}catch{link.download="resume.pdf"}document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(object),1000);}catch{window.open(href,"_blank","noopener,noreferrer");}finally{setLoading(false);}
  };
  return <a className={styles.action} href={href} download="resume.pdf" onClick={download} aria-busy={loading}>{loading?"Preparing résumé…":"Download résumé"}<span aria-hidden>↗</span></a>;
}
function SocialLinks({data}:{data:PortfolioContent}){
  return <div className={styles.socials}>{(data.about?.socialLinks||[]).map((link,i)=>{const href=safeWebUrl(link.url);return href?<a key={`${link.platform}-${i}`} href={href} target="_blank" rel="noopener noreferrer">{link.label||link.platform}<span aria-hidden>↗</span></a>:null;})}</div>;
}
function ProfileAbout({data}:{data:PortfolioContent}){
  const about=data.about;
  return <div className={styles.aboutGrid}><section className={styles.bio}><span className={styles.eyebrow}>{about?.biographyLabel||"Biography"}</span><p className={styles.intro}>Software and product engineer based in {about?.location||"Visakhapatnam, India"}.</p>{about?.biography&&<p className={styles.longText}>{about.biography}</p>}<p className={styles.longText}>Anithix is my personal brand for independently created products, separate from my professional employment.</p><SocialLinks data={data}/></section><section className={styles.facts}><span className={styles.eyebrow}>{about?.educationLabel||"Education"}</span>{(about?.education||[]).map((edu,i)=><div className={styles.education} key={i}><strong>{edu.degree}</strong><span>{edu.institution}</span><small>{edu.year}</small></div>)}{about?.interests?.length>0&&<><span className={styles.eyebrow}>Interests</span><div className={styles.tags}>{about.interests.map((value,i)=><span key={i}>{value}</span>)}</div></>}</section>{(data.expertise?.services?.length>0||data.expertise?.stats?.length>0)&&<section className={styles.expertise}><span className={styles.eyebrow}>{data.expertise.label||"Expertise"}</span>{data.expertise.title&&<h3>{data.expertise.title}</h3>}<div className={styles.services}>{(data.expertise.services||[]).map((service,i)=><article key={service.id||i}><span>{String(i+1).padStart(2,"0")}</span><h4>{service.title}</h4><p>{service.description}</p></article>)}</div><div className={styles.stats}>{(data.expertise.stats||[]).map((stat,i)=><div key={i}><strong>{stat.value}</strong><span>{stat.label}</span></div>)}</div></section>}</div>;
}
function ProfileExperience({data,onBrowse}:{data:PortfolioContent;onBrowse:()=>void}){
 const about=data.about as PublishedAbout,experience=Array.isArray(about?.experience)?about.experience:[];
 const keys=Object.keys(data.skills||{}).filter(k=>!k.endsWith("Title")&&Array.isArray(data.skills[k])&&(data.skills[k] as unknown[]).length>0);
 const ordered=["frontend","mobile","backend","frameworks","tools",...keys.filter(k=>!["frontend","mobile","backend","frameworks","tools"].includes(k))].filter(k=>keys.includes(k));
 const defaultSkillNames:Record<string,string>={frontend:"Frontend",mobile:"Mobile development",backend:"Backend & cloud",frameworks:"Frameworks",tools:"Tools"};
 return <div className={styles.experience}><section><span className={styles.eyebrow}>Professional experience</span>{experience.length?experience.map((item,i)=><article className={styles.job} key={i}><div><h3>{item.position||data.role||"Software engineer"}</h3><strong>{item.company}</strong><small>{[item.startDate,item.endDate].filter(Boolean).join(" – ")}</small></div>{item.description&&<p className={styles.longText}>{item.description}</p>}</article>):<article className={styles.job}><div><h3>Front-end Developer</h3><strong>Finsol · BeBridg</strong></div><p>Purchase-order interfaces, warehouse-stock integration and reusable components.</p></article>}</section>{ordered.length>0&&<section><span className={styles.eyebrow}>{data.skills.title||"Technical skills"}</span>{data.skills.description&&<p className={styles.longText}>{data.skills.description}</p>}<div className={styles.skills}>{ordered.map(k=>{const values=data.skills[k] as (string|{name:string;level?:number})[];const suppliedLabel=data.skills[`${k}Title`];return <article key={k}><h4>{typeof suppliedLabel==="string"&&suppliedLabel?suppliedLabel:defaultSkillNames[k]||k}</h4><div className={styles.tags}>{values.map((value,i)=>{const name=typeof value==="string"?value:value?.name;return name?<span key={i}>{name}</span>:null})}</div></article>})}</div></section>}<div className={styles.actionRow}><ResumeButton data={data}/><button className={styles.action} type="button" onClick={onBrowse}>Explore project archive<span aria-hidden>↗</span></button></div></div>;
}

type MessageFields={name:string;email:string;subject:string;message:string};
const emptyMessage:MessageFields={name:"",email:"",subject:"",message:""};
const emailOk=(value:string)=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
function ProfileContact({data,userId}:{data:PortfolioContent;userId:string}){
 const [fields,setFields]=useState<MessageFields>(emptyMessage),[errors,setErrors]=useState<Partial<Record<keyof MessageFields,string>>>({}),[submitting,setSubmitting]=useState(false),[result,setResult]=useState<"idle"|"success"|"error">("idle");
 const lock=useRef(false),contact=data.contact;const [copied,setCopied]=useState(false);
 const edit=(field:keyof MessageFields,value:string)=>{setFields(prev=>({...prev,[field]:value}));setErrors(prev=>({...prev,[field]:undefined}));setResult("idle")};
 const submit=async(e:FormEvent<HTMLFormElement>)=>{e.preventDefault();if(lock.current)return;const name=fields.name.trim(),email=fields.email.trim(),message=fields.message.trim();const issues:Partial<Record<keyof MessageFields,string>>={};if(name.length<2)issues.name="Name must be at least 2 characters.";if(!emailOk(email))issues.email="Please enter a valid email address.";if(message.length<10)issues.message="Message must be at least 10 characters.";setErrors(issues);if(Object.keys(issues).length)return;lock.current=true;setSubmitting(true);setResult("idle");try{
    // Preserve the deployed portfolio message routing and notification contract.
    const adminUids=(process.env.NEXT_PUBLIC_ADMIN_UIDS||"").split(",").map(id=>id.trim()).filter(Boolean);
    const isAdminTarget=!userId||adminUids.includes(userId);
    const target=isAdminTarget?collection(db,"messages"):collection(db,"users",userId,"messages");
    await addDoc(target,{...fields,name,email,message,targetUserId:userId||null,status:"unread",timestamp:serverTimestamp()});
    const notifyTarget=isAdminTarget?adminUids[0]:userId;
    if(notifyTarget){try{const internalSecret=process.env.NEXT_PUBLIC_INTERNAL_NOTIFY_SECRET;await fetch("/api/notify",{method:"POST",headers:{"Content-Type":"application/json",...(internalSecret?{"x-internal-secret":internalSecret}:{})},body:JSON.stringify({targetUserId:notifyTarget,title:isAdminTarget?`New Lead: ${name} is interested!`:`New Message from ${name}`,body:`"${message.substring(0,100)}${message.length>100?"...":""}"\n\n${email}\nTAP to reply instantly.`})});}catch{/* The message has already been saved; notification failure must not duplicate it. */}}
    setFields(emptyMessage);setResult("success");
  }catch{setResult("error")}finally{lock.current=false;setSubmitting(false);}};
 const renderField=(field:keyof MessageFields,label:string,placeholder:string,type="text")=><label className={styles.field}><span>{label}{field==="subject"?(/optional/i.test(label)?"":" (optional)"):(label.includes("*")?"":" *")}</span>{field==="message"?<textarea name={field} value={fields[field]} placeholder={placeholder} rows={5} required aria-invalid={!!errors[field]} aria-describedby={errors[field]?`spa-${field}-error`:undefined} onChange={e=>edit(field,e.target.value)}/>:<input name={field} type={type} autoComplete={field==="name"?"name":field==="email"?"email":undefined} value={fields[field]} placeholder={placeholder} required={field!=="subject"} aria-invalid={!!errors[field]} aria-describedby={errors[field]?`spa-${field}-error`:undefined} onChange={e=>edit(field,e.target.value)}/>} {errors[field]&&<small id={`spa-${field}-error`} role="alert">{errors[field]}</small>}</label>;
 return <div className={styles.contactGrid}><section className={styles.contactLead}><span className={styles.eyebrow}>{contact?.title||"Get in touch"}</span><p className={styles.intro}>{contact?.description||"Software engineering opportunities and product collaborations."}</p>{contact?.email&&emailOk(contact.email)&&<a className={styles.email} href={`mailto:${contact.email}?subject=Portfolio%20Inquiry`}>{contact.email}<span aria-hidden>↗</span></a>}{contact?.email&&emailOk(contact.email)&&<button type="button" className={styles.action} onClick={async()=>{try{await navigator.clipboard.writeText(contact.email);setCopied(true);}catch{setCopied(false);}}}>{copied?"Email copied":"Copy email"}<span aria-hidden>{copied?"✓":"↗"}</span></button>} <ResumeButton data={data}/><SocialLinks data={data}/></section><form className={styles.form} onSubmit={submit} noValidate><span className={styles.eyebrow}>Send a message</span><div className={styles.fieldRow}>{renderField("name",contact?.formNameLabel||"Full name",contact?.formNamePlaceholder||"Your name")}{renderField("email",contact?.formEmailLabel||"Email",contact?.formEmailPlaceholder||"you@example.com","email")}</div>{renderField("subject",contact?.formSubjectLabel||"Subject",contact?.formSubjectPlaceholder||"Project or opportunity")}{renderField("message",contact?.formMessageLabel||"Message",contact?.formMessagePlaceholder||"Tell me what you have in mind…")}<button type="submit" disabled={submitting} className={styles.submit}>{submitting?"Sending…":contact?.formSubmitButton||"Send message"}<span aria-hidden>↗</span></button>{result==="success"&&<p className={styles.success} role="status">Message sent successfully. Thank you for reaching out.</p>}{result==="error"&&<p className={styles.error} role="alert">Could not send your message. Please try again or use email.</p>}</form></div>;
}
export function SpatialProfilePanels({sheet,data,userId,onChange,onBrowse}:{sheet:ProfileSheet;data:PortfolioContent;userId:string;onChange:(next:ProfileSheet)=>void;onBrowse:()=>void}){
 const labels={about:"About",experience:"Experience & skills",contact:"Contact",credits:"Artwork & credits"};
 const title=sheet==="about"?(data.name?.trim()||"Sai Kumar Pasumarthi"):sheet==="experience"?"Engineering work.":sheet==="contact"?"Let's build.":"Artwork & credits.";
 return <div className={styles.profile}><nav className={styles.tabs} aria-label="Profile sections">{(["about","experience","contact"] as ProfileSheet[]).map(k=><button key={k} type="button" aria-pressed={sheet===k} onClick={()=>onChange(k)}>{labels[k]}</button>)}</nav><header className={styles.heading}><span className={styles.eyebrow}>Personal archive / {labels[sheet]}</span><h2 id="spatial-dialog-title">{title}</h2></header>{sheet==="about"?<ProfileAbout data={data}/>:sheet==="experience"?<ProfileExperience data={data} onBrowse={onBrowse}/>:sheet==="contact"?<ProfileContact data={data} userId={userId}/>:<section className={styles.bio}><p className={styles.intro}>Original editorial concept artwork, created for the archive.</p><p className={styles.longText}>Images are AI-generated illustrations of engineering and product domains, not personal photographs, employer facilities or actual application screenshots. User-provided project images remain connected to the original portfolio manager.</p><button className={styles.action} type="button" onClick={onBrowse}>Return to project archive<span aria-hidden>↗</span></button></section>}</div>;
}

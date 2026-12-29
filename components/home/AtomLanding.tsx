"use client";
import {BrandIcon,BrandWordmark,useBrand} from "@/components/brand-provider";
import {usePublishedUI} from "@/lib/ui-config/usePublishedUI";
import {uiAttributes} from "@/lib/ui-config/ui-consumer.mjs";
import {Globe,LayoutTemplate,Smartphone,ArrowUpRight,Layers,Code2} from "lucide-react";

const features=[
 {Icon:LayoutTemplate,title:"Design your identity",detail:"Shape a professional portfolio through your biography, projects, skills and design settings."},
 {Icon:Smartphone,title:"Keep it current",detail:"The companion mobile project is designed to let you maintain portfolio content."},
 {Icon:Globe,title:"Share a portfolio",detail:"Published profiles have a shareable page. Custom domains require verified ownership."}
];
export function AtomLanding(){
 const brand=useBrand(),ui=usePublishedUI("lumen");
 const reduced=brand.motion==="reduced"||ui.motion==="reduced";
 return <div className="anx-product ui-product-landing" {...uiAttributes(ui)} data-motion={reduced?"reduced":"standard"}>
  <a className="anx-skip" href="#product-main">Skip to content</a>
  <header className="anx-header"><div className="anx-container anx-nav"><a href="#product-main" className="anx-brand" aria-label={brand.displayName+" home"}><BrandIcon/><BrandWordmark/><span className="anx-divider"/><span className="anx-product-type">Portfolio studio</span></a>
   <nav aria-label="Product navigation"><a href="#protocol">Workflow</a><a href="#mobile">Mobile</a><a href="https://saikumar.is-a.dev/" target="_blank" rel="noopener noreferrer" className="anx-secondary">Showcase <ArrowUpRight size={16} aria-hidden="true"/></a></nav>
  </div></header>
  <main id="product-main" tabIndex={-1} className="anx-container">
   <section className="anx-hero ui-landing-density"><div className="anx-copy">
    <span className="anx-eyebrow"><span className="anx-signal"/> Portfolio toolkit / 02</span>
    <h1 className="brand-display">Make your work<br/><span>impossible to miss.</span></h1>
    <p>Give your projects, skills and story a space of their own. A portfolio system built around your identity, not a generic template.</p>
    <a href="https://saikumar.is-a.dev/" target="_blank" rel="noopener noreferrer" className="anx-action ui-landing-button brand-primary brand-action">Explore the showcase <ArrowUpRight size={19} aria-hidden="true"/></a>
    <div className="anx-chips">{["Portfolio pages","Custom content","Responsive layouts"].map(item=><span key={item} className="ui-landing-chip">{item}</span>)}</div>
   </div>
   <figure className="anx-preview ui-landing-card" aria-label="Fictional portfolio layout illustration">
    <figcaption><span className="anx-window-dots" aria-hidden="true"><i/><i/><i/></span><span>Portfolio illustration</span><span className="anx-tag">Preview</span></figcaption>
    <div className="anx-demo"><div className="anx-demo-rail" aria-hidden="true"><Layers size={18}/><LayoutTemplate size={18}/><Code2 size={18}/><Globe size={18}/></div>
    <div className="anx-demo-paper"><span className="anx-tiny">EXAMPLE PORTFOLIO</span><div className="anx-demo-avatar" aria-hidden="true">A</div><b>Alex Morgan</b><span>Design-minded engineer</span><div className="anx-demo-art" aria-hidden="true"><div/><div/><div/></div><small>Selected work</small><div className="anx-lines"><i/><i/></div></div>
    <div className="anx-demo-review"><LayoutTemplate size={21}/><b>Page structure</b><span>Biography</span><span>Projects</span><span>Skills</span><div className="anx-demo-note"><Globe size={15}/> Ready to share when published.</div></div></div>
    <div className="anx-preview-caption">Concept illustration only; no customer profile data.</div>
   </figure></section>
   <section className="anx-section" id="protocol"><div className="anx-section-head"><span className="anx-eyebrow">Your design workflow</span><h2 className="brand-display">Build a living portfolio.</h2></div>
    <div className="anx-feature-grid">{features.map(({Icon,title,detail},i)=><article key={title} className="anx-feature ui-landing-card"><div className="anx-feature-top"><span className="anx-icon"><Icon size={24} aria-hidden="true"/></span><span className="anx-tiny">0{i+1}</span></div><h3>{title}</h3><p>{detail}</p></article>)}</div>
   </section>
   <section className="anx-callout ui-landing-card" id="mobile"><span className="anx-icon"><Smartphone size={28} aria-hidden="true"/></span><div><span className="anx-eyebrow">Companion app</span><h2 className="brand-display">Your story, wherever you work.</h2><p>The mobile project is part of the Lumen ecosystem. App-store availability is not announced yet.</p></div></section>
  </main>
  <footer className="anx-footer"><div className="anx-container"><div className="anx-brand"><BrandIcon/><BrandWordmark/></div><span>Part of Anithix</span><nav aria-label="Footer navigation"><a href="/privacy-policy">Privacy</a><a href="/terms-of-service">Terms</a><a href="https://anithix.com">Products <ArrowUpRight size={14} aria-hidden="true"/></a></nav></div></footer>
 </div>
}

"use client";
import { createContext, useContext, useEffect, useState, useRef, type ReactNode } from "react";
import { MotionConfig } from "framer-motion";
import { applyBrand, createBrandConsumer, type BrandProduct, type IconKey } from "@/lib/brand/brand-consumer.mjs";

const fallback: BrandProduct = {displayName: "Lumen", description: "Turn your work into a living portfolio.", iconKey: "layers", primaryColor: "#E7CAFF", accentColor: "#7EC8FF", headingFont: "jersey-15", motion: "standard"};
const BrandContext = createContext<BrandProduct>(fallback);
export function useBrand() { return useContext(BrandContext); }
export function BrandProvider({ children }: { children: ReactNode }) {
  const [brand, setBrand] = useState<BrandProduct>(fallback);
  const shellRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let storage: Storage | undefined;
    try { storage = window.localStorage; } catch { /* private browsing */ }
    const consumer = createBrandConsumer({productId: "lumen", fallback, storage});
    let active = true;
    if (process.env.NEXT_PUBLIC_ANITHIX_BRAND_ENABLED !== "1") return;
    setBrand(consumer.initial().product);
    const refresh = async () => { const result = await consumer.refresh(); if (active) setBrand(result.product); };
    void refresh();
    const timer = window.setInterval(refresh, 15*60*1000);
    return () => { active = false; window.clearInterval(timer); };
  }, []);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => { if (shellRef.current) applyBrand(shellRef.current, brand, {reducedMotion: mq.matches}); };
    update(); mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, [brand]);
  return <BrandContext.Provider value={brand}><MotionConfig reducedMotion={brand.motion === "reduced" ? "always" : "user"}><div className="brand-shell" ref={shellRef}>{children}</div></MotionConfig></BrandContext.Provider>;
}
const glyphs: Record<IconKey, ReactNode> = {
  atom: <><ellipse cx="12" cy="12" rx="4" ry="10"/><ellipse cx="12" cy="12" rx="4" ry="10" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="4" ry="10" transform="rotate(120 12 12)"/><circle cx="12" cy="12" r="1"/></>,
  orbit: <><circle cx="12" cy="12" r="5"/><ellipse cx="12" cy="12" rx="11" ry="4" transform="rotate(-38 12 12)"/></>,
  gravity: <><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="M12 3v5m9 4h-5m-4 9v-5m-9-4h5"/></>,
  layers: <><path d="m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5"/></>,
  vault: <><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="12" cy="12" r="4"/><path d="M12 8v8M8 12h8"/></>,
  gamepad: <><rect x="2" y="7" width="20" height="12" rx="5"/><path d="M6 13h6m-3-3v6m7-2h1m2-3h1"/></>,
  book: <path d="M12 5v16M3 3h5l4 2 4-2h5v16h-5l-4 2-4-2H3z"/>,
  file: <path d="M5 3h9l5 5v13H5zm9 0v6h5M8 13h8m-8 4h8"/>,
  spark: <path d="M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/>,
  glance: <><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></>,
};
export function BrandIcon() {const {iconKey, iconPng} = useBrand(); const [failedIcon, setFailedIcon] = useState<string | undefined>(); if (iconPng && failedIcon !== iconPng) return <span className="brand-badge" aria-hidden="true"><img src={iconPng} alt="" width={22} height={22} style={{objectFit:"contain", borderRadius: 4}} onError={()=>setFailedIcon(iconPng)} /></span>; return <span className="brand-badge" aria-hidden="true"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">{glyphs[iconKey]}</svg></span>}
export function BrandWordmark() {const {displayName} = useBrand(); return <span className="brand-wordmark">{displayName}</span>}

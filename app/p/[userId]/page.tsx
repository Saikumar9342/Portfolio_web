"use client";

import dynamic from "next/dynamic";
import { usePortfolio } from "@/hooks/usePortfolio";
import { useAnalytics } from "@/hooks/useAnalytics";
import { LoadingScreen } from "@/components/ui/LoadingScreen";
import { NotFoundScreen } from "@/components/ui/NotFoundScreen";
import { useParams } from "next/navigation";
import { PortfolioContent } from "@/components/portfolio/portfolio-content";

// Scope the approved appearance to the exact existing owner profile. This value
// already exists in the domain-routing fail-safe; it is not a credential.
const SAI_PORTFOLIO_UID = "W8ScjbrMSuXBaQm5IWCQ5E6bAsk2";
const SpatialArchive = dynamic(() => import("@/components/portfolio/spatial-archive").then(m => m.SpatialArchive), {ssr:false, loading:()=> <ArchiveLoading/>});
/* eslint-disable @next/next/no-img-element -- optimized local editorial WebP is intentionally eligible for immediate browser discovery. */
function ArchiveLoading(){return <main role="status" aria-live="polite" style={{background:"#f6f3eb",color:"#283826",minHeight:"100svh",padding:"clamp(20px,5vw,72px)",fontFamily:"Arial,Helvetica,sans-serif",display:"grid",alignContent:"center",gap:24}}><span style={{fontSize:13,letterSpacing:".08em",textTransform:"uppercase"}}>Sai Kumar / Selected work</span><div style={{display:"flex",flexWrap:"wrap",alignItems:"center",justifyContent:"space-between",gap:24}}><div style={{flex:"1 1 280px"}}><h1 style={{fontSize:"clamp(72px,10vw,144px)",lineHeight:".82",letterSpacing:"-.085em",fontWeight:700,margin:"0 0 24px"}}>Sai<br/>Kumar.</h1><p style={{fontSize:22,margin:"0 0 12px"}}>Software &amp; product engineer.</p><p style={{fontSize:13,margin:0}}>Preparing selected work and connecting the live portfolio.</p></div><div style={{flex:"1 1 280px",overflow:"hidden",borderRadius:8}}><img src="/spatial-archive/v18-art/orbis.webp" alt="Orbis original editorial concept artwork" fetchPriority="high" decoding="async" style={{display:"block",width:"100%",aspectRatio:"1.6",objectFit:"cover"}}/></div></div></main>}


export default function UserPortfolio() {
    const params = useParams();
    const userId = params?.userId as string | undefined;
    const { data, loading, notFound, resolvedUid, isResolving, fetchFromRoot, contentLoaded, projectsLoaded, contentFailed, projectsFailed } = usePortfolio(userId, userId === SAI_PORTFOLIO_UID);
    useAnalytics(resolvedUid, isResolving, notFound, fetchFromRoot);
    const effectiveUserId = resolvedUid || userId;
    const isSai = effectiveUserId === SAI_PORTFOLIO_UID;
    if (notFound) return <NotFoundScreen />;
    // Only the verified direct owner path can draw the curated editorial archive
    // before public records resolve. Never use initial placeholder project/profile
    // data as if it had arrived from the live portfolio manager.
    if (userId === SAI_PORTFOLIO_UID) return <SpatialArchive data={data} userId={SAI_PORTFOLIO_UID} projectsState={projectsFailed?"unavailable":(!isResolving&&projectsLoaded)?"ready":"loading"} profileState={contentFailed?"unavailable":(!isResolving&&contentLoaded)?"ready":"loading"}/>;
    if (loading) return isSai ? <ArchiveLoading/> : <LoadingScreen />;
    // Other tenant IDs, username routes, the Atom landing page, APIs, and all
    // existing dynamic project detail routes retain their original renderers.
    if(isSai) return <SpatialArchive data={data} userId={SAI_PORTFOLIO_UID}/>;
    return <PortfolioContent data={data} userId={effectiveUserId} />;
}

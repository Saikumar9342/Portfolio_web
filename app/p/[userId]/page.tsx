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
function ArchiveLoading(){return <main role="status" aria-live="polite" style={{background:"#101710",color:"#f5f2e7",position:"relative",isolation:"isolate",minHeight:"100svh",padding:"clamp(24px,6vw,100px)",fontFamily:"Arial,Helvetica,sans-serif",display:"grid",alignContent:"center",overflow:"hidden"}}><img src="/spatial-archive/v18-art/engineer.webp" alt="Original editorial concept artwork of an engineering workspace, not a personal photograph" fetchPriority="high" decoding="async" style={{position:"absolute",inset:"0 0 0 22%",width:"78%",height:"100%",objectFit:"cover",objectPosition:"70% center",zIndex:-2}}/><span aria-hidden="true" style={{position:"absolute",inset:0,zIndex:-1,background:"linear-gradient(90deg,#101710 0%,#101710bb 25%,#10171050 58%,transparent 90%),linear-gradient(0deg,#101710ae,transparent 35%)"}}/><span style={{fontSize:12,letterSpacing:".11em",textTransform:"uppercase",color:"#d0d7c1"}}>Independent &amp; professional work / 2027</span><h1 style={{fontSize:"clamp(80px,13.5vw,207px)",lineHeight:".74",letterSpacing:"-.095em",fontWeight:700,margin:"28px 0"}}>Sai<br/>Kumar<span style={{color:"#c89865"}}>.</span></h1><p style={{fontSize:"clamp(28px,4vw,59px)",lineHeight:".95",letterSpacing:"-.05em",margin:"0 0 18px"}}>Software &amp;<br/>product engineer.</p><p style={{fontSize:13,margin:0,color:"#d3dbca"}}>Preparing selected work and connecting the live portfolio.</p></main>}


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

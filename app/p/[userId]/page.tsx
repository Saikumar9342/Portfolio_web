"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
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
function ArchiveLoading(){return <main role="status" aria-live="polite" style={{background:"#efede5",color:"#283826",minHeight:"100svh",display:"grid",placeItems:"center",fontFamily:"Arial, Helvetica, sans-serif"}}><span style={{display:"flex",alignItems:"center",gap:10,letterSpacing:"-.025em",fontSize:16}}><span aria-hidden="true" style={{width:28,height:28,borderRadius:"50%",background:"#40573d",color:"white",display:"grid",placeItems:"center",fontSize:11,fontWeight:700}}>SK.</span>Preparing selected work…</span></main>}

export default function UserPortfolio() {
    const params = useParams();
    const userId = params?.userId as string | undefined;
    const { data, loading, notFound, resolvedUid, isResolving, fetchFromRoot } = usePortfolio(userId);
    useAnalytics(resolvedUid, isResolving, notFound, fetchFromRoot);
    const effectiveUserId = resolvedUid || userId;
    const isSai = effectiveUserId === SAI_PORTFOLIO_UID;
    const [classic, setClassic] = useState(false);
    useEffect(() => {
        const sync = () => {
            const query = new URLSearchParams(window.location.search);
            const legacyAnchor = ["#about", "#skills", "#contact", "#expertise", "#hero"].includes(window.location.hash);
            setClassic(query.get("view") === "profile" || legacyAnchor);
        };
        sync();
        window.addEventListener("hashchange", sync);
        window.addEventListener("popstate", sync);
        return () => { window.removeEventListener("hashchange", sync); window.removeEventListener("popstate", sync); };
    }, []);
    if (loading) return isSai && !classic ? <ArchiveLoading/> : <LoadingScreen />;
    if (notFound) return <NotFoundScreen />;
    // Other tenant IDs, username routes, the Atom landing page, APIs, and all
    // existing dynamic project detail routes retain their original renderers.
    if(isSai && !classic) return <SpatialArchive data={data} userId={SAI_PORTFOLIO_UID}/>;
    return <PortfolioContent data={data} userId={effectiveUserId} />;
}

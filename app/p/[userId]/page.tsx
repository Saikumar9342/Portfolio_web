"use client";

import dynamic from "next/dynamic";
import { usePortfolio } from "@/hooks/usePortfolio";
import { useAnalytics } from "@/hooks/useAnalytics";
import { LoadingScreen } from "@/components/ui/LoadingScreen";
import { NotFoundScreen } from "@/components/ui/NotFoundScreen";
import { useParams } from "next/navigation";
import { PortfolioContent } from "@/components/portfolio/portfolio-content";
import orbitStyles from "@/components/portfolio/orbit-archive.module.css";

// Scope the approved appearance to the exact existing owner profile. This value
// already exists in the domain-routing fail-safe; it is not a credential.
import { SAI_PORTFOLIO_UID } from "@/lib/sai-portfolio-routing";
const SpatialArchive = dynamic(() => import("@/components/portfolio/spatial-archive").then(m => m.SpatialArchive), {ssr:false, loading:()=> <ArchiveLoading/>});
/* eslint-disable @next/next/no-img-element -- optimized local editorial WebP is intentionally eligible for immediate browser discovery. */
function ArchiveLoading(){return <main className={orbitStyles.loading} role="status" aria-live="polite"><span className={orbitStyles.loadingLabel}>Selected work · Connecting portfolio</span><div className={orbitStyles.loadingArt}><img src="/spatial-archive/v18-art/orbis.webp" alt="Orbis original editorial concept artwork" fetchPriority="high" decoding="async"/><img src="/spatial-archive/v18-art/studio.webp" alt="Anithix Studio original editorial concept artwork" loading="lazy" decoding="async"/><img src="/spatial-archive/v18-art/atom.webp" alt="Atom original editorial concept artwork" loading="lazy" decoding="async"/></div><div className={orbitStyles.loadingDock}><strong>Sai Kumar.</strong><span>Software &amp; product engineer</span><span>Connecting selected work…</span></div></main>}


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

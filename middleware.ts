import { NextRequest, NextResponse } from "next/server";
import { validNonce,validProfile } from "@/lib/studio-preview/bridge.mjs";
import { normalizeDomainHost, verifiedMapping } from "@/lib/domain-policy.mjs";

const INTERNAL_PATH_PREFIXES = ["/_next", "/api", "/favicon", "/robots.txt", "/sitemap.xml", "/site.webmanifest"];
const PUBLIC_FILE = /\.[^/]+$/;

function shouldBypass(pathname: string): boolean {
    if (!pathname || pathname === "/") return false;
    if (PUBLIC_FILE.test(pathname)) return true;
    if (pathname.startsWith("/p/") || pathname.startsWith("/u/")) return true;
    return INTERNAL_PATH_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

async function resolveUserIdFromDomain(domain: string): Promise<string | null> {
    const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
    const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;

    if (!projectId || !apiKey || process.env.NEXT_PUBLIC_LUMEN_FIXTURE === "1") return null;

    const encodedDomain = encodeURIComponent(domain);
    const url =
        `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/domain_mappings/${encodedDomain}?key=${apiKey}`;

    const response = await fetch(url, { cache: "no-store", credentials:"omit", redirect:"error", signal:AbortSignal.timeout(2500) });
    if (!response.ok) return null;

    const json = await response.json();
    const fields = json?.fields ?? {};
    return verifiedMapping(fields);
}

export async function middleware(request: NextRequest) {
    const host = normalizeDomainHost(request.headers.get("host"));
    const pathname = request.nextUrl.pathname;

    if(pathname==="/studio-preview"){
        if(process.env.LUMEN_STUDIO_PREVIEW_ENABLED!=="1"||!validProfile(process.env.LUMEN_STUDIO_PREVIEW_PUBLIC_PROFILE)||Array.from(request.nextUrl.searchParams.keys()).length!==1||!validNonce(request.nextUrl.searchParams.get("nonce"))||(host!=="lumen.anithix.com"&&!(process.env.NEXT_PUBLIC_LUMEN_FIXTURE==="1"&&["localhost","127.0.0.1","[::1]"].includes(host))))return new NextResponse("Not found",{status:404});
        return NextResponse.next();
    }
    if (!host || shouldBypass(pathname)) {
        return NextResponse.next();
    }

    const primaryDomain = (process.env.NEXT_PUBLIC_PRIMARY_DOMAIN || "anithix.com")
        .trim()
        .toLowerCase();
    const localHosts = new Set(["localhost", "127.0.0.1", "[::1]"]);

    // 1. Redirect bare company domain to the Atom product subdomain.
    //    anithix.com is a separate company site — this app only owns atom.anithix.com.
    //    Once the company site is live, update NEXT_PUBLIC_COMPANY_URL and remove this redirect.
    const companyHosts = new Set([primaryDomain, `www.${primaryDomain}`]);
    if (companyHosts.has(host)) {
        const companyUrl = process.env.NEXT_PUBLIC_COMPANY_URL || `https://atom.${primaryDomain}`;
        return NextResponse.redirect(companyUrl, { status: 301 });
    }

    // 2. Allow the Atom product subdomain and localhost through.
    const isAtomHost = host === `atom.${primaryDomain}` || host === `lumen.${primaryDomain}` || host === process.env.LUMEN_PREVIEW_HOST || localHosts.has(host);
    if (isAtomHost) {
        return NextResponse.next();
    }

    // Preserve the pre-existing, explicitly routed portfolio before any untrusted claim lookup.
    let userId: string|null = null;
    if (process.env.NEXT_PUBLIC_LUMEN_FIXTURE !== "1" && (host === "saikumar.is-a.dev" || host === "www.saikumar.is-a.dev")) {
        userId = "W8ScjbrMSuXBaQm5IWCQ5E6bAsk2";
    } else {
        try { userId = await resolveUserIdFromDomain(host); } catch { /* unknown or unverified host */ }
    }

    if (userId) {
        const rewriteUrl = request.nextUrl.clone();
        rewriteUrl.pathname = `/p/${userId}${pathname === '/' ? '' : pathname}`;
        return NextResponse.rewrite(rewriteUrl);
    }

    return new NextResponse("Unknown portfolio host", {status:404});
}

export const config = {
    matcher: ["/:path*"],
};

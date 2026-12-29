import { NextResponse } from "next/server";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { LEGACY_CV, parseCloudinaryPublicPdf, authorizePublicPdf, loadPublicPdf } from "@/lib/public-resume-policy.mjs";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const PRIVATE_HEADERS={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"};
const fail=(status:number,error:string)=>NextResponse.json({ok:false,error},{status,headers:PRIVATE_HEADERS});
export async function GET(request: Request) {
    const params = new URL(request.url).searchParams;
    const url = params.get('url'), uid = params.get('uid');
    if (!url) return fail(400,'Missing public PDF URL');
    if (url === LEGACY_CV && !uid) return new NextResponse(null,{status:302,headers:{...PRIVATE_HEADERS,Location:LEGACY_CV}});
    if (!parseCloudinaryPublicPdf(url) || (uid && !/^[A-Za-z0-9_-]{1,128}$/.test(uid))) return fail(400,'Invalid public PDF URL');
    const clouds=(process.env.CLOUDINARY_PUBLIC_NAMES||'').split(',').map(x=>x.trim()).filter(x=>/^[a-z0-9_-]{1,64}$/i.test(x));
    if (!clouds.length) return fail(503,'Public PDF delivery not configured');
    try {
        // Public Firestore rules enforce publication. Never use Firebase Admin or Cloudinary private signing.
        const contact=uid?doc(db,'users',uid,'content','contact'):doc(db,'content','contact');
        const record=await getDoc(contact);
        const published=record.data()?.resumeUrl;
        const target=authorizePublicPdf(url,published,clouds);
        if (!target) return fail(404,'Published PDF not found');
        const content=await loadPublicPdf(target);
        if (!content) return fail(502,'Public PDF unavailable');
        return new NextResponse(Buffer.from(content),{status:200,headers:{...PRIVATE_HEADERS,'Content-Type':'application/pdf','Content-Disposition':`attachment; filename="${target.filename}"`}});
    } catch {return fail(404,'Published PDF not found');}
}

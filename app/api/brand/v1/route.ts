import { validateSnapshot, MAX_SNAPSHOT_CHARS } from "@/lib/brand/brand-consumer.mjs";
export const dynamic = "force-dynamic";
const failure = () => Response.json({error:"Published branding unavailable"},{status:503,headers:{"Cache-Control":"no-store"}});
// This endpoint only forwards the publicly published presentation manifest. No auth headers or cookies.
export async function GET() {
  if (process.env.ANITHIX_BRAND_ENABLED !== "1") return failure();
  try {
    const upstream = await fetch("https://anithix-studio.netlify.app/api/brand/v1", {credentials:"omit",redirect:"error",signal:AbortSignal.timeout(3500),next:{revalidate:900},headers:{Accept:"application/json"}});
    if (!upstream.ok || !upstream.headers.get("content-type")?.includes("application/json")) return failure();
    const body = await upstream.text();
    if (body.length > MAX_SNAPSHOT_CHARS) return failure();
    const snapshot = validateSnapshot(JSON.parse(body));
    const ids = Object.keys(snapshot.products);
    const allowed = ["atom","orbis","graviton","lumen","forge","univault","pulse"];
    if (ids.length !== allowed.length || ids.some(id => !allowed.includes(id))) return failure();
    return Response.json(snapshot,{headers:{"Cache-Control":"public,max-age=300,stale-if-error=86400"}});
  } catch { return failure(); }
}

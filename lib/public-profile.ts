import { doc, getDoc,getDocFromServer } from "firebase/firestore";
import { db } from "@/lib/firebase";
const VALID_ID = /^[A-Za-z0-9_-]{1,128}$/;
export async function resolvePublishedProfile(routeId: string,serverOnly=false): Promise<string | null> {
    if (!VALID_ID.test(routeId)) return null;
    const read=serverOnly?getDocFromServer:getDoc;
    try {
        const p = await read(doc(db, "public_profiles", routeId));
        if (p.exists() && p.data().published === true) return routeId;
    } catch { /* missing or private profile: try exact username mapping, never enumerate users */ }
    try {
        const map = await read(doc(db, "usernames", routeId));
        const uid = map.data()?.userId;
        if (typeof uid !== "string" || !VALID_ID.test(uid)) return null;
        const p = await read(doc(db, "public_profiles", uid));
        return p.exists() && p.data().published === true ? uid : null;
    } catch { return null; }
}

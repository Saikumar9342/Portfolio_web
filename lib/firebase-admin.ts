import { timingSafeEqual } from "node:crypto";
import admin from "firebase-admin";

const serviceAccount = {
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_ADMIN_CLIENT_EMAIL,
    privateKey: process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, "\n"),
};

if (process.env.NEXT_PUBLIC_LUMEN_FIXTURE !== "1" && !admin.apps.length) {
    try {
        if (serviceAccount.clientEmail && serviceAccount.privateKey) {
            admin.initializeApp({
                credential: admin.credential.cert(serviceAccount),
                projectId: serviceAccount.projectId
            });
        } else {
            // Missing envs is allowed in some local/build contexts.
        }
    } catch (e) {
        // Non-fatal for routes that do not require admin SDK.
    }
}


let db: admin.firestore.Firestore;
let messaging: admin.messaging.Messaging;

try {
    if (admin.apps.length > 0) {
        db = admin.firestore();
        messaging = admin.messaging();
    }
} catch (e) {
    // Non-fatal for routes that do not require admin SDK.
}

// @ts-ignore
export { admin, db, messaging };

export const verifyInternalSecret = (req: Request) => {
    const secret = process.env.INTERNAL_NOTIFY_SECRET;
    const providedSecret = req.headers.get("x-internal-secret");

    if (!secret || secret.length < 32 || !providedSecret) return false;
    const a=Buffer.from(secret), b=Buffer.from(providedSecret);
    return a.length === b.length && timingSafeEqual(a,b);
};

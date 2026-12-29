import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore, connectFirestoreEmulator } from "firebase/firestore";
import { getAuth, connectAuthEmulator } from "firebase/auth";
import { getStorage, connectStorageEmulator } from "firebase/storage";

// Explicit local fixture mode. Fixed demo project and loopback only; cannot use real credentials.
const fixture = process.env.NEXT_PUBLIC_LUMEN_FIXTURE === "1";
const firebaseConfig = fixture ? {
    apiKey: "local-emulator-only-not-a-provider-key",
    authDomain: "demo-lumen-isolated.firebaseapp.com",
    projectId: "demo-lumen-isolated",
    storageBucket: "demo-lumen-isolated.appspot.com",
    messagingSenderId: "000000000000",
    appId: "1:000000000000:web:0000000000000000000000",
} : {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};
const name = fixture ? "lumen-fixture" : "[DEFAULT]";
const existing=getApps().find(a=>a.name===name);
const app = existing || initializeApp(firebaseConfig,name);
const db = getFirestore(app);
const auth = getAuth(app);
const storage = getStorage(app);
if (fixture && !existing) {
    connectFirestoreEmulator(db,"127.0.0.1",8087);
    connectAuthEmulator(auth,"http://127.0.0.1:9097",{disableWarnings:true});
    connectStorageEmulator(storage,"127.0.0.1",9197);
}
export { app, db, auth, storage };

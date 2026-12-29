// Actual built Next app, fixed loopback and demo emulator rules. No real resumes or provider credentials.
const {spawn}=require('node:child_process');
const assert=require('node:assert/strict');
const {createRequire}=require('node:module');
const path=require('node:path');
const fs=require('node:fs');
if(process.env.FIRESTORE_EMULATOR_HOST!=='127.0.0.1:8087' || process.env.NEXT_PUBLIC_LUMEN_FIXTURE!=='1') throw Error('Fixture build and local emulator required');
const BASE='http://127.0.0.1:4318';
let server;
function startServer(){return spawn(process.execPath,['node_modules/next/dist/bin/next','start','--hostname','127.0.0.1','--port','4318'],{env:{...process.env,ANITHIX_BRAND_ENABLED:'1',LUMEN_ENABLE_BILLING:'0',LUMEN_ENABLE_INTERNAL_NOTIFY:'0',CLOUDINARY_PUBLIC_NAMES:'demo_cloud',NEXT_TELEMETRY_DISABLED:'1'},stdio:'ignore'});}
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
let checks=0;
const check=(cond,label)=>{assert.ok(cond,label);checks++;console.log('PASS '+label);};
const get=(path,options={})=>fetch(BASE+path,{redirect:'manual',signal:AbortSignal.timeout(10000),...options});
(async()=>{
 try{
    const tr=createRequire(path.join(process.env.LUMEN_EMULATOR_TOOLS,'package.json'));
    const {initializeTestEnvironment}=tr('@firebase/rules-unit-testing');const {doc,setDoc}=tr('firebase/firestore');
    const env=await initializeTestEnvironment({projectId:'demo-lumen-isolated',firestore:{host:'127.0.0.1',port:8087,rules:fs.readFileSync('firestore.rules','utf8')}});
    try {await env.withSecurityRulesDisabled(async c=>{const db=c.firestore();await setDoc(doc(db,'public_profiles','tenant-a'),{displayName:'Fictional updated',username:'alpha-test',published:true});await setDoc(doc(db,'public_profiles','tenant-b'),{displayName:'Fictional private',username:'beta-test',published:false});await setDoc(doc(db,'usernames','alpha-test'),{userId:'tenant-a'});await setDoc(doc(db,'users','tenant-a'),{fcmToken:'SYNTHETIC-NOT-A-REAL-TOKEN'});await setDoc(doc(db,'users','tenant-a','content','contact'),{resumeUrl:'https://res.cloudinary.com/demo_cloud/raw/upload/v123/public/fictional.pdf'});await setDoc(doc(db,'users','tenant-b','content','contact'),{resumeUrl:'private fixture'});});}finally{await env.cleanup();}
    server=startServer();
    let root;for(let i=0;i<60;i++){if(server.exitCode!==null)throw Error('Next stage server exited');try{root=await get('/');break;}catch{}await delay(1000);}
    check(root?.status===200,'Actual built Lumen root');
    check(root.headers.get('x-content-type-options')==='nosniff' && root.headers.get('content-security-policy')?.includes("frame-ancestors 'none'"),'Security headers active');
    let brand;for (let i=0;i<3;i++){brand=await get('/api/brand/v1');if(brand.status===200)break;await delay(1000);}
    console.log('Central manifest relay HTTP '+brand.status);
    if(brand.status===200){const snapshot=await brand.json();check(snapshot.schemaVersion===1&&snapshot.revision>=1&&snapshot.products.lumen.headingFont==='jersey-15','Live central brand relay via built app');check(Object.keys(snapshot.products).sort().join(',')==='atom,forge,graviton,lumen,orbis,pulse,univault','Only public product IDs returned');}
    else{const fallback=await brand.json();check(brand.status===503 && fallback.error==='Published branding unavailable' && brand.headers.get('cache-control')==='no-store','Brand relay fail-closed on upstream failure; no stale/private data');}
    const fonts=fs.readdirSync('.next/static/media').filter(x=>x.endsWith('.ttf'));const jersey=fonts.find(x=>fs.statSync(path.join('.next/static/media',x)).size===104236);
    check(jersey && (await get('/_next/static/media/'+jersey)).status===200,'Bundled local Jersey font loaded');
    const legacy=await get('/api/resume?url='+encodeURIComponent('/Saikumar.p_FrontendDeveloper.pdf'));
    check(legacy.status===302 && legacy.headers.get('location')==='/Saikumar.p_FrontendDeveloper.pdf','Legacy owner CV route preserved without accessing the file');
    const encoded=x=>encodeURIComponent(x);
    check((await get('/api/resume?url='+encoded('https://res.cloudinary.com.evil.invalid/demo/raw/upload/v123/test.pdf'))).status===400,'Malicious host rejected on actual route');
    check((await get('/api/resume?url='+encoded('https://res.cloudinary.com/demo_cloud/raw/upload/v123/public/not-published.pdf')+'&uid=tenant-a')).status===404,'Unpublished URL denied by exact public-record verification');
    check((await get('/api/resume?url='+encoded('https://res.cloudinary.com/demo_cloud/raw/upload/v123/public/not-published.pdf')+'&uid=tenant-b')).status===404,'Private tenant resume request denied');
    check((await get('/api/seed')).status===404,'Seed endpoint unavailable');
    check((await get('/api/notify',{method:'POST',body:'{}'})).status===503,'Internal notifications unavailable');
    check((await get('/api/billing/verify',{method:'POST',body:'{}'})).status===503,'Billing unavailable');
    const profile=await get('/p/tenant-a');const html=await profile.text();
    check(profile.status===200 && html.includes('Fictional updated | Portfolio'),'Actual synthetic public portfolio resolves from projection');
    check(!html.includes('SYNTHETIC-NOT-A-REAL-TOKEN'),'Private account marker absent in public HTML');
    const byName=await get('/u/alpha-test');const usernameHtml=await byName.text();
    check(byName.status===200 && usernameHtml.includes('Fictional updated | Portfolio'),'Actual synthetic username portfolio route resolves');
    console.log(`PASS ${checks}/${checks} live fixture HTTP checks`);
 }finally{server?.kill('SIGTERM');await delay(300);}
})().catch(e=>{console.error(e.message);server?.kill('SIGTERM');process.exitCode=1});

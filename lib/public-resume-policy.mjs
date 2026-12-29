// Strict public delivery only. No Cloudinary Admin API, signed URL generation or third-party credentials.
export const LEGACY_CV = '/Saikumar.p_FrontendDeveloper.pdf';
export const MAX_PDF_BYTES = 10 * 1024 * 1024;
export function parseCloudinaryPublicPdf(value) {
    if (typeof value !== 'string' || value.length > 2048 || /[\\\u0000-\u001f\u007f]/.test(value)) return null;
    try {
        const u = new URL(value);
        if (u.protocol !== 'https:' || u.hostname !== 'res.cloudinary.com' || u.port || u.username || u.password || u.search || u.hash) return null;
        const parts = u.pathname.split('/').slice(1);
        if (parts.length < 5 || parts.length > 22 || !/^[a-z0-9_-]{1,64}$/i.test(parts[0]) || !['raw','image'].includes(parts[1]) || parts[2] !== 'upload' || !/^v\d{1,20}$/.test(parts[3])) return null;
        const names = parts.slice(4).map(x => decodeURIComponent(x));
        if (names.some(x => !/^[A-Za-z0-9_. -]{1,160}$/.test(x) || x === '.' || x === '..') || !/\.pdf$/i.test(names.at(-1))) return null;
        // URL parser may normalize traversal; refuse noncanonical paths and encoded separator/traversal attempts.
        if (/(?:^|\/)(?:\.{1,2}|%2e(?:%2e)?)(?:\/|$)|%2f|%5c|%00/i.test(value)) return null;
        return {url:u.href, cloud:parts[0], filename:names.at(-1).replace(/[^A-Za-z0-9_.-]/g,'_')};
    } catch { return null; }
}
export function safeResumeLink(value, uid) {
    if (!value || typeof value !== 'string') return '';
    if (value === LEGACY_CV) return uid ? '' : LEGACY_CV;
    const parsed = parseCloudinaryPublicPdf(value);
    if (parsed) return '/api/resume?'+new URLSearchParams({url:parsed.url,...(uid?{uid}:{})});
    // External published links remain direct, never sent through this privileged server.
    try { const u = new URL(value); return u.protocol === 'https:' && !u.username && !u.password && !u.port && u.hostname !== 'res.cloudinary.com' ? u.href : ''; } catch { return ''; }
}
export function authorizePublicPdf(value,publishedUrl,allowedClouds) {
    const requested=parseCloudinaryPublicPdf(value), published=parseCloudinaryPublicPdf(publishedUrl);
    return requested && published && requested.url===published.url && allowedClouds.includes(requested.cloud) ? requested : null;
}
export async function loadPublicPdf(target, fetcher=fetch) {
    let response;
    try {response=await fetcher(target.url,{cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(5000),headers:{Accept:'application/pdf'}});}catch{return null;}
    if(!response.ok || !['application/pdf','application/octet-stream'].includes((response.headers.get('content-type')||'').split(';')[0].trim().toLowerCase()))return null;
    const length=Number(response.headers.get('content-length')||0);if(!Number.isFinite(length)||length<0||length>MAX_PDF_BYTES)return null;
    const reader=response.body?.getReader();if(!reader)return null;
    const chunks=[];let size=0;
    try {while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>MAX_PDF_BYTES){await reader.cancel();return null;}chunks.push(value);}}catch{return null;}
    const result=new Uint8Array(size);let offset=0;for(const chunk of chunks){result.set(chunk,offset);offset+=chunk.length;}
    return size>=5 && new TextDecoder().decode(result.slice(0,5))==='%PDF-' ? result : null;
}

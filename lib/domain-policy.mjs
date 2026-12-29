export function normalizeDomainHost(value) {
    if (typeof value!=='string' || value.length>260 || /[\s\\/@#?]/.test(value)) return '';
    try {const u=new URL('http://'+value);const host=u.hostname.toLowerCase();if(host==='localhost'||host==='127.0.0.1'||host==='[::1]')return host;return /^[a-z0-9](?:[a-z0-9.-]{0,251}[a-z0-9])?$/.test(host)&&host.includes('.')&&host.split('.').every(s=>s.length>0&&s.length<=63&&!s.startsWith('-')&&!s.endsWith('-'))?host:'';}catch{return '';}
}
export function verifiedMapping(fields){
    const uid=fields?.userId?.stringValue;
    return fields?.active?.booleanValue===true&&fields?.verified?.booleanValue===true&&typeof uid==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(uid)?uid:null;
}

import {notFound} from 'next/navigation';
import {validNonce,validProfile} from '@/lib/studio-preview/bridge.mjs';
import {Preview} from './preview';
export const dynamic='force-dynamic';
export const metadata={title:'Lumen · Studio preview',robots:{index:false,follow:false}};
export default function Page({searchParams}:{searchParams:Record<string,string|string[]|undefined>}){
 const nonce=searchParams.nonce,profile=process.env.LUMEN_STUDIO_PREVIEW_PUBLIC_PROFILE;
 if(process.env.LUMEN_STUDIO_PREVIEW_ENABLED!=='1'||Object.keys(searchParams).length!==1||!validNonce(nonce)||!validProfile(profile))notFound();
 return <Preview nonce={nonce} profile={profile}/>;
}

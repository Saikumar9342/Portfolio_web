export const STUDIO_ORIGIN:'https://studio.anithix.com';
export type Config=Partial<{density:'compact'|'comfortable'|'spacious';radius:'square'|'soft'|'rounded';motion:'standard'|'reduced'}>;
export const SUPPORTED:Readonly<Record<keyof Config, readonly string[]>>;
export function validNonce(x:unknown):x is string;
export function validProfile(x:unknown):x is string;
export function ready(nonce:string):object;
export function disconnected(nonce:string):object;
export function applied(nonce:string,requestId:number):object;
export function parseConfig(event:Pick<MessageEvent,'origin'|'source'|'data'>,parent:Window|null,nonce:string,lastRequest:number):{requestId:number;mode:'draft'|'published';config:Config}|null;

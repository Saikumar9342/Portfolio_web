export const LEGACY_CV: string;
export const MAX_PDF_BYTES: number;
export type PublicPdf = {url:string;cloud:string;filename:string};
export function parseCloudinaryPublicPdf(value:unknown):PublicPdf|null;
export function safeResumeLink(value:unknown,uid?:string):string;
export function authorizePublicPdf(value:unknown,publishedUrl:unknown,allowedClouds:string[]):PublicPdf|null;
export function loadPublicPdf(target:PublicPdf,fetcher?:typeof fetch):Promise<Uint8Array|null>;

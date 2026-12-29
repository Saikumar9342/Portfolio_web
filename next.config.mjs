if (process.env.LUMEN_DEPLOYMENT === "production") {
    if (process.env.NEXT_PUBLIC_LUMEN_FIXTURE === "1") throw new Error("Fixture builds cannot be deployed as production");
    if (!process.env.NEXT_PUBLIC_FIREBASE_API_KEY || !process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID) throw new Error("Verified Firebase configuration required");
}
const imageHosts = [...new Set(["res.cloudinary.com","firebasestorage.googleapis.com","storage.googleapis.com", ...(process.env.LUMEN_PUBLIC_IMAGE_HOSTS || "").split(",").map(x=>x.trim()).filter(x=>/^[a-z0-9.-]+$/i.test(x)&&x.includes('.')&&!x.includes('*'))])];
/** @type {import('next').NextConfig} */
const nextConfig = {
    reactStrictMode: true,
    async headers() {return [{source:"/:path*",headers:[
        {key:"X-Content-Type-Options",value:"nosniff"},
        {key:"Referrer-Policy",value:"strict-origin-when-cross-origin"},
        {key:"Content-Security-Policy",value:"frame-ancestors 'none'; object-src 'none'; base-uri 'self'"},
        {key:"Permissions-Policy",value:"camera=(), microphone=(), geolocation=()"},
    ]},...(process.env.LUMEN_STUDIO_PREVIEW_ENABLED==="1"?[{source:"/studio-preview",headers:[{key:"Content-Security-Policy",value:"frame-ancestors https://studio.anithix.com; object-src 'none'; base-uri 'self'; form-action 'none'"},{key:"Cache-Control",value:"private, no-store"}]}]:[])];},
    images: {
        remotePatterns: imageHosts.map(hostname=>({protocol:"https",hostname})),

    },
    webpack: (config, { dev }) => {
        // Avoid intermittent ENOENT issues on local webpack pack cache files.
        // Keep production unchanged.
        if (dev) {
            config.cache = { type: "memory" };
        }
        return config;
    },
};

export default nextConfig;

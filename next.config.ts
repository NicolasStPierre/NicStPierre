import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Les images TMDB sont déjà servies en plusieurs tailles par leur CDN (w185, w500, w780) :
  // le navigateur les charge directement, sans passer par l'optimiseur de Next.
  images: { unoptimized: true },
};

export default nextConfig;

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Posters are the only pictures, so three sizes cover every screen
    deviceSizes: [640],
    imageSizes: [192, 384],
    // TMDB image paths never change content, so keep resized copies for a month
    minimumCacheTTL: 2678400,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'image.tmdb.org',
        pathname: '/t/p/**',
      },
    ],
  },
};

export default nextConfig;

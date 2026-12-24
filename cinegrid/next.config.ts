import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Poster thumbnails are read by the ASCII renderer at these two sizes only
    deviceSizes: [640],
    imageSizes: [96, 256],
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

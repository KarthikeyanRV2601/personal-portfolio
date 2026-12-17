import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  redirects: () => [
    { source: "/preview", destination: "/", permanent: false },
  ],
};

export default nextConfig;

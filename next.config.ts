import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Les images générées sont renvoyées en data URL : on relève la limite des corps de requête.
  experimental: { serverActions: { bodySizeLimit: "20mb" } },
};

export default nextConfig;

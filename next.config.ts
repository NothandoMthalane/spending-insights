import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Stop `next dev` from writing generated notes into project files.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
};

export default nextConfig;

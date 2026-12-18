import type { NextConfig } from "next";

// No CSP yet: Next's inline scripts need per-request nonces, which is its own piece of work.
export const SECURITY_HEADERS = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
];

const nextConfig: NextConfig = {
  // A self-contained server that the Docker image can copy without node_modules.
  output: "standalone",
  async headers() {
    return [{ source: "/:path*", headers: SECURITY_HEADERS }];
  },
  // Stop `next dev` from writing generated notes into project files.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
};

export default nextConfig;

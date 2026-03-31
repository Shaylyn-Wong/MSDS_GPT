import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["www.cputx.com"],
  serverExternalPackages: ["puppeteer", "pdf-parse"],
};

export default nextConfig;

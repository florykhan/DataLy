import type { NextConfig } from "next";

import path from "path";

const nextConfig: NextConfig = {
  outputFileTracingRoot: path.join(__dirname),
  // FastAPI proxy in dev — configure rewrites when connecting backend:
  // async rewrites() {
  //   return [{ source: "/api/:path*", destination: `${process.env.API_URL}/api/:path*` }];
  // },
};

export default nextConfig;

import type { NextConfig } from "next";
const config: NextConfig = {
  trailingSlash: false,
  poweredByHeader: false,
  images: { unoptimized: true },
  serverExternalPackages: ["better-auth", "nodemailer"],
  async headers() {
    return [
      {
        source: "/api/:path*",
        headers: [
          { key: "Cache-Control", value: "no-store" },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      },
    ];
  },
};
export default config;

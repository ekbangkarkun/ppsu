import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  allowedDevOrigins: [
    '21.0.8.7',
    'http://21.0.8.7:81',
    'http://21.0.8.7:3000',
    '21.0.19.105',
    'http://21.0.19.105:81',
    'http://21.0.19.105:3000',
    'http://localhost:81',
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'http://0.0.0.0:3000',
  ],
};

export default nextConfig;

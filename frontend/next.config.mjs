import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Fully static site: every page is rendered at build time from the content API.
  output: 'export',
  trailingSlash: true,
  // Cloudinary does the resizing (see lib/img.ts); Next's optimiser needs a server.
  images: { unoptimized: true },
  reactStrictMode: true,
  poweredByHeader: false,
  // Pin the project root (another lockfile exists higher up the tree).
  turbopack: { root },
};

export default nextConfig;

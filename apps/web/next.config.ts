import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { NextConfig } from 'next';

const projectRoot =
  typeof __dirname !== 'undefined' ? __dirname : path.dirname(fileURLToPath(import.meta.url));

const sharedSource = path.resolve(projectRoot, '../../packages/shared/src/index.ts');

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@petfinder/shared'],
  images: {
    remotePatterns: [
      { protocol: 'http', hostname: 'localhost' },
      { protocol: 'http', hostname: '127.0.0.1' },
      { protocol: 'http', hostname: '**' },
      { protocol: 'https', hostname: 'localhost' },
      { protocol: 'https', hostname: '127.0.0.1' },
      { protocol: 'https', hostname: '**' },
    ],
  },
  webpack(config) {
    config.resolve = config.resolve ?? {};
    config.resolve.alias = {
      ...(config.resolve.alias ?? {}),
      '@petfinder/shared': sharedSource,
    };
    return config;
  },
};

export default nextConfig;

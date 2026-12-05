import fs from 'node:fs';
import path from 'node:path';
import type { NextConfig } from 'next';

function loadRootPublicEnv(): Record<string, string> {
  const envPath = path.resolve(__dirname, '../../.env');
  const out: Record<string, string> = {};
  if (!fs.existsSync(envPath)) return out;
  for (const rawLine of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    if (!key.startsWith('NEXT_PUBLIC_')) continue;
    let val = line.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      out[key] = val;
    }
  }
  return out;
}

const rootPublicEnv = loadRootPublicEnv();

const nextConfig: NextConfig = {
  transpilePackages: ['@marinex/shared'],
  reactStrictMode: true,
  ...(process.env.NEXT_DIST_DIR ? { distDir: process.env.NEXT_DIST_DIR } : {}),
  env: rootPublicEnv,
};

export default nextConfig;

import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, devices } from '@playwright/test';

function loadRootEnv(): Record<string, string> {
  const envPath = path.resolve(__dirname, '.env');
  const out: Record<string, string> = {};
  if (!fs.existsSync(envPath)) return out;
  for (const rawLine of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    out[key] = val;
  }
  return out;
}

const fileEnv = loadRootEnv();
const webPort = process.env.E2E_WEB_PORT ?? '3000';
const apiPort = process.env.E2E_API_PORT ?? '4000';
const systemChromium = '/usr/bin/chromium';
const executablePath =
  process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ??
  (fs.existsSync(systemChromium) ? systemChromium : undefined);

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  timeout: 60_000,
  reporter: [['list']],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? `http://localhost:${webPort}`,
    trace: 'on-first-retry',
    launchOptions: {
      ...(executablePath ? { executablePath } : {}),
      args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'],
      env: {
        ...process.env,
        HOME: '/tmp/pw-home',
        XDG_CONFIG_HOME: '/tmp/xdg-cfg',
        XDG_CACHE_HOME: '/tmp/xdg-cache',
      },
    },
  },
  webServer: [
    {
      command: 'node apps/api/dist/main.js',
      url: `http://localhost:${apiPort}/api/v1/health`,
      reuseExistingServer: !process.env.CI,
      timeout: 30_000,
      env: {
        ...fileEnv,
        ...process.env,
        THROTTLE_LIMIT: '1000',
        AUTH_THROTTLE_LIMIT: '1000',
        API_PORT: apiPort,
        CORS_ORIGIN: `http://localhost:${webPort}`,
      },
    },
    {
      command: `pnpm --filter @marinex/web exec next start -p ${webPort}`,
      url: `http://localhost:${webPort}`,
      reuseExistingServer: !process.env.CI,
      timeout: 30_000,
      env: {
        ...fileEnv,
        ...process.env,
        NEXT_PUBLIC_API_URL: `http://localhost:${apiPort}/api/v1`,
        NEXT_PUBLIC_SHOW_DEMO_BANNER: 'true',
      },
    },
  ],
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
      },
    },
  ],
});

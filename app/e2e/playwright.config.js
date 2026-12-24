const fs = require('fs');
const path = require('path');
const { defineConfig } = require('@playwright/test');

const systemChrome = '/usr/bin/google-chrome';
const useSystemChrome = fs.existsSync(systemChrome);
const e2eDbPath = path.join('/tmp', 'e2e-shopping.db');
const e2eUploadsDir = path.join('/tmp', 'e2e-shopping-uploads');

module.exports = defineConfig({
  testDir: './tests',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 30000,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:3001',
    headless: true,
    launchOptions: useSystemChrome
      ? {
          executablePath: systemChrome,
          args: ['--no-sandbox', '--disable-dev-shm-usage'],
        }
      : {},
    trace: 'off',
  },
  webServer: {
    command: `rm -f "${e2eDbPath}" && rm -rf "${e2eUploadsDir}" && node ../backend/src/server.js`,
    url: 'http://127.0.0.1:3001/api/health',
    reuseExistingServer: false,
    timeout: 20000,
    env: {
      PORT: '3001',
      DB_PATH: e2eDbPath,
      UPLOADS_DIR: e2eUploadsDir,
      JWT_SECRET: 'e2e-test-secret-2026',
    },
  },
});

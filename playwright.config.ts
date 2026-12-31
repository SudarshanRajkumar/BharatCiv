import { defineConfig, devices } from '@playwright/test'
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  use: { baseURL: 'http://127.0.0.1:3080', trace: 'retain-on-failure' },
  webServer: { command: 'npm run start -- -l 3080', port: 3080, reuseExistingServer: false },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile-2d', use: { ...devices['Pixel 7'], launchOptions: { args: ['--disable-webgl'] } } },
  ],
})

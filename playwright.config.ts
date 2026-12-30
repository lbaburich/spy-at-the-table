import { defineConfig, devices } from '@playwright/test';

// Not Vite's usual port, and --bypass-lock allows a second server, so the tests run while the app is
// open and never talk to it.
const PORT = 5183;
const url = `http://localhost:${String(PORT)}`;

export default defineConfig({
  testDir: 'e2e',
  forbidOnly: true,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { baseURL: url },
  projects: [
    {
      name: 'phone',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true,
      },
    },
    {
      name: 'pc',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
    },
  ],
  webServer: {
    command: `npm run dev -- --port ${String(PORT)} --strictPort --bypass-lock`,
    url,
  },
});

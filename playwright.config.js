// Playwright 設定：兩種測試模式（見 docs/實作計畫.md 階段 0）
// - inject：一般 Chromium，直接把 app/ 的腳本注入測試頁。快，測分析與頁面操作。
// - extension：以擴充功能模式載入 app/，測 manifest、背景腳本、自動套用、儲存區。
const { defineConfig } = require('@playwright/test');

const PORT = 4173;

module.exports = defineConfig({
  testDir: './tests',
  fullyParallel: true,
  reporter: [['list'], ['html', { open: 'never' }]], // UI-07、UI-08 的灰階截圖附在 HTML 報告
  timeout: 30_000,
  use: {
    baseURL: `http://localhost:${PORT}`,
    viewport: { width: 1440, height: 900 }, // 與設計稿相同
    trace: 'retain-on-failure',
  },
  webServer: {
    command: `node tests/server.js ${PORT}`,
    url: `http://localhost:${PORT}/`,
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    { name: 'inject', testMatch: 'inject/**/*.spec.js', use: { browserName: 'chromium' } },
    // 擴充功能需要 persistent context，啟動方式寫在 tests/fixtures.js，這裡只分組
    { name: 'extension', testMatch: 'extension/**/*.spec.js', workers: 1 },
  ],
});

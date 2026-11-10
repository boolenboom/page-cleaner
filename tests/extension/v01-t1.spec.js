// 階段 0 驗收：以擴充功能模式載入 app/，在 T1 上測 manifest、開關面板、儲存與自動套用規則、
// 動態內容重新套用、不發出網路請求。
// 快捷鍵 Alt+Shift+D 是瀏覽器層級的指令，Playwright 送出的按鍵不會觸發，只檢查設定值；
// 實際按鍵（AC-01）與點擊工具列圖示仍需手動測試。
const { extTest: test, expect, toggleExtPanel, storage, t, panelButton, isDisplayed } = require('../fixtures');

const KEY = 'dc:localhost';

test.beforeEach(async ({ serviceWorker }) => {
  await storage.clear(serviceWorker);
});

test('manifest：版本、權限、快捷鍵、自動套用腳本 (FR-01、NFR-08)', async ({ serviceWorker }) => {
  const m = await serviceWorker.evaluate(() => chrome.runtime.getManifest());
  expect(m.manifest_version).toBe(3);
  expect(m.permissions.sort()).toEqual(['activeTab', 'scripting', 'storage']);
  expect(m.host_permissions).toEqual(['<all_urls>']);
  expect(m.content_scripts[0].js).toEqual(['lib.js', 'apply.js']);
  const cmds = await serviceWorker.evaluate(() => chrome.commands.getAll());
  expect(cmds.find((c) => c.name === '_execute_action').shortcut).toBe('Alt+Shift+D');
});

test('開關面板兩次：第一次出現、第二次消失，頁面上只有一個面板 (FR-01)', async ({ page, serviceWorker }) => {
  await page.goto('/t1-news.html');
  const host = page.locator('#dc-host');
  await toggleExtPanel(serviceWorker, page);
  await expect(host).toHaveCount(1);
  await expect(page.locator('#dc-host .panel')).toBeVisible();
  await toggleExtPanel(serviceWorker, page);
  await expect(host).toHaveCount(1);
  expect(await host.evaluate((el) => el.style.display)).toBe('none');
});

test('儲存網站規則後重新載入自動套用，清除後不再套用 (FR-17、FR-18、FR-20)', async ({ page, serviceWorker }) => {
  await page.goto('/t1-news.html');
  await toggleExtPanel(serviceWorker, page);
  await panelButton(page, 'page').click();
  // v0.1 樹狀圖：右側欄那一列顯示 aside.sidebar
  await page.locator('#dc-host .node').filter({ hasText: '.sidebar' }).first().click();
  await panelButton(page, 'hide').click();
  expect(await isDisplayed(t(page, 'sidebar'))).toBe(false);

  await panelButton(page, 'save').click();
  await expect.poll(() => storage.get(serviceWorker, KEY)).toHaveLength(1);
  const [rule] = await storage.get(serviceWorker, KEY);
  expect(rule.action).toBe('hide');

  // 再存一次不重複
  await panelButton(page, 'save').click();
  await expect(page.locator('#dc-host .status')).toContainText('共有 1 條規則');

  // 重新載入，不開面板：apply.js 自動套用
  await page.reload();
  await expect(t(page, 'sidebar')).toHaveAttribute('data-dc-hidden', '');
  expect(await isDisplayed(t(page, 'sidebar'))).toBe(false);
  await expect(page.locator('#dc-host')).toHaveCount(0);

  // 清除規則
  await toggleExtPanel(serviceWorker, page);
  await panelButton(page, 'clear').click();
  await expect.poll(() => storage.get(serviceWorker, KEY)).toBeUndefined();
  await page.reload();
  expect(await isDisplayed(t(page, 'sidebar'))).toBe(true);
});

test('動態插入的內容會被規則重新套用 (FR-18，T4)', async ({ page, serviceWorker }) => {
  await storage.set(serviceWorker, { [KEY]: [{ sel: '[data-t="dyn-ad"]', action: 'hide' }] });
  await page.goto('/t4-dynamic.html?adEvery=0');
  const ads = page.locator('[data-t="dyn-ad"]');
  await expect(ads.first()).toHaveAttribute('data-dc-hidden', '');
  await page.evaluate(() => window.__t4.insertAd());
  await expect(ads).toHaveCount(2);
  // 400ms 防抖後重新套用，應在 1 秒內隱藏
  await expect(ads.nth(1)).toHaveAttribute('data-dc-hidden', '', { timeout: 1000 });
});

test('擴充功能不發出任何網路請求 (NFR-07)', async ({ context, page, serviceWorker }) => {
  const requests = [];
  context.on('request', (r) => requests.push(r.url()));
  serviceWorker.on('request', (r) => requests.push(r.url()));

  await page.goto('/t1-news.html');
  await toggleExtPanel(serviceWorker, page);
  await panelButton(page, 'page').click();
  await page.locator('#dc-host .node').filter({ hasText: '.sidebar' }).first().click();
  await panelButton(page, 'hide').click();
  await panelButton(page, 'stretch').click();
  await panelButton(page, 'save').click();
  await expect.poll(() => storage.get(serviceWorker, KEY)).toHaveLength(2);
  await page.reload();
  await toggleExtPanel(serviceWorker, page);
  await panelButton(page, 'clear').click();

  const outside = requests.filter((u) => !u.startsWith('http://localhost:4173/'));
  expect(outside).toEqual([]);
});

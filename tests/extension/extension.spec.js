// 以擴充功能模式載入 app/，在 T1 上測 manifest、開關面板、儲存與自動套用規則、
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
  await page.locator('#dc-host .item').filter({ hasText: '熱門新聞（3 則連結）' }).locator('button[data-a="eye"]').click();
  expect(await isDisplayed(t(page, 'popular'))).toBe(false);

  await panelButton(page, 'save').click();
  await expect.poll(() => storage.get(serviceWorker, KEY)).toHaveLength(1);
  const [rule] = await storage.get(serviceWorker, KEY);
  expect(rule.action).toBe('hide');

  // 再存一次不重複
  await panelButton(page, 'save').click();
  await expect(page.locator('#dc-host .status')).toContainText('共有 1 條規則');

  // 重新載入，不開面板：apply.js 自動套用
  await page.reload();
  await expect(t(page, 'popular')).toHaveAttribute('data-dc-hidden', '');
  expect(await isDisplayed(t(page, 'popular'))).toBe(false);
  await expect(page.locator('#dc-host')).toHaveCount(0);

  // 開面板：被規則隱藏的區塊標示「規則」(UI-08)
  await toggleExtPanel(serviceWorker, page);
  await expect(page.locator('#dc-host .item').filter({ hasText: '熱門新聞（3 則連結）' }).locator('.chip')).toHaveText('規則');
  await expect(page.locator('#dc-host .tab .count')).toHaveText('1');

  // 清除規則（UI-11 二次確認）
  page.once('dialog', (d) => d.accept());
  await page.locator('#dc-host [data-tab="rules"]').click();
  await panelButton(page, 'clear').click();
  await expect.poll(() => storage.get(serviceWorker, KEY)).toBeUndefined();
  await page.reload();
  expect(await isDisplayed(t(page, 'popular'))).toBe(true);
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
  const item = (name) => page.locator('#dc-host .item').filter({ hasText: name });
  await item('側欄廣告 300×250').locator('button[data-a="eye"]').click();
  await item('文章｜').locator('.r').click();
  await item('文章｜').locator('button[data-a="stretch"]').click();
  await panelButton(page, 'save').click();
  await expect.poll(() => storage.get(serviceWorker, KEY)).toHaveLength(2);
  await page.reload();
  await toggleExtPanel(serviceWorker, page);
  page.once('dialog', (d) => d.accept());
  await page.locator('#dc-host [data-tab="rules"]').click();
  await panelButton(page, 'clear').click();
  await expect.poll(() => storage.get(serviceWorker, KEY)).toBeUndefined();

  const outside = requests.filter((u) => !u.startsWith('http://localhost:4173/'));
  expect(outside).toEqual([]);
});

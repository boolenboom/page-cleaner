// 以擴充功能模式載入 app/，在 T1 上測 manifest、開關面板、儲存與自動套用規則、
// 動態內容重新套用、不發出網路請求，以及規則在載入後生效的時間（AC-22、AC-23、NFR-02）。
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
  // 依類別與依欄位規則要先分析，所以分析腳本也是 content script（NFR-08）
  expect(m.content_scripts[0].js).toEqual(['lib.js', 'Readability.js', 'analyze.js', 'apply.js']);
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
  await expect.poll(async () => ((await storage.get(serviceWorker, KEY)) || { rules: [] }).rules.length).toBe(1);
  const { version, rules: [rule] } = await storage.get(serviceWorker, KEY);
  expect(version).toBe(2);
  expect(rule).toMatchObject({ action: 'hide', target: { kind: 'block', name: '熱門新聞（3 則連結）' } });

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

  // 清除規則（UI-11 面板內二次確認）：本頁效果立即還原
  await page.locator('#dc-host [data-tab="rules"]').click();
  await panelButton(page, 'clear').click();
  await panelButton(page, 'clear-confirm').click();
  await expect.poll(() => storage.get(serviceWorker, KEY)).toBeUndefined();
  expect(await isDisplayed(t(page, 'popular'))).toBe(true);
  await page.reload();
  expect(await isDisplayed(t(page, 'popular'))).toBe(true);
});

test('動態插入的內容會被 v0.1 規則（遷移為依區塊規則）重新套用 (FR-18，T4)', async ({ page, serviceWorker }) => {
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
  await expect.poll(async () => ((await storage.get(serviceWorker, KEY)) || { rules: [] }).rules.length).toBe(2);
  await page.reload();
  await toggleExtPanel(serviceWorker, page);
  await page.locator('#dc-host [data-tab="rules"]').click();
  await panelButton(page, 'clear').click();
  await panelButton(page, 'clear-confirm').click();
  await expect.poll(() => storage.get(serviceWorker, KEY)).toBeUndefined();

  const outside = requests.filter((u) => !u.startsWith('http://localhost:4173/'));
  expect(outside).toEqual([]);
});

// ---------- 規則生效時間（AC-22、AC-23、NFR-02） ----------
const RIGHT = { kind: 'column', role: 'side', side: 'right', section: null, name: '右側欄', width: 300, sels: ['body > div > aside'] };
const MAIN = { kind: 'column', role: 'main', side: null, section: null, name: '正文欄', width: 620, sels: ['body > div > main'] };
const rule = (id, action, target, extra = {}) => ({ id, action, label: id, target, path: null, createdAt: '2026-11-10T00:00:00.000Z', lastAppliedAt: null, ...extra });
const v2 = (rules) => ({ version: 2, paused: false, rules });
// T10 第 3 段左欄（1440 寬時的分析結果；選擇器故意失效，確認以段落位置找到）
const T10_LEFT = { kind: 'column', role: 'section', side: null, section: { index: 3, col: 1, cols: 3 }, name: '第 3 段 · 左欄', width: 373, sels: ['#gone'] };

/** 在頁面（main world）記錄每個元素被加上 data-dc-hidden／data-dc-stretch 的時間 */
async function recordEffects(page) {
  await page.addInitScript(() => {
    window.__fx = [];
    new MutationObserver((recs) => {
      for (const r of recs) if (r.target.hasAttribute(r.attributeName)) window.__fx.push({ attr: r.attributeName, at: performance.now() });
    }).observe(document, { subtree: true, attributes: true, attributeFilter: ['data-dc-hidden', 'data-dc-stretch'] });
  });
}
/** load 事件到最後一個效果出現的毫秒數（效果在 load 之前出現時為負數） */
async function msAfterLoad(page, count) {
  await page.waitForFunction((n) => window.__fx.length >= n && performance.getEntriesByType('navigation')[0].loadEventStart > 0, count);
  await page.waitForTimeout(200); // 收齊同一批的效果
  return page.evaluate(() => {
    const load = performance.getEntriesByType('navigation')[0].loadEventStart;
    return Math.round(Math.max(...window.__fx.map((f) => f.at)) - load);
  });
}

test('AC-22 重新載入後右側欄在 100ms 內隱藏', async ({ page, serviceWorker }) => {
  await storage.set(serviceWorker, { [KEY]: v2([rule('r1', 'hide', RIGHT)]) });
  await recordEffects(page);
  // AC-22 是「重新載入」：先載入一次（瀏覽器剛啟動時第一次讀 chrome.storage 約 75ms，見實作說明），再重新載入量測
  await page.goto('/t1-news.html');
  await expect.poll(() => isDisplayed(t(page, 'sidebar'))).toBe(false);
  await page.reload();
  const ms = await msAfterLoad(page, 1);
  console.log(`[NFR-02] T1 依欄位規則：load 後 ${ms}ms 生效`);
  expect(ms).toBeLessThanOrEqual(100);
  expect(await isDisplayed(t(page, 'sidebar'))).toBe(false);
  await expect(page.locator('#dc-host')).toHaveCount(0); // 沒有開面板
});

test('AC-23 依類別規則在 1 秒內隱藏新插入的廣告', async ({ page, serviceWorker }) => {
  await storage.set(serviceWorker, { [KEY]: v2([rule('r1', 'hide', { kind: 'category', category: 'ad' })]) });
  await page.goto('/t4-dynamic.html?adEvery=0');
  const ads = page.locator('[data-t="dyn-ad"]');
  // 只有一個廣告時，分析把整個廣告欄位（slots）當成廣告區塊，所以以是否顯示判斷
  await expect.poll(() => isDisplayed(ads.first())).toBe(false);
  await page.evaluate(() => window.__t4.insertAd());
  await expect(ads).toHaveCount(2);
  await expect.poll(() => isDisplayed(ads.nth(1)), { timeout: 1000 }).toBe(false);
  // 插在可見位置（動態訊息列）的新廣告：需要重新分析才找得到，1 秒內隱藏
  await page.waitForTimeout(1100); // 讓重新分析的最短間隔過去，量測最差情況以外的一般情況
  const t0 = Date.now();
  await page.evaluate(() => { const d = document.createElement('div'); d.className = 'dyn-box'; d.dataset.t = 'feed-ad'; d.textContent = '300 × 250 廣告'; document.querySelector('.feed').prepend(d); });
  await expect(t(page, 'feed-ad')).toHaveAttribute('data-dc-hidden', '', { timeout: 1000 });
  console.log(`[AC-23] 可見位置插入的廣告在 ${Date.now() - t0}ms 內隱藏`);
});

test('FR-18 有找到目標的規則記錄最後生效時間', async ({ page, serviceWorker }) => {
  await storage.set(serviceWorker, { [KEY]: v2([rule('r1', 'hide', RIGHT)]) });
  await page.goto('/t1-news.html');
  await expect.poll(async () => (await storage.get(serviceWorker, KEY)).rules[0].lastAppliedAt).not.toBeNull();
});

test('NFR-02 量測：load 事件到規則生效的時間（T1、T3、T11）', async ({ page, serviceWorker }, info) => {
  const cases = [
    { name: 'T1 依欄位（隱藏右側欄＋拉伸正文欄）', url: '/t1-news.html', rules: [rule('a', 'hide', RIGHT), rule('b', 'stretch', MAIN, { measure: true })], n: 2, limit: 100 },
    { name: 'T1 依類別（所有廣告）', url: '/t1-news.html', rules: [rule('a', 'hide', { kind: 'category', category: 'ad' })], n: 2, limit: 300 },
    { name: 'T10 依欄位（第 3 段 · 左欄）', url: '/t10-landing.html', rules: [rule('a', 'hide', T10_LEFT)], n: 1, limit: 100 },
    { name: 'T3 依類別（2500 張卡片）', url: '/t3-large.html', rules: [rule('a', 'hide', { kind: 'category', category: 'nav' })], n: 1, limit: 300 },
    { name: 'T11 依類別（正文跨段，執行正文收斂）', url: '/t11-stats.html', rules: [rule('a', 'hide', { kind: 'category', category: 'nav' })], n: 1, limit: null },
  ];
  await recordEffects(page);
  await page.goto('/'); // 暖機：瀏覽器啟動後第一次讀 chrome.storage 較慢，不算在各情境內
  const out = [];
  for (const c of cases) {
    await storage.set(serviceWorker, { [KEY]: v2(c.rules) });
    await page.goto(c.url);
    const ms = await msAfterLoad(page, c.n);
    // apply.js 在 isolated world，從 service worker 讀它記錄的分析時間
    const analysis = await serviceWorker.evaluate(async () => {
      const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
      const [r] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: () => { const x = window.__dcApply.timings; const load = performance.getEntriesByType('navigation')[0].loadEventStart;
        return { analysis: Math.round((x.analyzed || 0) - (x.blocks || 0)), start: Math.round(x.start - load), rules: Math.round(x.rulesLoaded - load), first: Math.round(x.blocks - load) }; } });
      return r.result;
    });
    out.push(`${c.name}：load 後 ${ms}ms 生效（分析 ${analysis.analysis}ms；相對 load：腳本開始 ${analysis.start}ms、讀完規則 ${analysis.rules}ms、第一次套用 ${analysis.first}ms）`);
    if (c.limit != null) expect(ms, c.name).toBeLessThanOrEqual(c.limit);
    await storage.clear(serviceWorker);
  }
  console.log('[NFR-02]\n' + out.join('\n'));
  info.annotations.push({ type: 'NFR-02', description: out.join('；') });
});

// 測試頁本身的檢查：確認 T1–T7 的版面與行為符合規格「自動測試頁」的描述，
// 後續階段的驗收測試才能依賴這些數值（例如 AC-07 的 620px／300px）。
const { injectTest: test, expect, t } = require('../fixtures');

const rect = (loc) => loc.evaluate((el) => {
  const r = el.getBoundingClientRect();
  return { x: r.x, y: r.y, width: r.width, height: r.height };
});

// 每個測試頁都不應有頁面錯誤
test.beforeEach(async ({ page }, info) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  info.errors_ = errors;
});
test.afterEach(async ({}, info) => {
  expect(info.errors_, '頁面不應有錯誤').toEqual([]);
});

test('T1 新聞文章：flex 雙欄 620／300px、側欄廣告 300×250', async ({ page }) => {
  await page.goto('/t1-news.html');
  const main = await rect(t(page, 'main-col'));
  const side = await rect(t(page, 'sidebar'));
  const ad = await rect(t(page, 'side-ad'));
  expect(main.width).toBe(620);
  expect(side.width).toBe(300);
  expect(side.x - (main.x + main.width)).toBe(30); // 欄距 30，主欄拉伸後可達 950
  expect(main.y).toBe(side.y); // 並排
  expect([ad.width, ad.height]).toEqual([300, 250]);
  await expect(t(page, 'nav').locator('a')).toHaveCount(4);
  await expect(t(page, 'popular').locator('a')).toHaveCount(3);
  await expect(t(page, 'related').locator('a')).toHaveCount(3);
  await expect(t(page, 'inline-ad')).toContainText('廣告');
  // 文中廣告在文章第 2 段之後
  const idx = await t(page, 'inline-ad').evaluate((el) => [...el.parentElement.children].filter((c) => c.tagName === 'P').indexOf(el.previousElementSibling));
  expect(idx).toBe(1);
  // 頁首固定在頂端
  await page.mouse.wheel(0, 600);
  await expect.poll(() => rect(t(page, 'header')).then((r) => r.y)).toBe(0);
});

test('T2 grid 版面：三欄並排，中欄為正文', async ({ page }) => {
  await page.goto('/t2-grid.html');
  expect(await t(page, 'grid').evaluate((el) => getComputedStyle(el).display)).toBe('grid');
  const [l, m, r] = await Promise.all(['left', 'article', 'right'].map((n) => rect(t(page, n))));
  expect([l.width, m.width, r.width]).toEqual([240, 640, 240]);
  expect(l.y).toBe(m.y);
  expect(m.y).toBe(r.y);
  expect(l.x < m.x && m.x < r.x).toBe(true);
});

test('T3 大型頁面：產生 2500 個區塊', async ({ page }) => {
  await page.goto('/t3-large.html');
  await expect(page.locator('.card')).toHaveCount(2500);
  const n = await page.evaluate(() => document.querySelectorAll('*').length);
  expect(n).toBeGreaterThan(2500 * 4); // 每張卡片 4 個元素
});

test('T4 動態頁面：插入廣告、無限捲動、SPA 換頁', async ({ page }) => {
  await page.goto('/t4-dynamic.html?adEvery=0');
  await expect(t(page, 'slots').locator('[data-t="dyn-ad"]')).toHaveCount(1);
  await page.evaluate(() => window.__t4.insertAd());
  const ads = t(page, 'slots').locator('[data-t="dyn-ad"]');
  await expect(ads).toHaveCount(2);
  expect(await rect(ads.nth(1))).toMatchObject({ width: 300, height: 250 });

  const before = await page.locator('.feed-item').count();
  await page.mouse.wheel(0, 100000);
  await expect.poll(() => page.locator('.feed-item').count()).toBeGreaterThan(before);

  await page.locator('[data-nav]').click();
  await expect(page).toHaveURL(/\?page=2$/);
  await expect(page.locator('h1')).toContainText('第 2 篇');
  await page.goBack();
  await expect(page.locator('h1')).toContainText('第 1 篇');
});

test('T4 動態頁面：預設每 3 秒插入一個廣告', async ({ page }) => {
  await page.clock.install();
  await page.goto('/t4-dynamic.html');
  await page.clock.runFor(6500);
  await expect(page.locator('[data-t="dyn-ad"]')).toHaveCount(3);
});

test('T5 列表頁：10 筆搜尋結果，沒有文章結構', async ({ page }) => {
  await page.goto('/t5-list.html');
  await expect(page.locator('.result')).toHaveCount(10);
  await expect(page.locator('article')).toHaveCount(0);
  // 沒有長段落
  const longest = await page.evaluate(() => Math.max(0, ...[...document.querySelectorAll('p')].map((p) => p.textContent.length)));
  expect(longest).toBeLessThan(40);
});

test('T6 React 頁面：渲染、按鈕、表單、導覽連結', async ({ page }) => {
  await page.goto('/t6-react.html');
  await expect(t(page, 'article')).toContainText('前端框架渲染的文章頁面');
  await t(page, 'counter').click();
  await t(page, 'counter').click();
  await expect(t(page, 'count')).toHaveText('2');
  await page.locator('#msg').fill('測試留言');
  await page.getByRole('button', { name: '送出' }).click();
  await expect(t(page, 'form-status')).toHaveText('已送出 1 則');
  await expect(t(page, 'comments')).toContainText('測試留言');
  await t(page, 'nav-tech').click();
  await expect(t(page, 'nav-current')).toHaveText('目前：tech');
  const clock = await t(page, 'clock').textContent();
  await expect.poll(() => t(page, 'clock').textContent(), { timeout: 3000 }).not.toBe(clock);
});

test('T7 規則管理：/news/ 與 /about 同網域，?redesign 改變結構', async ({ page }) => {
  await page.goto('/news/');
  await expect(page.locator('h1')).toHaveText('市區公車路線調整說明');
  await expect(page.locator('#popular')).toHaveCount(1);
  await page.goto('/news/2026/bus');
  await expect(page.locator('h1')).toHaveText('市區公車路線調整說明');

  await page.goto('/about');
  await expect(page.locator('h1')).toHaveText('關於規則新聞');
  await expect(t(page, 'sidebar')).toBeVisible();

  await page.goto('/news/?redesign=1');
  await expect(page.locator('#popular')).toHaveCount(0);
  await expect(t(page, 'main-col').locator('.trending')).toHaveCount(1);
  await expect(t(page, 'sidebar').locator('[data-t="popular"]')).toHaveCount(0);
});

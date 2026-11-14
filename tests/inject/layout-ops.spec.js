// column-scoped-actions 任務 1.1、1.2：以欄位為單位的拉伸與閱讀行寬（app/lib.js），不經過面板。
const path = require('path');
const { injectTest: test, expect, t, snapshot } = require('../fixtures');

const APP = path.join(__dirname, '..', '..', 'app');
const load = (page) => page.addScriptTag({ path: path.join(APP, 'lib.js') });
const width = (loc) => loc.evaluate((el) => el.getBoundingClientRect().width);
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test('FR-13 T1 隱藏右側欄後拉伸正文欄：950px、無水平捲軸、undo 回到原狀', async ({ page }) => {
  await page.goto('/t1-news.html');
  await load(page);
  const s0 = await snapshot(page);
  await page.evaluate(() => {
    window.__h = window.DC.hide(document.querySelector('[data-t="sidebar"]'));
    window.__s = window.DC.stretchColumn(document.querySelector('[data-t="main-col"]'), document.querySelector('[data-t="layout"]'));
  });
  expect(Math.abs((await width(t(page, 'main-col'))) - 950)).toBeLessThanOrEqual(4);
  expect(await width(t(page, 'layout'))).toBe(950); // 容器不變寬
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  await page.evaluate(() => { window.__s.undo(); window.__h.undo(); });
  expect(await snapshot(page)).toEqual(s0);
});

test('FR-13 已拉伸的正文欄不重複拉伸', async ({ page }) => {
  await page.goto('/t1-news.html');
  await load(page);
  const again = await page.evaluate(() => {
    const m = document.querySelector('[data-t="main-col"]'), c = document.querySelector('[data-t="layout"]');
    window.DC.stretchColumn(m, c);
    return window.DC.stretchColumn(m, c);
  });
  expect(again).toBeNull();
});

test('FR-13 T2 grid 隱藏左側欄後正文欄吃下左側軌道，右側欄留在原位', async ({ page }) => {
  await page.goto('/t2-grid.html');
  await load(page);
  const right0 = await t(page, 'right').boundingBox();
  await page.evaluate(() => {
    window.DC.hide(document.querySelector('[data-t="left"]'));
    window.DC.stretchColumn(document.querySelector('[data-t="article"]'), document.querySelector('[data-t="grid"]'));
  });
  expect(await width(t(page, 'article'))).toBe(240 + 24 + 640);
  const right1 = await t(page, 'right').boundingBox();
  expect([right1.x, right1.width]).toEqual([right0.x, right0.width]);
  expect(await overflow(page)).toBeLessThanOrEqual(0);
});

test('FR-14 行寬上限：段落 ≤ 45em 且置中，相關新聞格線使用全寬，關閉後回到全寬', async ({ page }) => {
  await page.goto('/t1-news.html');
  await load(page);
  await page.evaluate(() => {
    const m = document.querySelector('[data-t="main-col"]');
    window.DC.hide(document.querySelector('[data-t="sidebar"]'));
    window.DC.stretchColumn(m, document.querySelector('[data-t="layout"]'));
    window.__m = window.DC.setMeasure(m, true);
  });
  const paras = () => t(page, 'article').locator('p').evaluateAll((ps) => ps.map((p) => {
    const r = p.getBoundingClientRect(), a = p.parentElement.getBoundingClientRect();
    return { w: r.width, em: parseFloat(getComputedStyle(p).fontSize) * 45, left: r.left - a.left, right: a.right - r.right, full: a.width };
  }));
  for (const p of await paras()) {
    expect(p.w).toBeLessThanOrEqual(p.em + 0.5);
    expect(Math.abs(p.left - p.right)).toBeLessThanOrEqual(1);
  }
  const grid = await t(page, 'related').locator('.related-grid').evaluate((el) => el.getBoundingClientRect().width);
  expect(Math.abs(grid - (await width(t(page, 'main-col'))))).toBeLessThanOrEqual(1);
  await page.evaluate(() => window.__m.undo());
  for (const p of await paras()) expect(Math.abs(p.w - p.full)).toBeLessThanOrEqual(1);
});

// ---- 驗證後補充：浮動版面、無法擴展的 grid、多元素欄位的只保留 ----

test('FR-13 T8 浮動版面只清掉朝隱藏側欄那一側的外距', async ({ page }) => {
  await page.goto('/t8-float.html');
  await load(page);
  expect(await width(t(page, 'main-col'))).toBe(670);
  await page.evaluate(() => {
    window.DC.hide(document.querySelector('[data-t="sidebar"]'));
    window.__s = window.DC.stretchColumn(document.querySelector('[data-t="main-col"]'), document.querySelector('[data-t="wrap"]'));
  });
  const m = await t(page, 'main-col').evaluate((el) => ({ w: el.getBoundingClientRect().width, ml: getComputedStyle(el).marginLeft, mr: getComputedStyle(el).marginRight }));
  expect(m).toEqual({ w: 1000, ml: '100px', mr: '0px' });
  await page.evaluate(() => window.__s.undo());
  expect(await width(t(page, 'main-col'))).toBe(670);
});

test('FR-13 grid 軌道數與欄位數不一致時不擴展、不標示已拉伸', async ({ page }) => {
  await page.goto('/t2-grid.html');
  await load(page);
  // 多一條空軌道：3 個欄位、4 條軌道
  await t(page, 'grid').evaluate((el) => { el.style.gridTemplateColumns = '240px 640px 240px 40px'; });
  const r = await page.evaluate(() => {
    const a = document.querySelector('[data-t="article"]'), g = document.querySelector('[data-t="grid"]');
    window.DC.hide(document.querySelector('[data-t="left"]'));
    return { can: window.DC.canStretchColumn(a, g), res: window.DC.stretchColumn(a, g), mark: a.hasAttribute('data-dc-stretch') };
  });
  expect(r).toEqual({ can: false, res: null, mark: false });
});

test('FR-15 只保留多個元素：頁首與頁尾保留，其他區塊隱藏', async ({ page }) => {
  await page.goto('/t1-news.html');
  await load(page);
  const s0 = await snapshot(page);
  await page.evaluate(() => { window.__f = window.DC.focusMany([document.querySelector('[data-t="header"]'), document.querySelector('[data-t="footer"]')]); });
  const shown = (n) => t(page, n).evaluate((el) => el.getClientRects().length > 0);
  expect(await shown('header')).toBe(true);
  expect(await shown('footer')).toBe(true);
  expect(await shown('layout')).toBe(false);
  await page.evaluate(() => window.__f.undo());
  expect(await snapshot(page)).toEqual(s0);
});

test('FR-14 行寬上限不影響 flex 排列的標籤列：標籤仍靠左緊排', async ({ page }) => {
  await page.goto('/t1-news.html');
  await load(page);
  await t(page, 'article').evaluate((a) => {
    a.insertAdjacentHTML('beforeend', '<ul class="tags" style="display:flex;gap:8px;list-style:none;padding:0"><li>交通</li><li>城市</li><li>步道</li></ul>');
  });
  const pos = () => page.locator('.tags').evaluate((ul) => {
    const l = ul.getBoundingClientRect().left;
    return [...ul.children].map((li) => Math.round(li.getBoundingClientRect().left - l));
  });
  const before = await pos();
  await page.evaluate(() => {
    const m = document.querySelector('[data-t="main-col"]');
    window.DC.hide(document.querySelector('[data-t="sidebar"]'));
    window.DC.stretchColumn(m, document.querySelector('[data-t="layout"]'));
    window.__m = window.DC.setMeasure(m, true);
  });
  expect(await pos()).toEqual(before);
  // 一般段落仍受限
  const p = await t(page, 'article').locator('p').first().evaluate((el) => el.getBoundingClientRect().width <= parseFloat(getComputedStyle(el).fontSize) * 45 + 0.5);
  expect(p).toBe(true);
  await page.evaluate(() => window.__m.undo());
  expect(await page.locator('[data-dc-nomeasure]').count()).toBe(0);
});

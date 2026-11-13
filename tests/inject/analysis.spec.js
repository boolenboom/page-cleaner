// 階段 1 驗收：分析核心（app/analyze.js）。只驗證分析產出的資料，不碰面板介面。
// 涵蓋 AC-06、07、08、09（名稱）、11、12、13、14，NFR-01（T3），FR-04 的重新分析。
const path = require('path');
const { injectTest: test, expect, openPanel } = require('../fixtures');

const APP = path.join(__dirname, '..', '..', 'app');

/** 只載入分析需要的腳本，不開面板 */
async function loadAnalyzer(page) {
  for (const f of ['Readability.js', 'analyze.js']) await page.addScriptTag({ path: path.join(APP, f) });
}

/** 執行分析，把元素換成 data-t 名稱方便比對 */
function analyze(page) {
  return page.evaluate(() => {
    const r = window.DCAnalyze.analyze();
    const t = (el) => el.dataset.t || null;
    return {
      ...r,
      main: r.main && t(r.main),
      columns: r.columns.map(({ els, ...c }) => ({ ...c, els: els.map(t) })),
      blocks: r.blocks.map(({ el, ...b }) => ({ ...b, el: t(el) })),
      expanded: window.DCAnalyze.expandedWidth(r, r.columns.filter((c) => c.role === 'side').map((c) => c.id)),
    };
  });
}

const byEl = (r, name) => r.blocks.find((b) => b.el === name);
const group = (r, cat) => r.blocks.filter((b) => b.category === cat);

test.describe('T1 新聞文章', () => {
  let r;
  test.beforeEach(async ({ page }) => {
    await page.goto('/t1-news.html');
    await loadAnalyzer(page);
    r = await analyze(page);
  });

  test('AC-07 偵測頁首、主欄、右側欄、頁尾 4 個欄位，主欄 620px、右側欄 300px', () => {
    expect(r.columns.map((c) => c.name)).toEqual(['頁首', '主欄', '右側欄', '頁尾']);
    expect(r.columns.map((c) => c.role)).toEqual(['header', 'main', 'side', 'footer']);
    const [, main, side] = r.columns;
    expect(Math.abs(main.width - 620)).toBeLessThanOrEqual(4);
    expect(Math.abs(side.width - 300)).toBeLessThanOrEqual(4);
    expect(main.els).toEqual(['main-col']);
    expect(side.els).toEqual(['sidebar']);
    expect(main.layout).toBe('flex');
  });

  test('FR-05 隱藏右側欄可釋出 330px，正文欄預計可擴展到 950px（AC-30 的資料）', () => {
    const side = r.columns.find((c) => c.role === 'side');
    expect(side.releasable).toBe(330);
    expect(r.expanded).toBe(950);
    expect(r.columns.find((c) => c.role === 'main').stretchable).toBe(true);
  });

  test('AC-09 側欄清單名稱為「熱門新聞（3 則連結）」', () => {
    expect(byEl(r, 'popular').name).toBe('熱門新聞（3 則連結）');
    expect(byEl(r, 'popular').position).toBe('右側欄 · 頂端');
  });

  test('FR-06 區塊名稱依設計稿（分析產出 1–7）', () => {
    expect(r.blocks.map((b) => [b.el, b.name])).toEqual([
      ['header', '頁首選單（4 個連結）'],
      ['article', '文章｜研究團隊發現新的珊瑚復育方法'],
      ['inline-ad', '文中廣告'],
      ['related', '相關新聞（3 則連結）'],
      ['popular', '熱門新聞（3 則連結）'],
      ['side-ad', '側欄廣告 300×250'],
      ['footer', '頁尾'],
    ]);
    expect(byEl(r, 'inline-ad').position).toBe('主欄 · 文章第 2 段後');
    expect(byEl(r, 'header').position).toBe('頁首 · 固定在頂端');
    expect(byEl(r, 'footer').position).toBe('頁尾 · 版權資訊');
    expect(byEl(r, 'related').position).toBe('主欄 · 文章下方');
    expect(r.layoutName).toBe('雙欄文章頁');
  });

  test('AC-11 「正文」組有 1 項，為該篇文章', () => {
    expect(r.main).toBe('article');
    expect(group(r, 'main').map((b) => b.el)).toEqual(['article']);
    expect(byEl(r, 'article').columnId).toBe(r.columns.find((c) => c.role === 'main').id);
  });

  test('AC-13 「廣告」組含側欄廣告 300×250 與文中廣告', () => {
    expect(group(r, 'ad').map((b) => b.el).sort()).toEqual(['inline-ad', 'side-ad']);
    expect(byEl(r, 'side-ad').reason).toBe('標準廣告尺寸');
    expect(byEl(r, 'inline-ad').reason).toBe('含「廣告」標記文字');
  });

  test('AC-14 頁首選單、頁尾在「導覽」組；熱門新聞、相關新聞在「次要內容」組', () => {
    expect(group(r, 'nav').map((b) => b.el)).toEqual(['header', 'footer']);
    expect(group(r, 'secondary').map((b) => b.el).sort()).toEqual(['popular', 'related']);
  });
});

test('AC-08 T2 三欄 grid：偵測到 3 個並排欄位，中欄含正文', async ({ page }) => {
  await page.goto('/t2-grid.html');
  await loadAnalyzer(page);
  const r = await analyze(page);
  const row = r.columns.filter((c) => c.role === 'main' || c.role === 'side');
  expect(row.map((c) => c.name)).toEqual(['左側欄', '主欄', '右側欄']);
  expect(row.map((c) => c.width)).toEqual([240, 640, 240]);
  expect(row[1].els).toEqual(['article']);
  expect(r.main).toBe('article');
  expect(row.every((c) => c.layout === 'grid')).toBe(true);
  expect(r.columns[0].name).toBe('頁首');
  expect(byEl(r, 'right-ad').category).toBe('ad');
});

test('AC-12 T5 列表頁：「正文」組為空，不報錯', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/t5-list.html');
  await openPanel(page);
  const r = await analyze(page);
  expect(r.mainFound).toBe(false);
  expect(group(r, 'main')).toEqual([]);
  expect(r.blocks.length).toBeGreaterThan(0);
  await expect(page.locator('#dc-host .status')).toContainText('未找到明確正文');
  expect(errors).toEqual([]);
});

test('AC-06 T1 開啟面板即自動分析，2 秒內有結果', async ({ page }) => {
  await page.goto('/t1-news.html');
  const t0 = Date.now();
  await openPanel(page);
  await page.waitForFunction(() => !!window.__dcUI._debug.getAnalysis(), null, { timeout: 2000 });
  expect(Date.now() - t0).toBeLessThan(2000);
  await expect(page.locator('#dc-host .layout .n')).toHaveText('4 個欄位 · 7 個區塊');
});

test('NFR-01 T3 大型頁面（2500 個區塊）分析在 1.5 秒內完成', async ({ page }) => {
  await page.goto('/t3-large.html');
  await loadAnalyzer(page);
  const r = await analyze(page);
  expect(r.stats.elements).toBeGreaterThan(10000);
  expect(r.stats.ms).toBeLessThan(1500);
  // 2500 張卡片合成一個區塊，不會切成 2500 項
  expect(byEl(r, 'cards').name).toBe('2500 個項目');
  expect(r.blocks.length).toBeLessThan(20);
});

test('FR-04 SPA 換頁後自動重新分析（T4）', async ({ page }) => {
  await page.goto('/t4-dynamic.html?adEvery=0');
  await openPanel(page);
  const mainName = () => page.evaluate(() => {
    const a = window.__dcUI._debug.getAnalysis();
    return a && a.blocks.find((b) => b.category === 'main')?.name;
  });
  expect(await mainName()).toContain('第 1 篇');
  await page.evaluate(() => window.__t4.navigate(2));
  await expect.poll(mainName, { timeout: 2000 }).toContain('第 2 篇');
  // 上一頁（popstate）也會重新分析
  await page.goBack();
  await expect.poll(mainName, { timeout: 2000 }).toContain('第 1 篇');
});

test('FR-04 只有零星變動（插入廣告）時不重新分析', async ({ page }) => {
  await page.goto('/t4-dynamic.html?adEvery=0');
  await openPanel(page);
  await page.evaluate(() => { window.__first = window.__dcUI._debug.getAnalysis(); window.__t4.insertAd(); });
  await page.waitForTimeout(800);
  expect(await page.evaluate(() => window.__dcUI._debug.getAnalysis() === window.__first)).toBe(true);
});

test('已被本工具隱藏的區塊仍出現在分析結果，並標示已隱藏', async ({ page }) => {
  await page.goto('/t1-news.html');
  await openPanel(page);
  await page.evaluate(() => window.DC.hide(document.querySelector('[data-t="sidebar"]')));
  const r = await analyze(page);
  expect(r.columns.map((c) => c.name)).toEqual(['頁首', '主欄', '右側欄', '頁尾']);
  expect(r.columns.find((c) => c.role === 'side').width).toBe(300);
  expect(byEl(r, 'popular').hidden).toBe(false); // 隱藏的是外層欄位
  // 分析結束後隱藏仍然有效
  expect(await page.evaluate(() => document.querySelector('[data-t="sidebar"]').getClientRects().length)).toBe(0);
});

// UI-14：名稱、位置、判斷依據會顯示在面板上，不得出現 HTML 標籤名、class、id 或選擇器符號
const TAG_RE = /(^|[^a-z])(div|span|aside|section|article|header|footer|nav|main|ul|ol|li|h[1-6]|iframe|img|form|a|p)([^a-z]|$)/i;
for (const url of ['/t1-news.html', '/t2-grid.html', '/t3-large.html?n=200', '/t4-dynamic.html?adEvery=0', '/t5-list.html', '/t6-react.html', '/news/']) {
  test(`UI-14 分析產出的文字不含技術結構：${url}`, async ({ page }) => {
    await page.goto(url);
    await loadAnalyzer(page);
    const { texts, tokens } = await page.evaluate(() => {
      const r = window.DCAnalyze.analyze();
      const texts = [r.layoutName, ...r.columns.map((c) => c.name), ...r.blocks.flatMap((b) => [b.position, b.reason])];
      // 名稱取自頁面標題文字，另外檢查（標題本身可以是任何文字）
      texts.push(...r.blocks.filter((b) => b.category !== 'main').map((b) => b.name));
      const tokens = new Set();
      for (const el of document.querySelectorAll('[class],[id]')) {
        if (el.id) tokens.add(el.id);
        for (const c of el.classList) tokens.add(c);
      }
      return { texts, tokens: [...tokens].filter((x) => x.length > 2) };
    });
    for (const s of texts) {
      expect(s, s).not.toMatch(TAG_RE);
      expect(s, s).not.toMatch(/[#>[\]=]|\.[a-z]/i);
      for (const tk of tokens) expect(s.includes(tk), `「${s}」含有 ${tk}`).toBe(false);
    }
  });
}

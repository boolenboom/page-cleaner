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
  expect(new Set(row.map((c) => c.sectionId)).size).toBe(1); // 三欄在同一段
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
for (const url of ['/t1-news.html', '/t2-grid.html', '/t3-large.html?n=200', '/t4-dynamic.html?adEvery=0', '/t5-list.html', '/t6-react.html', '/news/', '/t10-landing.html', '/t11-stats.html', '/t12-cards.html', '/t13-link-paras.html']) {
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

// ---- page-sections-and-viewport：分段版面、主視覺、畫面位置（T10 落地頁） ----
test.describe('T10 落地頁', () => {
  let r;
  test.beforeEach(async ({ page }) => {
    await page.goto('/t10-landing.html');
    await loadAnalyzer(page);
    r = await analyze(page);
  });

  test('AC-35 T10 分成 6 段 9 欄 11 個區塊，沒有主欄與側欄，版面為 6 段頁面', () => {
    expect(r.mainFound).toBe(false);
    expect(r.sections).toHaveLength(6);
    expect(r.columns).toHaveLength(9);
    expect(r.blocks).toHaveLength(11);
    expect(r.columns.some((c) => c.role === 'main' || c.role === 'side')).toBe(false);
    expect(r.layoutName).toBe('6 段頁面');
    // 主視覺右側有並排的圖示格線，第 2 段仍是單欄
    expect(r.sections[1].columnIds).toHaveLength(1);
  });

  test('FR-05 T10 欄位名稱依段落位置', () => {
    const names = r.sections.map((s) => s.columnIds.map((id) => r.columns.find((c) => c.id === id).name));
    expect(names).toEqual([
      ['頁首'], ['第 2 段'], ['第 3 段 · 左欄', '第 3 段 · 中欄', '第 3 段 · 右欄'], ['第 4 段'],
      ['第 5 段 · 左欄', '第 5 段 · 右欄'], ['頁尾'],
    ]);
    expect(r.sections.map((s) => s.index)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(r.columns.map((c) => c.role)).toEqual(['header', 'section', 'section', 'section', 'section', 'section', 'section', 'section', 'footer']);
    expect(r.columns.find((c) => c.name === '第 3 段 · 左欄').width).toBe(373);
  });

  test('AC-36 T10 主視覺為 1 個區塊，名稱為一千多個免費圖示，任你使用', () => {
    const hero = r.blocks.filter((b) => b.el === 'hero');
    expect(hero).toHaveLength(1);
    expect(hero[0].name).toBe('一千多個免費圖示，任你使用');
    expect(hero[0].position).toBe('第 2 段 · 主視覺');
  });

  test('FR-06 T10 區塊名稱、類別與位置描述', () => {
    const cat = { secondary: '次要內容', nav: '導覽' };
    expect(r.blocks.map((b) => [b.name, cat[b.category], b.position])).toEqual([
      ['頁首選單（5 個連結）', '導覽', '頁首 · 固定在頂端'],
      ['一千多個免費圖示，任你使用', '次要內容', '第 2 段 · 主視覺'],
      ['100% 免費', '次要內容', '第 3 段 · 左欄'],
      ['1,500+ 個圖示', '次要內容', '第 3 段 · 中欄'],
      ['每週更新', '次要內容', '第 3 段 · 右欄'],
      ['在任何專案中使用', '次要內容', '第 4 段'],
      ['48 個項目', '次要內容', '第 5 段 · 左欄'],
      ['最近更新（6 則連結）', '次要內容', '第 5 段 · 右欄'],
      ['頁尾', '導覽', '頁尾 · 版權資訊'],
      ['線上客服', '次要內容', '畫面右下角 · 固定'],
      ['Cookie 通知', '次要內容', '畫面底部 · 固定'],
    ]);
  });

  test('FR-24 T10 畫面位置：黏住的頁首在 y 0、線上客服在畫面右下角、Cookie 通知在畫面底部', () => {
    expect([r.viewport.width, r.viewport.height]).toEqual([1440, 900]);
    const item = (el) => {
      const b = byEl(r, el);
      return r.viewport.items.find((i) => i.blockId === b.id);
    };
    expect(r.viewport.items).toHaveLength(3);
    expect(item('header')).toMatchObject({ sticky: true, rect: { x: 0, y: 0, width: 1440, height: 64 } });
    expect(item('chat')).toMatchObject({ sticky: false, rect: { x: 1440 - 24 - 160, y: 900 - 80 - 64, width: 160, height: 64 } });
    expect(item('cookie')).toMatchObject({ sticky: false, rect: { x: 0, y: 900 - 64, width: 1440, height: 64 } });
    expect(byEl(r, 'chat').columnId).toBeNull();
  });
});

test('FR-24 T1 頁首選單為黏住元素且仍屬頁首欄位', async ({ page }) => {
  await page.goto('/t1-news.html');
  await loadAnalyzer(page);
  const r = await analyze(page);
  expect(r.sections.map((s) => s.name)).toEqual(['頁首', '第 2 段', '頁尾']);
  const header = byEl(r, 'header');
  expect(r.columns.find((c) => c.id === header.columnId).name).toBe('頁首');
  expect(r.viewport.items).toEqual([{ blockId: header.id, blockIds: [header.id], rect: { x: 0, y: 0, width: 1440, height: header.rect.height }, sticky: true }]);
});

// ---- iconoir-analysis-fixes：正文跨段、大字卡片、黏住欄位（T11、T12） ----
test.describe('T11 正文跨段的落地頁', () => {
  let r;
  test.beforeEach(async ({ page }) => {
    await page.goto('/t11-stats.html');
    await loadAnalyzer(page);
    r = await analyze(page);
  });

  test('AC-40 T11 正文跨主視覺與數字卡片時仍有主欄', () => {
    expect(r.mainFound).toBe(true);
    const mains = r.columns.filter((c) => c.role === 'main');
    expect(mains).toHaveLength(1);
    expect(mains[0].name).toBe('主欄');
    // 正文段是數字卡片段，且是單欄
    const sec = r.sections.find((s) => s.id === mains[0].sectionId);
    expect(sec.columnIds).toEqual([mains[0].id]);
    expect(mains[0].els).toEqual(['stats']);
    const main = group(r, 'main');
    expect(main).toHaveLength(1);
    expect(main[0].columnId).toBe(mains[0].id);
    expect(r.layoutName).toBe('單欄文章頁');
    // 主視覺仍是 1 個區塊
    const hero = r.blocks.filter((b) => b.el === 'hero');
    expect(hero).toHaveLength(1);
    expect(hero[0].position).toBe('第 2 段 · 主視覺');
  });

  test('AC-42 T11 黏住的右側欄在畫面位置只算 1 項', () => {
    expect([r.viewport.width, r.viewport.height]).toEqual([1440, 900]);
    expect(r.viewport.items).toHaveLength(3);
    expect(r.viewport.items.every((i) => i.sticky)).toBe(true);
    const side = r.columns.find((c) => c.els[0] === 'side');
    const sideBlocks = r.blocks.filter((b) => b.columnId === side.id);
    expect(sideBlocks.map((b) => b.name)).toEqual(['篩選', '授權', '支持這個專案']);
    const item = r.viewport.items.find((i) => i.blockIds.includes(sideBlocks[0].id));
    expect(item.blockIds).toEqual(sideBlocks.map((b) => b.id));
    expect(item.blockId).toBe(sideBlocks[0].id);
    expect(item.rect).toMatchObject({ y: 158, width: side.rect.width, height: side.rect.height });
    // 搜尋列：2 個區塊合成 1 項
    const bar = r.viewport.items.find((i) => i.rect.y === 68);
    expect(bar.blockIds).toHaveLength(2);
    expect(bar.rect).toMatchObject({ x: 0, width: 1440, height: 66 });
  });
});

test('AC-41 T12 大字數字卡片各為 1 個區塊並以大字命名', async ({ page }) => {
  await page.goto('/t12-cards.html');
  await loadAnalyzer(page);
  const r = await analyze(page);
  expect(r.mainFound).toBe(false);
  const cards = r.blocks.filter((b) => /^stat-/.test(b.el));
  expect(cards.map((b) => b.el)).toEqual(['stat-1', 'stat-2', 'stat-3', 'stat-4']);
  expect(cards.map((b) => b.name)).toEqual(['1,671', '100%', '738K', '4.6K']);
  expect(r.blocks.some((b) => b.name.endsWith('的區塊'))).toBe(false);
});

test('FR-06 T12 超過 24 字的大字開頭以前 24 字加「…」命名', async ({ page }) => {
  await page.goto('/t12-cards.html');
  await loadAnalyzer(page);
  const r = await analyze(page);
  const notice = r.blocks.filter((b) => b.el === 'notice');
  expect(notice).toHaveLength(1);
  expect(notice[0].name).toBe('本週新增天氣、交通與檔案類型共一百二十個全新線條…');
  expect(notice[0].name).toHaveLength(25);
});

test('FR-09 findMain 回傳收斂後的正文元素，與分析結果一致', async ({ page }) => {
  for (const url of ['/t1-news.html', '/t11-stats.html', '/t13-link-paras.html']) {
    await page.goto(url);
    await loadAnalyzer(page);
    const same = await page.evaluate(() => window.DCAnalyze.findMain() === window.DCAnalyze.analyze().main);
    expect(same, url).toBe(true);
  }
  await page.goto('/t11-stats.html');
  await loadAnalyzer(page);
  expect(await page.evaluate(() => window.DCAnalyze.findMain().dataset.t)).toBe('row');
});

test('FR-09 T13 正文段落都是連結時無法收斂，視為沒有明確正文', async ({ page }) => {
  await page.goto('/t13-link-paras.html');
  await loadAnalyzer(page);
  const r = await analyze(page);
  expect(r.mainFound).toBe(false);
  expect(r.main).toBeNull();
  expect(r.columns.some((c) => c.role === 'main' || c.name === '主欄')).toBe(false);
  expect(group(r, 'main')).toHaveLength(0);
  expect(r.layoutName).toBe('4 段頁面');
});

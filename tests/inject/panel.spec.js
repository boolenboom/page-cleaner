// 階段 2 驗收：面板改版（「這個頁面」分頁）。
// 涵蓋 UI-01、02、05、07、08、13、14、15，FR-01、02、07、08、24，AC-09（UI-14）、10、11、12、13、14、31，
// 以及沿用 v0.1 的隱藏、拉伸、只保留、復原（FR-12、13、15、16）在新介面上的操作。
// UI-07、UI-08 另產生灰階截圖附在測試報告中，供人工確認（npx playwright show-report）。
const { injectTest: test, expect, openPanel, t, snapshot, elementCount, isDisplayed } = require('../fixtures');

const P = '#dc-host';
const btn = (page, a) => page.locator(`${P} button[data-a="${a}"]`).first();
/** 列表中名稱完全相符的那一列 */
const row = (page, name) => page.locator(`${P} .item`).filter({ has: page.locator('.nm', { hasText: new RegExp(`^${name.replace(/[()（）]/g, '\\$&')}$`) }) });
const rowBtn = (page, name, a) => row(page, name).locator(`button[data-a="${a}"]`);
const group = (page, label) => page.locator(`${P} .ghead`).filter({ has: page.locator('.gl', { hasText: new RegExp(`^${label}$`) }) });
const status = (page) => page.locator(`${P} .status`);

/** 某一組底下的列名稱 */
function groupNames(page, cat) {
  return page.locator(`${P} .list`).evaluate((list, cat) => {
    const out = [];
    let cur = null;
    for (const el of list.children) {
      if (el.classList.contains('ghead')) cur = [...el.classList].find((c) => c.startsWith('g-')).slice(2);
      else if (el.classList.contains('item') && cur === cat) out.push(el.querySelector('.nm').textContent);
    }
    return out;
  }, cat);
}

/** 以灰階截圖附在報告（UI-07、UI-08 的人工檢查） */
async function grayShot(page, info, name, clip) {
  await page.addStyleTag({ content: 'html{filter:grayscale(1)!important}' });
  const shot = await page.screenshot(clip ? { clip } : {});
  await info.attach(name, { body: shot, contentType: 'image/png' });
  await page.evaluate(() => document.querySelectorAll('style').forEach((s) => { if (s.textContent.includes('grayscale(1)')) s.remove(); }));
}

test.describe('T1', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/t1-news.html');
    await openPanel(page);
    await expect(page.locator(`${P} .item`).first()).toBeVisible();
  });

  test('UI-01 面板結構：標題列、兩個分頁、版面縮圖、分類列表、復原列', async ({ page }) => {
    await expect(page.locator(`${P} .head b`)).toHaveText('頁面整理');
    await expect(page.locator(`${P} .head .host`)).toHaveText('localhost');
    await expect(btn(page, 'pick')).toHaveText('框選');
    await expect(btn(page, 'close')).toBeVisible();
    const tabs = page.locator(`${P} [role="tab"]`);
    await expect(tabs).toHaveCount(2);
    await expect(tabs.nth(0)).toHaveText('這個頁面');
    await expect(tabs.nth(0)).toHaveAttribute('aria-selected', 'true');
    await expect(tabs.nth(1)).toContainText('網站規則');
    await expect(tabs.nth(1).locator('.count')).toHaveText('0');
    await expect(page.locator(`${P} .thumb`)).toBeVisible();
    await expect(page.locator(`${P} .list`)).toBeVisible();
    for (const a of ['undo', 'reset', 'save']) await expect(btn(page, a)).toBeVisible();
    // 由上而下：縮圖、列表、復原列
    const ys = await Promise.all(['.thumb', '.list', '.bar'].map((s) => page.locator(`${P} ${s}`).evaluate((el) => el.getBoundingClientRect().top)));
    expect(ys[0] < ys[1] && ys[1] < ys[2]).toBe(true);
    // 切到網站規則分頁
    await tabs.nth(1).click();
    await expect(page.locator(`${P} .rules-sum`)).toContainText('還沒有規則');
    await expect(page.locator(`${P} .list`)).toBeHidden();
  });

  test('FR-01 再觸發一次會關閉，只有一個面板；UI-13 關閉後不留反白', async ({ page }) => {
    const sizes = () => page.evaluate(() => [...document.body.querySelectorAll('[data-t]')].map((el) => { const r = el.getBoundingClientRect(); return `${r.x},${r.y},${r.width},${r.height}`; }));
    const withPanel = await sizes();
    await row(page, '熱門新聞（3 則連結）').locator('.r').click();
    await expect(page.locator(`${P} .hl-sel`)).toBeVisible();
    await openPanel(page);
    await expect(page.locator(P)).toHaveCount(1);
    await expect(page.locator(`${P} .panel`)).toBeHidden();
    await expect(page.locator(`${P} .hl-sel`)).toBeHidden();
    expect(await sizes()).toEqual(withPanel); // 面板不改變頁面版面
    await openPanel(page);
    await expect(page.locator(`${P} .panel`)).toBeVisible();
  });

  test('FR-02 面板位置可左右切換', async ({ page }) => {
    const x = () => page.locator(`${P} .panel`).evaluate((el) => el.getBoundingClientRect().x);
    expect(await x()).toBeGreaterThan(700);
    await btn(page, 'side').click();
    expect(await x()).toBeLessThan(100);
    await btn(page, 'side').click();
    expect(await x()).toBeGreaterThan(700);
  });

  test('FR-08、AC-11、AC-13、AC-14 依類別分組，組標題顯示數量', async ({ page }) => {
    await expect(page.locator(`${P} .ghead .gl`)).toHaveText(['正文', '次要內容', '導覽', '廣告']);
    for (const [label, n] of [['正文', 1], ['次要內容', 2], ['導覽', 2], ['廣告', 2]]) {
      await expect(group(page, label).locator('.gn')).toHaveText(String(n));
    }
    expect(await groupNames(page, 'main')).toEqual(['文章｜研究團隊發現新的珊瑚復育方法']);
    expect(await groupNames(page, 'secondary')).toEqual(['相關新聞（3 則連結）', '熱門新聞（3 則連結）']);
    expect(await groupNames(page, 'nav')).toEqual(['頁首選單（4 個連結）', '頁尾']);
    expect(await groupNames(page, 'ad')).toEqual(['文中廣告', '側欄廣告 300×250']);
    await expect(row(page, '熱門新聞（3 則連結）').locator('.ps')).toHaveText('右側欄 · 頂端');
  });

  test('FR-24 版面縮圖：頁首、主欄與右側欄並排、頁尾，依類別上色', async ({ page }) => {
    await expect(page.locator(`${P} .layout .v`)).toHaveText('雙欄文章頁');
    await expect(page.locator(`${P} .layout .n`)).toHaveText('4 個欄位 · 7 個區塊');
    await expect(page.locator(`${P} .band.top .tb`)).toHaveText(['頁首']);
    await expect(page.locator(`${P} .band.bottom .tb`)).toHaveText(['頁尾']);
    const cols = page.locator(`${P} .trow .tcol`);
    await expect(cols).toHaveCount(2);
    await expect(cols.nth(0).locator('.tb')).toHaveText(['文章', '相關新聞']);
    await expect(cols.nth(1).locator('.tb')).toHaveText(['熱門新聞', '廣告']);
    await expect(cols.nth(0).locator('.tb').first()).toHaveClass(/c-main/);
    await expect(cols.nth(1).locator('.tb').last()).toHaveClass(/c-ad/);
    // 主欄比右側欄寬（依實際寬度比例）
    const [w0, w1] = await Promise.all([0, 1].map((i) => cols.nth(i).evaluate((el) => el.getBoundingClientRect().width)));
    expect(w0 / w1).toBeGreaterThan(1.8);
  });

  test('AC-31 點選縮圖中的「熱門新聞」，列表中熱門新聞被選取並展開', async ({ page }) => {
    await page.locator(`${P} .trow .tb`, { hasText: '熱門新聞' }).click();
    await expect(row(page, '熱門新聞（3 則連結）')).toHaveClass(/open/);
    await expect(row(page, '熱門新聞（3 則連結）').locator('.more')).toBeVisible();
    await expect(page.locator(`${P} .trow .tb.sel`)).toHaveText('熱門新聞');
    expect(await page.evaluate(() => window.__dcUI._debug.getSelected() === document.querySelector('[data-t="popular"]'))).toBe(true);
  });

  test('UI-15 原地展開，一次只展開一列；再點一次收合', async ({ page }) => {
    await row(page, '熱門新聞（3 則連結）').locator('.r').click();
    await row(page, '相關新聞（3 則連結）').locator('.r').click();
    await expect(page.locator(`${P} .item.open`)).toHaveCount(1);
    await expect(row(page, '相關新聞（3 則連結）')).toHaveClass(/open/);
    await expect(row(page, '相關新聞（3 則連結）').locator('.ops button')).toHaveText(['隱藏', '拉伸', '只保留']);
    await row(page, '相關新聞（3 則連結）').locator('.r').click();
    await expect(page.locator(`${P} .item.open`)).toHaveCount(0);
  });

  test('AC-10 滑鼠移到列上，頁面對應區塊出現「滑鼠所指」反白，捲動時跟隨', async ({ page }) => {
    await row(page, '相關新聞（3 則連結）').locator('.nm').hover();
    const box = page.locator(`${P} .hl-hover`);
    const rel = async () => {
      const [b, r] = await Promise.all([box.boundingBox(), t(page, 'related').boundingBox()]);
      return [Math.round(b.x - r.x), Math.round(b.y - r.y), Math.round(b.width - r.width)];
    };
    await expect(box).toBeVisible();
    await expect.poll(rel).toEqual([-2, -2, 4]);
    await page.evaluate(() => window.scrollBy(0, 200));
    await expect.poll(rel).toEqual([-2, -2, 4]);
    // 移出面板後消失
    await page.mouse.move(100, 400);
    await expect(box).toBeHidden();
  });

  test('UI-07 三種反白以顏色與線型區分（附灰階截圖）', async ({ page }, info) => {
    await row(page, '熱門新聞（3 則連結）').locator('.r').click();
    await page.evaluate(() => window.__dcUI._debug.setScope(document.querySelector('[data-t="sidebar"]'), '右側欄'));
    await row(page, '相關新聞（3 則連結）').locator('.nm').hover();
    const style = (cls) => page.locator(`${P} .${cls}`).evaluate((el) => {
      const s = getComputedStyle(el);
      return { style: s.borderTopStyle, width: s.borderTopWidth, color: s.borderTopColor, bg: s.backgroundImage !== 'none' };
    });
    const [hover, sel, scope] = [await style('hl-hover'), await style('hl-sel'), await style('hl-scope')];
    expect(hover).toEqual({ style: 'dashed', width: '2px', color: 'rgb(31, 95, 214)', bg: false });
    expect(sel).toEqual({ style: 'solid', width: '3px', color: 'rgb(194, 86, 12)', bg: false });
    expect(scope).toEqual({ style: 'dashed', width: '2px', color: 'rgb(194, 86, 12)', bg: true }); // 斜線底紋
    await expect(page.locator(`${P} .hl-label`)).toHaveText('作用範圍：右側欄');
    // 縮圖上作用範圍的欄位也以虛線框標出
    await expect(page.locator(`${P} .trow .tcol`).nth(1)).toHaveClass(/scope/);
    await grayShot(page, info, 'UI-07 三種反白（灰階）', { x: 0, y: 0, width: 1440, height: 900 });
  });

  test('UI-08 列表狀態：本次、規則、已拉伸，已隱藏降低不透明度並加刪除線（附灰階截圖）', async ({ page }, info) => {
    // 模擬網站規則已隱藏側欄廣告（apply.js 的做法）
    await page.evaluate(() => { window.DC.hide(document.querySelector('[data-t="side-ad"]')); });
    await rowBtn(page, '相關新聞（3 則連結）', 'eye').click();
    await row(page, '文章｜研究團隊發現新的珊瑚復育方法').locator('.r').click();
    await row(page, '文章｜研究團隊發現新的珊瑚復育方法').locator('button[data-a="stretch"]').click();
    // 重新開關面板以重新整理狀態（側欄廣告是在面板外被隱藏的）
    await openPanel(page); await openPanel(page);

    const related = row(page, '相關新聞（3 則連結）');
    await expect(related).toHaveClass(/off/);
    await expect(related.locator('.chip')).toHaveText('本次');
    await expect(related.locator('button[data-a="eye"]')).toHaveAttribute('aria-label', '顯示相關新聞（3 則連結）');
    expect(await related.locator('.nm').evaluate((el) => getComputedStyle(el).textDecorationLine)).toBe('line-through');
    expect(Number(await related.locator('.tx').evaluate((el) => getComputedStyle(el).opacity))).toBeLessThan(1);

    await expect(row(page, '側欄廣告 300×250').locator('.chip')).toHaveText('規則');
    await expect(row(page, '文章｜研究團隊發現新的珊瑚復育方法').locator('.chip')).toHaveText('已拉伸');
    await expect(row(page, '熱門新聞（3 則連結）').locator('.chip')).toHaveCount(0);
    await expect(page.locator(`${P} .trow .tb`, { hasText: '文章（已拉伸）' })).toBeVisible();
    const panelBox = await page.locator(`${P} .panel`).boundingBox();
    await grayShot(page, info, 'UI-08 列表狀態（灰階）', panelBox);
  });

  test('UI-08 隨欄位一起隱藏的區塊標示「隨欄位隱藏」，全部隱藏的組標示「已全部隱藏」', async ({ page }) => {
    await page.evaluate(() => {
      window.DC.hide(document.querySelector('[data-t="sidebar"]'));
      window.DC.hide(document.querySelector('[data-t="inline-ad"]'));
    });
    await openPanel(page); await openPanel(page);
    await expect(row(page, '熱門新聞（3 則連結）').locator('.ps')).toHaveText('右側欄 · 隨欄位隱藏');
    await expect(group(page, '廣告').locator('.gn')).toHaveText('2 · 已全部隱藏');
    await expect(page.locator(`${P} .trow .tcol.off`)).toHaveCount(1);
    await expect(page.locator(`${P} .layout .v`)).toHaveText('單欄（已整理）');
  });

  test('AC-15 眼睛按鈕隱藏相關新聞（DOM 仍存在、標示本次），再按一次恢復', async ({ page }) => {
    const count = await elementCount(page);
    await rowBtn(page, '相關新聞（3 則連結）', 'eye').click();
    expect(await isDisplayed(t(page, 'related'))).toBe(false);
    expect(await elementCount(page)).toBe(count);
    await expect(row(page, '相關新聞（3 則連結）').locator('.chip')).toHaveText('本次');
    await expect(status(page)).toHaveText('已隱藏相關新聞（3 則連結）'); // UI-05
    await rowBtn(page, '相關新聞（3 則連結）', 'eye').click();
    expect(await isDisplayed(t(page, 'related'))).toBe(true);
    await expect(row(page, '相關新聞（3 則連結）')).not.toHaveClass(/off/);
  });

  test('UI-02 無操作紀錄時復原、全部還原、儲存停用；無規則時清除停用', async ({ page }) => {
    for (const a of ['undo', 'reset', 'save']) await expect(btn(page, a)).toBeDisabled();
    await page.locator(`${P} [data-tab="rules"]`).click();
    await expect(btn(page, 'clear')).toBeDisabled();
    await page.locator(`${P} [data-tab="page"]`).click();
    await rowBtn(page, '頁尾', 'eye').click();
    for (const a of ['undo', 'reset', 'save']) await expect(btn(page, a)).toBeEnabled();
  });

  test('FR-13 拉伸：隱藏右側欄區塊後拉伸文章，主欄變寬且沒有水平捲軸（v0.1 行為）', async ({ page }) => {
    await page.evaluate(() => window.DC.hide(document.querySelector('[data-t="sidebar"]')));
    await row(page, '文章｜研究團隊發現新的珊瑚復育方法').locator('.r').click();
    await row(page, '文章｜研究團隊發現新的珊瑚復育方法').locator('button[data-a="stretch"]').click();
    expect(await t(page, 'main-col').evaluate((el) => el.getBoundingClientRect().width)).toBeGreaterThan(620);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    await expect(status(page)).toHaveText('已拉伸文章｜研究團隊發現新的珊瑚復育方法');
  });

  test('FR-15 只保留文章：其他區塊全部隱藏', async ({ page }) => {
    await row(page, '文章｜研究團隊發現新的珊瑚復育方法').locator('.r').click();
    await row(page, '文章｜研究團隊發現新的珊瑚復育方法').locator('button[data-a="focus"]').click();
    for (const name of ['header', 'sidebar', 'related', 'footer']) expect(await isDisplayed(t(page, name)), name).toBe(false);
    expect(await isDisplayed(t(page, 'article'))).toBe(true);
    expect(await groupNames(page, 'nav')).toEqual(['頁首選單（4 個連結）', '頁尾']);
    await expect(row(page, '頁尾').locator('.chip')).toHaveText('本次');
  });

  test('FR-16 隱藏、拉伸、只保留後復原三次，每次撤銷一步並回到原狀', async ({ page }) => {
    const article = '文章｜研究團隊發現新的珊瑚復育方法';
    const s0 = await snapshot(page);
    await rowBtn(page, '熱門新聞（3 則連結）', 'eye').click();
    const s1 = await snapshot(page);
    await row(page, article).locator('.r').click();
    await row(page, article).locator('button[data-a="stretch"]').click();
    const s2 = await snapshot(page);
    await row(page, article).locator('button[data-a="focus"]').click();
    expect(await snapshot(page)).not.toEqual(s2);

    await btn(page, 'undo').click();
    expect(await snapshot(page)).toEqual(s2);
    await btn(page, 'undo').click();
    expect(await snapshot(page)).toEqual(s1);
    await expect(status(page)).toHaveText(`已復原：拉伸${article}`);
    await btn(page, 'undo').click();
    expect(await snapshot(page)).toEqual(s0);
    await expect(btn(page, 'undo')).toBeDisabled();
  });

  test('FR-16 全部還原回到開啟面板時的狀態', async ({ page }) => {
    const s0 = await snapshot(page);
    await rowBtn(page, '相關新聞（3 則連結）', 'eye').click();
    await rowBtn(page, '側欄廣告 300×250', 'eye').click();
    await row(page, '文章｜研究團隊發現新的珊瑚復育方法').locator('.r').click();
    await row(page, '文章｜研究團隊發現新的珊瑚復育方法').locator('button[data-a="stretch"]').click();
    await btn(page, 'reset').click();
    expect(await snapshot(page)).toEqual(s0);
    await expect(btn(page, 'undo')).toBeDisabled();
    await expect(page.locator(`${P} .item.off`)).toHaveCount(0);
  });

  test('框選：框住頁面一塊區域加入次要內容；Esc 取消', async ({ page }) => {
    // 框住文章的作者列（不是分析出的區塊）
    const r = await t(page, 'article').locator('.byline').boundingBox();
    await btn(page, 'pick').click();
    await expect(page.locator(`${P} .shield`)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator(`${P} .shield`)).toBeHidden();
    await expect(status(page)).toHaveText('已取消框選');

    await btn(page, 'pick').click();
    await page.mouse.move(r.x + 2, r.y + 2);
    await page.mouse.down();
    await page.mouse.move(r.x + r.width - 4, r.y + r.height - 2, { steps: 4 });
    await page.mouse.up();
    await expect(group(page, '次要內容').locator('.gn')).toHaveText('3');
    await expect(row(page, '主欄的自訂區塊').locator('.ps')).toHaveText('主欄 · 框選加入');
    await expect(row(page, '主欄的自訂區塊')).toHaveClass(/open/);
  });
});

test('AC-12 T5 列表頁：「正文」組為空並顯示「未找到明確正文」', async ({ page }) => {
  await page.goto('/t5-list.html');
  await openPanel(page);
  await expect(page.locator(`${P} .ghead.g-main .gn`)).toHaveText('0');
  await expect(page.locator(`${P} .ghead.g-main + .gempty`)).toHaveText('未找到明確正文');
});

// UI-14、AC-09：「這個頁面」分頁的任何位置都不出現 HTML 標籤名、class、id 或選擇器
const TAG_RE = /(^|[^a-z])(div|span|aside|section|article|header|footer|nav|main|ul|ol|li|h[1-6]|iframe|img|form|body|html)([^a-z]|$)/i;
for (const url of ['/t1-news.html', '/t2-grid.html', '/t3-large.html?n=200', '/t4-dynamic.html?adEvery=0', '/t5-list.html', '/t6-react.html', '/news/']) {
  test(`UI-14 「這個頁面」分頁不顯示技術結構：${url}`, async ({ page }) => {
    await page.goto(url);
    await openPanel(page);
    // 展開每一列，連展開後的內容一起檢查
    const n = await page.locator(`${P} .item`).count();
    const texts = [];
    for (let i = 0; i < n; i++) {
      await page.locator(`${P} .item .r`).nth(i).click();
      texts.push(await page.locator(`${P} [data-view="page"]`).innerText());
    }
    texts.push(await page.locator(`${P} [data-view="page"]`).innerText());
    const tokens = await page.evaluate(() => {
      const s = new Set();
      for (const el of document.body.querySelectorAll('[class],[id]')) {
        if (el.id) s.add(el.id);
        for (const c of el.classList) s.add(c);
      }
      return [...s].filter((x) => x.length > 2);
    });
    // 縮圖與列表裡的 title、aria-label 也會被讀出來
    const attrs = await page.locator(`${P} [data-view="page"]`).evaluate((v) => [...v.querySelectorAll('[title],[aria-label]')].map((e) => (e.title || '') + ' ' + (e.getAttribute('aria-label') || '')).join('\n'));
    for (const s of [...texts, attrs]) {
      expect(s).not.toMatch(TAG_RE);
      expect(s).not.toMatch(/[#>[\]=]|\.[a-z]/i);
      for (const tk of tokens) expect(s.includes(tk), `面板文字含有 ${tk}`).toBe(false);
    }
  });
}

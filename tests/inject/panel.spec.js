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
    await expect(page.locator(`${P} .rempty .et`)).toHaveText('這個網域還沒有規則');
    await expect(page.locator(`${P} .list`)).toBeHidden();
    // 網站規則分頁：自動套用開關、規則清單、清除全部規則（UI-01）
    await expect(btn(page, 'pause')).toBeVisible();
    await expect(page.locator(`${P} .rlist`)).toBeAttached();
    await expect(btn(page, 'clear')).toBeVisible();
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
    // 黏住的頁首選單：位置描述前加圖釘
    await expect(row(page, '頁首選單（4 個連結）').locator('.ps')).toHaveText('頁首 · 固定在頂端');
    await expect(row(page, '頁首選單（4 個連結）').locator('.ps svg')).toHaveCount(1);
  });

  test('FR-24 T1 縮圖：首段頁首（圖釘）、主欄與右側欄並排、末段頁尾，依類別上色；畫面縮圖畫出黏住的頁首', async ({ page }) => {
    await expect(page.locator(`${P} .layout .v`)).toHaveText('雙欄文章頁');
    await expect(page.locator(`${P} .layout .n`)).toHaveText('4 個欄位 · 7 個區塊');
    const secs = page.locator(`${P} .tsec`);
    await expect(secs).toHaveCount(3);
    await expect(secs.first().locator('.tb')).toHaveText(['頁首']);
    await expect(secs.first().locator('.tb svg')).toHaveCount(1); // 黏住的頁首加圖釘
    await expect(secs.last().locator('.tb')).toHaveText(['頁尾']);
    await expect(page.locator(`${P} .tscreen .vb`)).toHaveCount(1);
    await expect(page.locator(`${P} .tlegend`)).toHaveText('捲動後黏住的區塊，兩個縮圖都會畫出');
    const cols = page.locator(`${P} .tsec .tcol`);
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
    await page.locator(`${P} .tsecs .tb`, { hasText: '熱門新聞' }).click();
    await expect(row(page, '熱門新聞（3 則連結）')).toHaveClass(/open/);
    await expect(row(page, '熱門新聞（3 則連結）').locator('.more')).toBeVisible();
    await expect(page.locator(`${P} .tsecs .tb.sel`)).toHaveText('熱門新聞');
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
    await expect(page.locator(`${P} .tsec .tcol`).nth(1)).toHaveClass(/scope/);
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
    await expect(page.locator(`${P} .tsecs .tb`, { hasText: '文章（已拉伸）' })).toBeVisible();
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
    await expect(page.locator(`${P} .tsec .tcol.off`)).toHaveCount(1);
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

  // ---- column-scoped-actions：作用範圍、預覽、依範圍的操作 ----
  const POP = '熱門新聞（3 則連結）';
  const scopeOf = (page) => page.evaluate(() => window.__dcUI._debug.getScope());
  const mainWidth = (page) => t(page, 'main-col').evaluate((el) => Math.round(el.getBoundingClientRect().width));
  const hOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

  test('AC-29 選取文章時作用範圍預設為只有此區塊', async ({ page }) => {
    await row(page, '文章｜研究團隊發現新的珊瑚復育方法').locator('.r').click();
    expect((await scopeOf(page)).kind).toBe('block');
    await expect(row(page, '文章｜研究團隊發現新的珊瑚復育方法').locator('[role="radio"][aria-checked="true"]')).toHaveText('只有此區塊');
    await expect(row(page, '文章｜研究團隊發現新的珊瑚復育方法').locator('button[data-a="hide"]')).toHaveText('隱藏');
    // FR-23：區塊範圍只用「已選取」反白，不另畫作用範圍與標籤
    await expect(page.locator(`${P} .hl-sel`)).toBeVisible();
    await expect(page.locator(`${P} .hl-scope`)).toBeHidden();
    await expect(page.locator(`${P} .hl-label`)).toBeHidden();
  });

  test('FR-22 選取熱門新聞時預設整個右側欄', async ({ page }) => {
    await row(page, POP).locator('.r').click();
    expect(await scopeOf(page)).toMatchObject({ kind: 'column', label: '右側欄' });
    await expect(row(page, POP).locator('[role="radio"]')).toHaveText(['只有此區塊', '整個右側欄']);
    await expect(row(page, POP).locator('[role="radio"][aria-checked="true"]')).toHaveText('整個右側欄');
    await expect(row(page, POP).locator('.ops button')).toHaveText(['隱藏右側欄', '拉伸', '只保留']);
  });

  test('FR-22 切換為只有此區塊後只隱藏熱門新聞', async ({ page }) => {
    await row(page, POP).locator('.r').click();
    await row(page, POP).locator('[data-a="scope-block"]').click();
    await expect(row(page, POP).locator('button[data-a="hide"]')).toHaveText('隱藏');
    await row(page, POP).locator('button[data-a="hide"]').click();
    expect(await isDisplayed(t(page, 'popular'))).toBe(false);
    expect(await isDisplayed(t(page, 'sidebar'))).toBe(true);
    expect(await t(page, 'sidebar').evaluate((el) => el.getBoundingClientRect().width)).toBe(300);
    expect(await mainWidth(page)).toBe(620);
  });

  test('AC-30 選取熱門新聞時預覽整個右側欄與 620→950px', async ({ page }) => {
    await row(page, POP).locator('.r').click();
    await expect(page.locator(`${P} .hl-scope`)).toBeVisible();
    await expect(page.locator(`${P} .hl-label`)).toHaveText('作用範圍：右側欄');
    const [box, side] = await Promise.all([page.locator(`${P} .hl-scope`).boundingBox(), t(page, 'sidebar').boundingBox()]);
    expect(box.x <= side.x && box.x + box.width >= side.x + side.width).toBe(true);
    await expect(row(page, POP).locator('.info')).toHaveText('右側欄寬 300px，同一欄還有：側欄廣告 300×250');
    await expect(row(page, POP).locator('.pv')).toHaveText('隱藏後正文欄可從 620px 擴展到 950px');
    await expect(page.locator(`${P} .tsec .tcol`).nth(1)).toHaveClass(/scope/);
    // 只預覽，頁面不變
    expect(await isDisplayed(t(page, 'sidebar'))).toBe(true);
    expect(await mainWidth(page)).toBe(620);
  });

  test('FR-23 頁首欄位的預覽為「隱藏後下方內容上移」', async ({ page }) => {
    await row(page, '頁首選單（4 個連結）').locator('.r').click();
    await expect(row(page, '頁首選單（4 個連結）').locator('.pv')).toHaveText('隱藏後下方內容上移');
    await expect(row(page, '頁首選單（4 個連結）').locator('.info')).toHaveText('頁首寬 1440px，捲動後黏在畫面頂端；同一欄沒有其他區塊');
  });

  test('AC-16 隱藏右側欄後主欄 950px 且無水平捲軸', async ({ page }) => {
    await row(page, POP).locator('.r').click();
    await row(page, POP).locator('button[data-a="hide"]').click();
    expect(await isDisplayed(t(page, 'sidebar'))).toBe(false);
    expect(Math.abs((await mainWidth(page)) - 950)).toBeLessThanOrEqual(4);
    expect(await hOverflow(page)).toBeLessThanOrEqual(0);
    await expect(status(page)).toHaveText('已隱藏右側欄，正文欄擴展到 950px');
    await expect(row(page, POP).locator('.ps')).toHaveText('右側欄 · 隨欄位隱藏');
    await expect(row(page, POP).locator('.chip')).toHaveText('本次');
    await expect(row(page, '文章｜研究團隊發現新的珊瑚復育方法').locator('.chip')).toHaveText('已拉伸');
    await expect(row(page, '相關新聞（3 則連結）').locator('.chip')).toHaveCount(0); // UI-08：只有正文標示已拉伸
    await expect(page.locator(`${P} .layout .v`)).toHaveText('單欄（已整理）');
  });

  test('FR-13 隱藏右側欄後復原一次即恢復 620px', async ({ page }) => {
    const s0 = await snapshot(page);
    await row(page, POP).locator('.r').click();
    await row(page, POP).locator('button[data-a="hide"]').click();
    await btn(page, 'undo').click();
    expect(await isDisplayed(t(page, 'sidebar'))).toBe(true);
    expect(await mainWidth(page)).toBe(620);
    expect(await snapshot(page)).toEqual(s0);
    await expect(status(page)).toHaveText('已復原：隱藏右側欄');
  });

  test('AC-17 拉伸後段落 ≤ 45em 置中、相關新聞使用全寬', async ({ page }) => {
    await row(page, POP).locator('.r').click();
    await row(page, POP).locator('button[data-a="hide"]').click();
    await row(page, '文章｜研究團隊發現新的珊瑚復育方法').locator('.r').click();
    await expect(row(page, '文章｜研究團隊發現新的珊瑚復育方法').locator('button[data-a="stretch"]')).toBeDisabled(); // 已隨隱藏右側欄拉伸
    const ps = await t(page, 'article').locator('p').evaluateAll((els) => els.map((p) => {
      const r = p.getBoundingClientRect(), a = p.parentElement.getBoundingClientRect();
      return { w: r.width, max: parseFloat(getComputedStyle(p).fontSize) * 45, l: r.left - a.left, r: a.right - r.right };
    }));
    for (const p of ps) { expect(p.w).toBeLessThanOrEqual(p.max + 0.5); expect(Math.abs(p.l - p.r)).toBeLessThanOrEqual(1); }
    const grid = await t(page, 'related').locator('.related-grid').evaluate((el) => Math.round(el.getBoundingClientRect().width));
    expect(grid).toBe(await mainWidth(page));
    // 標題、作者列與段落左緣對齊（依設計稿 02-after-hide）
    const lefts = await t(page, 'article').evaluate((a) => ['h1', '.byline', 'p'].map((s) => Math.round(a.querySelector(s).getBoundingClientRect().left)));
    expect(new Set(lefts).size).toBe(1);
    await expect(row(page, '文章｜研究團隊發現新的珊瑚復育方法').locator('.info')).toContainText('主欄寬 950px');
  });

  test('FR-14 關閉行寬上限後段落回到全寬', async ({ page }) => {
    await row(page, '文章｜研究團隊發現新的珊瑚復育方法').locator('.r').click();
    await row(page, '文章｜研究團隊發現新的珊瑚復育方法').locator('button[data-a="stretch"]').click();
    const box = row(page, '文章｜研究團隊發現新的珊瑚復育方法').locator('input[data-a="measure"]');
    await expect(box).toBeChecked();
    await box.click();
    await expect(row(page, '文章｜研究團隊發現新的珊瑚復育方法').locator('input[data-a="measure"]')).not.toBeChecked();
    const full = await t(page, 'article').locator('p').first().evaluate((p) => Math.round(p.getBoundingClientRect().width) === Math.round(p.parentElement.getBoundingClientRect().width));
    expect(full).toBe(true);
    await btn(page, 'undo').click(); // 復原：行寬上限回來
    expect(await t(page, 'main-col').evaluate((el) => el.hasAttribute('data-dc-measure'))).toBe(true);
  });

  test('FR-13 拉伸停在 950px 不撐到視窗寬', async ({ page }) => {
    await page.evaluate(() => window.DC.hide(document.querySelector('[data-t="sidebar"]')));
    await row(page, '文章｜研究團隊發現新的珊瑚復育方法').locator('.r').click();
    await row(page, '文章｜研究團隊發現新的珊瑚復育方法').locator('button[data-a="stretch"]').click();
    expect(await mainWidth(page)).toBe(950);
    expect(await t(page, 'layout').evaluate((el) => el.getBoundingClientRect().width)).toBe(950);
    await expect(status(page)).toHaveText('已拉伸正文欄到 950px，文字行寬維持 45em');
  });

  test('AC-32 廣告組全部隱藏後兩個廣告同時隱藏並顯示全部顯示', async ({ page }) => {
    const ad = group(page, '廣告');
    await expect(ad.locator('.glink')).toHaveText('全部隱藏');
    await ad.locator('.glink').click();
    expect(await isDisplayed(t(page, 'side-ad'))).toBe(false);
    expect(await isDisplayed(t(page, 'inline-ad'))).toBe(false);
    await expect(group(page, '廣告').locator('.gn')).toHaveText('2 · 已全部隱藏');
    await expect(group(page, '廣告').locator('.glink')).toHaveText('全部顯示');
    await group(page, '廣告').locator('.glink').click();
    expect(await isDisplayed(t(page, 'side-ad'))).toBe(true);
    expect(await isDisplayed(t(page, 'inline-ad'))).toBe(true);
  });

  test('FR-25 全部隱藏後復原一次兩個廣告都恢復', async ({ page }) => {
    await group(page, '廣告').locator('.glink').click();
    await btn(page, 'undo').click();
    expect(await isDisplayed(t(page, 'side-ad'))).toBe(true);
    expect(await isDisplayed(t(page, 'inline-ad'))).toBe(true);
    await expect(btn(page, 'undo')).toBeDisabled();
  });

  test('AC-18 只保留文章時其他區塊全部隱藏', async ({ page }) => {
    await row(page, '文章｜研究團隊發現新的珊瑚復育方法').locator('.r').click();
    await row(page, '文章｜研究團隊發現新的珊瑚復育方法').locator('button[data-a="focus"]').click();
    for (const name of ['header', 'sidebar', 'related', 'footer']) expect(await isDisplayed(t(page, name)), name).toBe(false);
    expect(await isDisplayed(t(page, 'article'))).toBe(true);
    expect(await groupNames(page, 'nav')).toEqual(['頁首選單（4 個連結）', '頁尾']);
    await expect(row(page, '頁尾').locator('.chip')).toHaveText('本次');
  });

  test('AC-19 隱藏、拉伸、只保留後復原三次，每次撤銷一步並回到原狀', async ({ page }) => {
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
    await expect(status(page)).toHaveText('已復原：拉伸正文欄');
    await btn(page, 'undo').click();
    expect(await snapshot(page)).toEqual(s0);
    await expect(btn(page, 'undo')).toBeDisabled();
  });

  test('AC-20 全部還原回到開啟面板時的狀態', async ({ page }) => {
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

  // 框選（FR-03、AC-04、AC-05、UI-06）的測試在 marquee-states.spec.js
});

test('AC-27 T6 React 頁面隱藏與拉伸後互動正常', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('/t6-react.html');
  await openPanel(page);
  const side = page.locator(`${P} .item`).filter({ hasText: '即時資訊' });
  await side.locator('.r').click();
  await expect(side.locator('button[data-a="hide"]')).toHaveText('隱藏右側欄');
  await side.locator('button[data-a="hide"]').click();
  expect(await isDisplayed(t(page, 'sidebar'))).toBe(false);
  expect(Math.round(await t(page, 'main-col').evaluate((el) => el.getBoundingClientRect().width))).toBe(950);
  // 時鐘仍在重新渲染被隱藏的側欄，頁面互動照常
  await page.waitForTimeout(1200);
  await t(page, 'counter').click();
  await expect(t(page, 'count')).toHaveText('1');
  await page.locator('#msg').fill('隱藏後留言');
  await page.getByRole('button', { name: '送出' }).click();
  await expect(t(page, 'form-status')).toHaveText('已送出 1 則');
  await t(page, 'nav-tech').click();
  await expect(t(page, 'nav-current')).toHaveText('目前：tech');
  expect(errors).toEqual([]);
});

test('FR-23 grid 無法擴展時預覽寫明只會隱藏，隱藏後不標示已拉伸', async ({ page }) => {
  await page.goto('/t2-grid.html');
  await t(page, 'grid').evaluate((el) => { el.style.gridTemplateColumns = '240px 640px 240px 40px'; });
  await openPanel(page);
  const toc = page.locator(`${P} .item`).filter({ hasText: '本文目錄' });
  await toc.locator('.r').click();
  await expect(toc.locator('.pv')).toHaveText('這個版面無法自動擴展，只會隱藏');
  await toc.locator('button[data-a="hide"]').click();
  await expect(page.locator(`${P} .status`)).toHaveText('已隱藏左側欄');
  await expect(page.locator(`${P} .item`).filter({ hasText: '文章｜' }).locator('.chip')).toHaveCount(0);
});

test('FR-13 T9 絕對定位版面拒絕拉伸並說明，側欄預覽不承諾擴展', async ({ page }) => {
  await page.goto('/t9-absolute.html');
  await openPanel(page);
  const art = page.locator(`${P} .item`).filter({ hasText: '文章｜' });
  await art.locator('.r').click();
  await art.locator('button[data-a="stretch"]').click();
  await expect(page.locator(`${P} .status`)).toHaveText('這個版面是絕對定位，無法拉伸');
  expect(await t(page, 'main-col').evaluate((el) => el.hasAttribute('data-dc-stretch'))).toBe(false);
  await expect(btn(page, 'undo')).toBeDisabled();
  const side = page.locator(`${P} .item`).filter({ hasText: '本週活動' });
  await side.locator('.r').click();
  await expect(side.locator('.pv')).toHaveText('這個版面無法自動擴展，只會隱藏');
});

test('FR-13 T8 浮動版面隱藏右側欄後正文欄 1000px，左側外距保留', async ({ page }) => {
  await page.goto('/t8-float.html');
  await openPanel(page);
  const side = page.locator(`${P} .item`).filter({ hasText: '最新消息' });
  await side.locator('.r').click();
  await expect(side.locator('.pv')).toHaveText('隱藏後正文欄可從 670px 擴展到 1000px');
  await side.locator('button[data-a="hide"]').click();
  expect(await t(page, 'main-col').evaluate((el) => [el.getBoundingClientRect().width, getComputedStyle(el).marginLeft])).toEqual([1000, '100px']);
  await expect(page.locator(`${P} .status`)).toHaveText('已隱藏右側欄，正文欄擴展到 1000px');
});

test('AC-12 T5 不顯示正文組，狀態列寫出未找到明確正文', async ({ page }) => {
  await page.goto('/t5-list.html');
  await openPanel(page);
  await expect(page.locator(`${P} .ghead.g-main`)).toHaveCount(0);
  await expect(page.locator(`${P} .gempty`)).toHaveCount(0);
  await expect(page.locator(`${P} .status`)).toHaveText(/，未找到明確正文$/);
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

// ---- 程式審查後補充 ----

test('FR-13 T2 先後隱藏左右兩側欄：正文欄依新的隱藏狀態重新擴展，復原逐步回到原狀', async ({ page }) => {
  await page.goto('/t2-grid.html');
  await openPanel(page);
  const w = (n) => t(page, n).evaluate((el) => Math.round(el.getBoundingClientRect().width));
  const full = 240 + 24 + 640 + 24 + 240;
  const left = page.locator(`${P} .item`).filter({ hasText: '本文目錄' });
  await left.locator('.r').click();
  await left.locator('button[data-a="hide"]').click();
  expect(await w('article')).toBe(240 + 24 + 640);
  const right = page.locator(`${P} .item`).filter({ hasText: '延伸閱讀' });
  await right.locator('.r').click();
  await expect(right.locator('.pv')).toHaveText(`隱藏後正文欄可從 904px 擴展到 ${full}px`);
  await right.locator('button[data-a="hide"]').click();
  expect(await w('article')).toBe(full);
  await expect(status(page)).toHaveText(`已隱藏右側欄，正文欄擴展到 ${full}px`);
  // 規則只存一條拉伸
  const rules = await page.evaluate(() => window.__dcUI._debug.undoStack.flatMap((u) => u.rules.map((r) => r.action)));
  expect(rules.filter((a) => a === 'stretch')).toHaveLength(1);
  await btn(page, 'undo').click();
  expect(await w('article')).toBe(904);
  await btn(page, 'undo').click();
  expect(await w('article')).toBe(640);
  expect(await t(page, 'article').evaluate((el) => el.hasAttribute('data-dc-stretch'))).toBe(false);
});

// 真正的欄位範圍（例如頁首）會存成含所有元素的依欄位規則，見 site-rules.spec.js「FR-17 T1 頁首只保留…」
test('FR-15 只保留沒有對應欄位的多個元素：兩者都保留，無法以單一規則表示所以不存', async ({ page }) => {
  await page.goto('/t1-news.html');
  await openPanel(page);
  await page.evaluate(() => {
    const d = window.__dcUI._debug;
    d.select(document.querySelector('[data-t="header"]'));
    d.setScope([document.querySelector('[data-t="header"]'), document.querySelector('[data-t="footer"]')], '頁首');
  });
  await page.locator(`${P} .item.open button[data-a="focus"]`).click();
  const shown = (n) => t(page, n).evaluate((el) => el.getClientRects().length > 0);
  expect([await shown('header'), await shown('footer'), await shown('layout')]).toEqual([true, true, false]);
  const last = await page.evaluate(() => window.__dcUI._debug.undoStack.at(-1).rules);
  expect(last).toEqual([]);
});

// ---- page-sections-and-viewport：多段整頁縮圖、畫面縮圖、列表分組、非正文段欄位（T10 落地頁） ----
test.describe('T10 落地頁', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/t10-landing.html');
    await openPanel(page);
  });

  test('AC-37 T10 整頁縮圖由上而下 6 段，第 3 段三欄並排且可捲動', async ({ page }) => {
    await expect(page.locator(`${P} .layout .v`)).toHaveText('6 段頁面');
    await expect(page.locator(`${P} .layout .n`)).toHaveText('9 個欄位 · 11 個區塊');
    const secs = page.locator(`${P} .tsec`);
    await expect(secs).toHaveCount(6);
    await expect(secs.nth(2).locator('.tb')).toHaveText(['第 3 段 · 左欄', '第 3 段 · 中欄', '第 3 段 · 右欄']);
    // 同一段的三欄在同一列（top 相同、由左而右）
    const boxes = await secs.nth(2).locator('.tb').evaluateAll((els) => els.map((e) => e.getBoundingClientRect()).map((r) => [Math.round(r.top), Math.round(r.left)]));
    expect(new Set(boxes.map((b) => b[0])).size).toBe(1);
    expect(boxes.map((b) => b[1])).toEqual([...boxes.map((b) => b[1])].sort((a, b) => a - b));
    // 段落由上而下；每段至少 14px
    const tops = await secs.evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return [r.top, r.height]; }));
    for (let i = 1; i < tops.length; i++) expect(tops[i][0]).toBeGreaterThan(tops[i - 1][0]);
    for (const [, h] of tops) expect(h).toBeGreaterThanOrEqual(14);
    // 超過 160px 時捲動，底部有漸層
    const sc = await page.locator(`${P} .tscroll`).evaluate((el) => [el.clientHeight, el.scrollHeight]);
    expect(sc[0]).toBeLessThanOrEqual(160);
    expect(sc[1]).toBeGreaterThan(sc[0]);
    await expect(page.locator(`${P} .twrap.more .tfade`)).toBeVisible();
    // 固定元素不畫在整頁縮圖
    await expect(page.locator(`${P} .tsecs .tb`, { hasText: '線上客服' })).toHaveCount(0);
  });

  test('AC-38 T10 畫面縮圖顯示黏住頁首、線上客服與 Cookie 通知，點任一邊選取同一列', async ({ page }) => {
    const vb = page.locator(`${P} .vbox`);
    const box = await vb.boundingBox();
    expect(box.width).toBe(72);
    expect(box.height).toBe(45); // 1440 : 900
    const chips = page.locator(`${P} .vbox .vb`);
    await expect(chips).toHaveCount(3);
    const pos = await chips.evaluateAll((els) => els.map((e) => [e.dataset.tip, e.offsetLeft, e.offsetTop, e.offsetWidth, e.offsetHeight]));
    const [header, chat, cookie] = ['頁首選單（5 個連結）', '線上客服', 'Cookie 通知'].map((n) => pos.find((p) => p[0] === n));
    expect(header[2]).toBe(0);
    expect(chat[1]).toBeGreaterThan(35);
    expect(chat[2]).toBeGreaterThan(20);
    expect(cookie[2] + cookie[4]).toBeGreaterThanOrEqual(41);
    await expect(page.locator(`${P} .vbox .badge`)).toHaveCount(1);
    // 黏住的頁首兩邊都畫；固定的只在畫面縮圖
    await expect(page.locator(`${P} .tsecs .tb`, { hasText: '頁首' })).toHaveCount(1);
    await page.locator(`${P} .vbox .vb[data-tip="線上客服"]`).click();
    await expect(row(page, '線上客服')).toHaveClass(/open/);
    await page.locator(`${P} .tsecs .tb`, { hasText: '頁首' }).click();
    await expect(row(page, '頁首選單（5 個連結）')).toHaveClass(/open/);
    await expect(page.locator(`${P} .tsecs .tb.sel`)).toHaveText('頁首');
    await expect(page.locator(`${P} .vbox .vb.sel`)).toHaveAttribute('data-tip', '頁首選單（5 個連結）');
  });

  test('FR-24 最小化畫面縮圖後保持最小化並可還原', async ({ page }) => {
    await page.locator(`${P} [data-a="vp-min"]`).click();
    await expect(page.locator(`${P} .tscreen`)).toHaveCount(0);
    await expect(page.locator(`${P} [data-a="vp-max"]`)).toHaveText('畫面 3');
    await row(page, '每週更新').locator('.r').click();
    await expect(page.locator(`${P} .tscreen`)).toHaveCount(0);
    await page.locator(`${P} [data-a="vp-max"]`).click();
    await expect(page.locator(`${P} .tscreen`)).toHaveCount(1);
  });

  test('FR-08 T10 只顯示次要內容 9 與導覽 2，頁首選單有圖釘', async ({ page }) => {
    await expect(page.locator(`${P} .ghead .gl`)).toHaveText(['次要內容', '導覽']);
    await expect(page.locator(`${P} .ghead .gn`)).toHaveText(['9', '2']);
    await expect(row(page, '頁首選單（5 個連結）').locator('.ps svg')).toHaveCount(1);
    await expect(row(page, '線上客服').locator('.ps')).toHaveText('畫面右下角 · 固定');
    await expect(row(page, '線上客服').locator('.ps svg')).toHaveCount(0);
    await expect(row(page, 'Cookie 通知').locator('.ps svg')).toHaveCount(0);
  });

  test('AC-39 T10 選取 100% 免費預設整個第 3 段 · 左欄，拉伸停用，隱藏後不拉伸', async ({ page }) => {
    const card = row(page, '100% 免費');
    await card.locator('.r').click();
    await expect(card.locator('[role="radio"][aria-checked="true"]')).toHaveText('整個第 3 段 · 左欄');
    await expect(card.locator('.ops button')).toHaveText(['隱藏第 3 段 · 左欄', '拉伸', '只保留']);
    await expect(card.locator('button[data-a="stretch"]')).toBeDisabled();
    await expect(page.locator(`${P} .hl-label`)).toHaveText('作用範圍：第 3 段 · 左欄');
    await card.locator('button[data-a="hide"]').click();
    expect(await t(page, 'card-free').evaluate((el) => el.getClientRects().length)).toBe(0);
    expect(await page.locator('[data-dc-stretch]').count()).toBe(0);
    await expect(status(page)).toHaveText('已隱藏第 3 段 · 左欄');
  });

  test('FR-23 T10 編號段的預覽不承諾寬度', async ({ page }) => {
    const card = row(page, '100% 免費');
    await card.locator('.r').click();
    await expect(card.locator('.info')).toHaveText('第 3 段 · 左欄寬 373px，同一欄沒有其他區塊');
    await expect(card.locator('.pv.warn')).toHaveText('隱藏後同一段的其他欄位可能重新排列');
    const use = row(page, '在任何專案中使用');
    await use.locator('.r').click();
    await expect(use.locator('.pv.warn')).toHaveText('隱藏後下方內容上移');
  });

  test('FR-23 T10 黏住頁首的欄位說明與預覽', async ({ page }) => {
    const h = row(page, '頁首選單（5 個連結）');
    await h.locator('.r').click();
    await expect(h.locator('[role="radio"][aria-checked="true"]')).toHaveText('整個頁首');
    await expect(h.locator('.ops button').first()).toHaveText('隱藏頁首');
    await expect(h.locator('.info')).toHaveText('頁首寬 1440px，捲動後黏在畫面頂端；同一欄沒有其他區塊');
    await expect(h.locator('.pv')).toHaveText('隱藏後下方內容上移');
    await expect(h.locator('button[data-a="stretch"]')).toBeDisabled();
  });
});

test('FR-13 T1 選頁首選單與頁尾時拉伸停用，選熱門新聞時可按', async ({ page }) => {
  await page.goto('/t1-news.html');
  await openPanel(page);
  for (const name of ['頁首選單（4 個連結）', '頁尾']) {
    await row(page, name).locator('.r').click();
    await expect(row(page, name).locator('button[data-a="stretch"]')).toBeDisabled();
  }
  await row(page, '熱門新聞（3 則連結）').locator('.r').click();
  await expect(row(page, '熱門新聞（3 則連結）').locator('button[data-a="stretch"]')).toBeEnabled();
});

test('FR-24 T2 沒有固定元素時不顯示畫面縮圖與圖例', async ({ page }) => {
  await page.goto('/t2-grid.html');
  await openPanel(page);
  await expect(page.locator(`${P} .tsec`)).toHaveCount(3);
  await expect(page.locator(`${P} .tscreen`)).toHaveCount(0);
  await expect(page.locator(`${P} .tlegend`)).toHaveCount(0);
  await expect(page.locator(`${P} [data-a="vp-max"]`)).toHaveCount(0);
});

// ---- iconoir-analysis-fixes：黏住欄位在畫面縮圖只算一格（T11） ----
test('AC-42 T11 畫面縮圖中黏住的右側欄只有一格', async ({ page }) => {
  await page.goto('/t11-stats.html');
  await openPanel(page);
  const chips = page.locator(`${P} .vbox .vb`);
  await expect(chips).toHaveCount(3);
  await expect(page.locator(`${P} .vbox .vb[data-tip="第 5 段 · 右欄（3 個區塊）"]`)).toHaveCount(1);
  await page.locator(`${P} [data-a="vp-min"]`).click();
  await expect(page.locator(`${P} [data-a="vp-max"]`)).toHaveText('畫面 3');
  for (const name of ['篩選', '授權', '支持這個專案']) await expect(row(page, name).locator('.ps svg')).toHaveCount(1);
  await page.locator(`${P} [data-a="vp-max"]`).click();
  await page.locator(`${P} .vbox .vb[data-tip="第 5 段 · 右欄（3 個區塊）"]`).click();
  await expect(row(page, '篩選')).toHaveClass(/open/);
  // 黏住欄位裡不是第一個的區塊，欄位說明也寫出黏住
  await row(page, '授權').locator('.r').click();
  await expect(row(page, '授權').locator('.info')).toContainText('捲動後黏在畫面頂端');
});

test('FR-24 T11 黏住欄位的格子依隱藏比例畫斜線，全部隱藏才畫成已隱藏', async ({ page }) => {
  await page.goto('/t11-stats.html');
  await openPanel(page);
  // 提示文字隨隱藏數改變，以開頭找格子
  const box = () => page.locator(`${P} .vbox .vb[data-tip^="第 5 段 · 右欄（3 個區塊"]`);
  const hideBlock = async (name) => {
    await row(page, name).locator('.r').click();
    await row(page, name).locator('[data-a="scope-block"]').click();
    await row(page, name).locator('button[data-a="hide"]').click();
  };
  const keep = () => box().evaluate((el) => el.style.getPropertyValue('--keep'));
  // 隱藏 1 個：下方 1/3 斜線
  await hideBlock('篩選');
  await expect(box()).toHaveClass(/\bpart\b/);
  await expect(box()).not.toHaveClass(/\boff\b/);
  await expect(box()).toHaveAttribute('data-tip', '第 5 段 · 右欄（3 個區塊，1 個已隱藏）');
  expect(await keep()).toBe('67%');
  // 隱藏 2 個：下方 2/3 斜線
  await hideBlock('授權');
  await expect(box()).toHaveAttribute('data-tip', '第 5 段 · 右欄（3 個區塊，2 個已隱藏）');
  expect(await keep()).toBe('33%');
  // 三個都隱藏：整格畫成已隱藏
  await hideBlock('支持這個專案');
  await expect(box()).toHaveClass(/\boff\b/);
  await expect(box()).not.toHaveClass(/\bpart\b/);
  await expect(box()).toHaveAttribute('data-tip', '第 5 段 · 右欄（3 個區塊，已全部隱藏）');
});

test('FR-24 滑鼠移到縮圖格子上顯示提示框、沒有原生提示', async ({ page }) => {
  await page.goto('/t11-stats.html');
  await openPanel(page);
  const cell = page.locator(`${P} .vbox .vb[data-tip="第 5 段 · 右欄（3 個區塊）"]`);
  await expect(cell).not.toHaveAttribute('title', /.*/);
  expect(await page.locator(`${P} .thumb [title]`).count()).toBe(0);
  await cell.hover();
  const tip = page.locator(`${P} .tip`);
  await expect(tip).toBeVisible();
  await expect(tip).toHaveText('第 5 段 · 右欄（3 個區塊）');
  const [tb, cb] = await Promise.all([tip.boundingBox(), cell.boundingBox()]);
  expect(tb.y + tb.height).toBeLessThanOrEqual(cb.y); // 在格子上方
  expect(await tip.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgb(27, 29, 33)');
  await page.mouse.move(5, 5);
  await expect(tip).toBeHidden();
});

test('FR-09 T13 正文無法收斂時狀態列寫出未找到明確正文', async ({ page }) => {
  await page.goto('/t13-link-paras.html');
  await openPanel(page);
  await expect(status(page)).toHaveText(/，未找到明確正文$/);
  await expect(page.locator(`${P} .ghead .gl`, { hasText: /^正文$/ })).toHaveCount(0);
});

test('FR-24 關閉面板後畫面縮圖的最小化重設', async ({ page }) => {
  await page.goto('/t10-landing.html');
  await openPanel(page);
  await page.locator(`${P} [data-a="vp-min"]`).click();
  await expect(page.locator(`${P} .tscreen`)).toHaveCount(0);
  await page.evaluate(() => window.__dcUI.toggle()); // 關閉
  await page.evaluate(() => window.__dcUI.toggle()); // 再開啟
  await expect(page.locator(`${P} .tscreen`)).toHaveCount(1);
  await expect(page.locator(`${P} [data-a="vp-max"]`)).toHaveCount(0);
});

test('FR-24 單欄段落整個隱藏時保持整列寬、加斜線與刪除線；多欄段落的欄位縮成窄條', async ({ page }) => {
  await page.goto('/t10-landing.html');
  await openPanel(page);
  const use = row(page, '在任何專案中使用');
  await use.locator('.r').click();
  await use.locator('button[data-a="hide"]').click();
  const sec4 = page.locator(`${P} .tsec`).nth(3);
  await expect(sec4.locator('.tb.off')).toHaveCount(1);
  await expect(sec4.locator('.tcol.off')).toHaveCount(0);
  const [rowW, chipW] = await Promise.all([sec4.evaluate((e) => e.getBoundingClientRect().width), sec4.locator('.tb').evaluate((e) => e.getBoundingClientRect().width)]);
  expect(chipW).toBeGreaterThan(rowW - 2);
  const card = row(page, '100% 免費');
  await card.locator('.r').click();
  await card.locator('button[data-a="hide"]').click();
  await expect(page.locator(`${P} .tsec`).nth(2).locator('.tcol.off')).toHaveCount(1);
});

// ---- panel-design-followups：展開列的「顯示」（UI-15、FR-12） ----
test.describe('展開列的顯示（T1）', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/t1-news.html');
    await openPanel(page);
  });
  const mainWidth = (page) => t(page, 'main-col').evaluate((el) => Math.round(el.getBoundingClientRect().width));

  test('UI-15 隱藏右側欄後按鈕變為綠色的顯示右側欄', async ({ page }) => {
    const item = row(page, '熱門新聞（3 則連結）');
    await item.locator('.r').click();
    await item.locator('button[data-a="hide"]').click();
    const show = item.locator('button[data-a="show"]');
    await expect(show).toHaveText('顯示右側欄');
    await expect(item.locator('button[data-a="hide"]')).toHaveCount(0);
    await page.mouse.move(5, 5); // 移開滑鼠，避免讀到滑鼠所指的顏色
    const look =await show.evaluate((el) => { const s = getComputedStyle(el); return [s.backgroundColor, s.color]; });
    expect(look).toEqual(['rgb(239, 248, 242)', 'rgb(21, 92, 52)']);
    await expect(item.locator('button[data-a="focus"]')).toBeDisabled();
    // 只有此區塊範圍時為「顯示」
    await item.locator('[data-a="scope-block"]').click();
    await expect(item.locator('button[data-a="show"]')).toHaveText('顯示');
  });

  test('FR-12 由展開列顯示右側欄，正文欄回到 620px，復原後再隱藏', async ({ page }) => {
    const item = row(page, '熱門新聞（3 則連結）');
    await item.locator('.r').click();
    await item.locator('button[data-a="hide"]').click();
    expect(await mainWidth(page)).toBe(950);
    await item.locator('button[data-a="show"]').click();
    expect(await isDisplayed(t(page, 'sidebar'))).toBe(true);
    expect(await mainWidth(page)).toBe(620);
    await expect(status(page)).toHaveText('已顯示右側欄');
    await expect(item.locator('button[data-a="hide"]')).toHaveText('隱藏右側欄');
    await btn(page, 'undo').click();
    expect(await isDisplayed(t(page, 'sidebar'))).toBe(false);
    expect(await mainWidth(page)).toBe(950);
  });
});

// ---- panel-design-followups 審查後補的測試 ----
test.describe('顯示的其他情況', () => {
  const colBlock = (page, side) => page.evaluate((side) => {
    const a = window.__dcUI._debug.getAnalysis();
    const col = a.columns.find((c) => c.role === 'side' && c.name.startsWith(side));
    return a.blocks.find((b) => b.columnId === col.id && !b.parentId).name;
  }, side);
  const hideCol = async (page, name) => {
    const item = row(page, name);
    await item.locator('.r').click();
    await item.locator('[data-a="scope-column"]').click();
    await item.locator('button[data-a="hide"]').click();
  };

  test('FR-12 T2 兩側欄都隱藏時顯示右側欄，正文欄依仍隱藏的左側欄重新拉伸', async ({ page }) => {
    await page.goto('/t2-grid.html');
    await openPanel(page);
    const left = await colBlock(page, '左'), right = await colBlock(page, '右');
    const art = () => t(page, 'article').evaluate((el) => Math.round(el.getBoundingClientRect().width));
    await hideCol(page, left);
    const leftOnly = await art();
    await hideCol(page, right);
    expect(await art()).toBeGreaterThan(leftOnly);
    const item = row(page, right); // 隱藏後仍是展開狀態
    await item.locator('button[data-a="show"]').click();
    expect(await isDisplayed(t(page, 'right'))).toBe(true);
    expect(await isDisplayed(t(page, 'left'))).toBe(false);
    expect(await art()).toBe(leftOnly);
  });

  test('FR-12 區塊隨欄位隱藏時，以只有此區塊顯示會被拒絕並說明', async ({ page }) => {
    await page.goto('/t1-news.html');
    await openPanel(page);
    const item = row(page, '熱門新聞（3 則連結）');
    await item.locator('.r').click();
    await item.locator('button[data-a="hide"]').click();
    await item.locator('[data-a="scope-block"]').click();
    await item.locator('button[data-a="show"]').click();
    await expect(status(page)).toHaveText('熱門新聞（3 則連結）是隨所在欄位一起隱藏的，請顯示該欄位或按復原');
    expect(await isDisplayed(t(page, 'sidebar'))).toBe(false);
  });

  test('FR-12 欄位隨上層一起隱藏時，顯示欄位會被拒絕並說明', async ({ page }) => {
    await page.goto('/t1-news.html');
    await openPanel(page);
    const item = row(page, '熱門新聞（3 則連結）');
    await item.locator('.r').click();
    await page.evaluate(() => window.DC.hide(document.querySelector('[data-t="layout"]')));
    await item.locator('[data-a="scope-block"]').click(); // 重畫展開列
    await item.locator('[data-a="scope-column"]').click();
    await item.locator('button[data-a="show"]').click();
    await expect(status(page)).toHaveText('右側欄是隨上層一起隱藏的，請按復原');
    expect(await isDisplayed(t(page, 'sidebar'))).toBe(false);
  });

  test('FR-26 隱藏後又顯示右側欄，儲存提示不再列出', async ({ page }) => {
    await page.goto('/t1-news.html');
    await openPanel(page);
    const item = row(page, '熱門新聞（3 則連結）');
    await item.locator('.r').click();
    await item.locator('button[data-a="hide"]').click();
    await expect(page.locator(`${P} .sprompt`)).toBeVisible();
    await item.locator('button[data-a="show"]').click();
    await expect(page.locator(`${P} .sprompt`)).toBeHidden();
    expect(await page.evaluate(() => window.__dcUI._debug.drafts())).toEqual([]);
    // 復原「顯示」後，隱藏與拉伸再次生效，提示回來
    await btn(page, 'undo').click();
    await expect(page.locator(`${P} .sprompt .d`)).toHaveText('本次有 2 項變更：隱藏右側欄、拉伸正文欄');
  });
});

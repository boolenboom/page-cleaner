// keyboard-and-panel-sizing 驗收：鍵盤操作（UI-09）、縮圖格子的鍵盤操作（FR-24）、面板寬度與收合（UI-10）。
const { injectTest: test, expect, openPanel, t, isDisplayed } = require('../fixtures');

const P = '#dc-host';
const POP = '熱門新聞（3 則連結）';
const row = (page, name) => page.locator(`${P} .item`).filter({ has: page.locator('.nm', { hasText: new RegExp(`^${name.replace(/[()（）]/g, '\\$&')}$`) }) });
const status = (page) => page.locator(`${P} .status`);
const kbHint = (page) => page.locator(`${P} .kbhint`);

/** 目前焦點所在列表列的區塊名稱；焦點不在列表列時為 null */
const focusedRowName = (page) => page.evaluate(() => {
  const a = document.querySelector('#dc-host').shadowRoot.activeElement;
  return a && a.matches('.item > .r') ? a.querySelector('.nm').textContent : null;
});

/** 按 Tab 直到焦點進入分類列表的某一列 */
async function tabIntoList(page) {
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press('Tab');
    if (await focusedRowName(page)) return;
  }
  throw new Error('按 Tab 沒有進入分類列表');
}

/** 以上下鍵把焦點移到指定名稱的列 */
async function arrowTo(page, name) {
  const names = await page.locator(`${P} .item .nm`).allTextContents();
  const cur = names.indexOf(await focusedRowName(page)), target = names.indexOf(name);
  expect(target).toBeGreaterThanOrEqual(0);
  for (let i = 0; i < Math.abs(target - cur); i++) await page.keyboard.press(target > cur ? 'ArrowDown' : 'ArrowUp');
  expect(await focusedRowName(page)).toBe(name);
}

test.describe('鍵盤操作（UI-09，T1）', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/t1-news.html');
    await openPanel(page);
    await expect(page.locator(`${P} .item`).first()).toBeVisible();
  });

  test('UI-09 上下鍵只移動焦點不選取', async ({ page }) => {
    await tabIntoList(page);
    const names = await page.locator(`${P} .item .nm`).allTextContents();
    expect(await focusedRowName(page)).toBe(names[0]);
    // 每個分組同一時間只有一列在 Tab 順序中
    await expect(page.locator(`${P} .item > .r[tabindex="0"]`)).toHaveCount(await page.locator(`${P} .ghead`).count());
    await page.keyboard.press('ArrowDown');
    expect(await focusedRowName(page)).toBe(names[1]);
    await expect(page.locator(`${P} .item.open`)).toHaveCount(0);
    // 第一列再按上鍵停在第一列
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('ArrowUp');
    expect(await focusedRowName(page)).toBe(names[0]);
    // 最後一列再按下鍵停在最後一列
    for (let i = 0; i < names.length + 2; i++) await page.keyboard.press('ArrowDown');
    expect(await focusedRowName(page)).toBe(names[names.length - 1]);
    await expect(page.locator(`${P} .item.open`)).toHaveCount(0);
  });

  test('UI-09 從分組按鈕按 Tab 或上下鍵進到該組的列', async ({ page }) => {
    const groupBtn = (label) => page.locator(`${P} .ghead`).filter({ hasText: label }).locator('.glink');
    const firstOf = async (cat) => page.locator(`${P} .item[data-cat="${cat}"] .nm`).first().textContent();
    const lastOf = async (cat) => page.locator(`${P} .item[data-cat="${cat}"] .nm`).last().textContent();
    // Tab：從「次要內容」的分組按鈕進到該組的第一列
    await groupBtn('次要內容').focus();
    await page.keyboard.press('Tab');
    expect(await focusedRowName(page)).toBe(await firstOf('secondary'));
    // 在組內移到第二列後離開，再從分組按鈕按 Tab 回到剛才那一列
    await page.keyboard.press('ArrowDown');
    const second = await focusedRowName(page);
    expect(second).toBe(await lastOf('secondary'));
    await groupBtn('次要內容').focus();
    await page.keyboard.press('Tab');
    expect(await focusedRowName(page)).toBe(second);
    // 下鍵：分組按鈕到該組第一列
    await groupBtn('導覽').focus();
    await page.keyboard.press('ArrowDown');
    expect(await focusedRowName(page)).toBe(await firstOf('nav'));
    // 上鍵：分組按鈕到上一組最後一列
    await groupBtn('導覽').focus();
    await page.keyboard.press('ArrowUp');
    expect(await focusedRowName(page)).toBe(await lastOf('secondary'));
    await expect(page.locator(`${P} .item.open`)).toHaveCount(0);
  });

  test('UI-09 Enter 選取並展開焦點所在列', async ({ page }) => {
    await tabIntoList(page);
    await arrowTo(page, POP);
    await page.keyboard.press('Enter');
    await expect(row(page, POP)).toHaveClass(/open/);
    expect(await focusedRowName(page)).toBe(POP);
    // 焦點樣式：列表列為 2px 藍色內框
    const outline = await row(page, POP).locator('.r').evaluate((el) => { const s = getComputedStyle(el); return [s.outlineStyle, s.outlineWidth, s.outlineColor, s.outlineOffset]; });
    expect(outline).toEqual(['solid', '2px', 'rgb(31, 95, 214)', '-4px']);
    // 滑鼠點選的按鈕不畫焦點外框
    await page.locator(`${P} [data-tab="page"]`).click();
    expect(await page.locator(`${P} [data-tab="page"]`).evaluate((el) => getComputedStyle(el).outlineStyle)).toBe('none');
  });

  test('UI-09 只用鍵盤選熱門新聞、隱藏右側欄、復原', async ({ page }) => {
    await tabIntoList(page);
    await arrowTo(page, POP);
    await page.keyboard.press('Enter');
    // 鍵帽 H、S、F 在展開列的按鈕上，按鈕文字不含鍵帽
    const ops = row(page, POP).locator('.ops .btn');
    expect(await ops.evaluateAll((bs) => bs.map((b) => b.dataset.key))).toEqual(['H', 'S', 'F']);
    await expect(ops.first()).toHaveText('隱藏右側欄');
    expect(await ops.first().evaluate((b) => getComputedStyle(b, '::after').borderTopColor)).toBe('rgba(255, 255, 255, 0.55)');
    await page.keyboard.press('h');
    expect(await isDisplayed(t(page, 'sidebar'))).toBe(false);
    expect(await focusedRowName(page)).toBe(POP);
    await page.keyboard.press('Control+z');
    expect(await isDisplayed(t(page, 'sidebar'))).toBe(true);
    expect(await focusedRowName(page)).toBe(POP);
    await expect(status(page)).toContainText('已復原');
  });

  test('UI-09 目標已隱藏時 H 顯示', async ({ page }) => {
    await tabIntoList(page);
    await arrowTo(page, POP);
    await page.keyboard.press('Enter');
    await page.keyboard.press('H'); // 大寫也可以
    expect(await isDisplayed(t(page, 'sidebar'))).toBe(false);
    await expect(row(page, POP).locator('.ops .btn').first()).toHaveText('顯示右側欄');
    await page.keyboard.press('h');
    expect(await isDisplayed(t(page, 'sidebar'))).toBe(true);
    await expect(status(page)).toHaveText('已顯示右側欄');
  });

  test('UI-09 沒有展開項目時 H S F 不動作', async ({ page }) => {
    await tabIntoList(page);
    await arrowTo(page, POP);
    for (const k of ['h', 's', 'f']) await page.keyboard.press(k);
    expect(await page.evaluate(() => document.querySelectorAll('[data-dc-hidden], [data-dc-stretch]').length)).toBe(0);
    expect(await page.evaluate(() => window.__dcUI._debug.undoStack.length)).toBe(0);
  });

  test('UI-09 焦點在頁面輸入框時不攔截按鍵', async ({ page }) => {
    // 先用面板隱藏右側欄，留下一個可復原的步驟
    await row(page, POP).locator('.r').click();
    await row(page, POP).locator('[data-a="hide"]').click();
    expect(await isDisplayed(t(page, 'sidebar'))).toBe(false);
    await page.evaluate(() => { const i = document.createElement('input'); i.id = 'kbtest'; document.querySelector('[data-t="article"]').prepend(i); });
    await page.locator('#kbtest').click();
    await page.keyboard.type('hsf');
    await expect(page.locator('#kbtest')).toHaveValue('hsf');
    await page.keyboard.press('Control+z');
    // 復原由輸入框處理，面板的復原紀錄不變、右側欄仍隱藏
    expect(await page.evaluate(() => window.__dcUI._debug.undoStack.length)).toBe(1);
    expect(await isDisplayed(t(page, 'sidebar'))).toBe(false);
  });

  test('UI-09 焦點在列表時顯示快捷鍵提示列', async ({ page }) => {
    await expect(kbHint(page)).toBeHidden();
    await tabIntoList(page);
    await expect(kbHint(page)).toBeVisible();
    await expect(kbHint(page)).toHaveText(/↑↓ 移動\s+Enter 選取\s+H 隱藏\s+S 拉伸\s+F 只保留\s+Ctrl\+Z 復原/);
    expect(await kbHint(page).evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgb(238, 243, 252)');
    // 移動與選取時維持顯示
    await arrowTo(page, POP);
    await page.keyboard.press('Enter');
    await expect(kbHint(page)).toBeVisible();
    // 焦點離開列表就收起
    await page.locator(`${P} [data-tab="page"]`).focus();
    await expect(kbHint(page)).toBeHidden();
    // 滑鼠點列表不顯示
    await row(page, POP).locator('.r').click();
    await expect(kbHint(page)).toBeHidden();
  });
});

test.describe('縮圖格子的鍵盤操作（FR-24，T1）', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/t1-news.html');
    await openPanel(page);
    await expect(page.locator(`${P} .item`).first()).toBeVisible();
  });

  /** 按 Tab 直到焦點落在提示文字為 tip 的縮圖格子；回傳途中經過的元素描述 */
  async function tabToCell(page, tip) {
    const seen = [];
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press('Tab');
      const d = await page.evaluate(() => {
        const a = document.querySelector('#dc-host').shadowRoot.activeElement;
        return a ? { cls: a.className, tip: a.dataset.tip || null } : null;
      });
      seen.push(d);
      if (d && d.tip === tip) return seen;
    }
    throw new Error(`按 Tab 沒有到達縮圖格子「${tip}」`);
  }

  test('FR-24 用鍵盤從整頁縮圖選取區塊', async ({ page }) => {
    // 容器不再是單一圖片，格子對輔助科技是按鈕
    await expect(page.locator(`${P} .tsecs`)).toHaveAttribute('role', 'group');
    await expect(page.locator(`${P} .tsecs .tb[data-tip="${POP}"]`)).toHaveAttribute('role', 'button');
    await tabToCell(page, POP);
    const tip = page.locator(`${P} .tip`);
    await expect(tip).toBeVisible();
    await expect(tip).toHaveText(POP);
    expect(await page.locator(`${P} .tsecs .tb[data-tip="${POP}"]`).evaluate((el) => getComputedStyle(el).outlineColor)).toBe('rgb(31, 95, 214)');
    await page.keyboard.press('Enter');
    await expect(row(page, POP)).toHaveClass(/open/);
    // 重畫後焦點仍在同一格，提示框也還在
    expect(await page.evaluate(() => document.querySelector('#dc-host').shadowRoot.activeElement.dataset.tip)).toBe(POP);
    await expect(tip).toHaveText(POP);
    // 焦點離開格子，提示框收起
    await page.locator(`${P} [data-tab="page"]`).focus();
    await expect(tip).toBeHidden();
  });

  test('FR-24 已隱藏的欄位格不可聚焦', async ({ page }) => {
    await row(page, POP).locator('.r').click();
    await row(page, POP).locator('[data-a="hide"]').click();
    const off = page.locator(`${P} .tsecs .tcol.off`);
    await expect(off).toHaveCount(1);
    await expect(off).toHaveAttribute('aria-label', /（已隱藏）$/);
    await expect(off).toHaveAttribute('role', 'img');
    await expect(off).not.toHaveAttribute('tabindex', /.*/);
    // 從面板開頭一路按 Tab 到第一個列表列，途中不會停在已隱藏的欄位格
    await page.locator(`${P} [data-a="pick"]`).focus();
    const seen = [];
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press('Tab');
      const cls = await page.evaluate(() => { const a = document.querySelector('#dc-host').shadowRoot.activeElement; return a ? a.className : ''; });
      seen.push(cls);
      if (cls === 'r') break;
    }
    expect(seen, JSON.stringify(seen)).toContain('r');
    expect(seen.some((c) => /\btcol\b/.test(c))).toBe(false);
    expect(seen.filter((c) => /\btb\b/.test(c)).length).toBeGreaterThan(0);
  });
});

test.describe('面板寬度（UI-10，T1）', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/t1-news.html');
    await openPanel(page);
    await expect(page.locator(`${P} .item`).first()).toBeVisible();
  });
  const width = (page) => page.evaluate(() => window.__dcUI._debug.panelWidth());
  /** 握把中心（面板內側邊緣中央） */
  const gripAt = async (page) => {
    const b = await page.locator(`${P} .rz`).boundingBox();
    return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  };

  test('UI-10 預設寬 400px', async ({ page }) => {
    expect(await width(page)).toBe(400);
    // 握把預設不顯示，滑鼠移到面板內側邊緣才出現
    await expect(page.locator(`${P} .grip`)).toBeHidden();
    const g = await gripAt(page);
    await page.mouse.move(g.x, g.y - 100);
    await expect(page.locator(`${P} .grip`)).toBeVisible();
    expect(await page.locator(`${P} .grip`).evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgb(255, 255, 255)');
    // 握把在面板左緣中央
    const pb = await page.locator(`${P} .panel`).boundingBox(), gb = await page.locator(`${P} .grip`).boundingBox();
    expect(Math.abs(gb.x + gb.width / 2 - pb.x)).toBeLessThanOrEqual(1);
    expect(gb.width).toBe(8); expect(gb.height).toBe(48);
  });

  test('UI-10 拖曳到極限值被限制在 320 與 600px', async ({ page }) => {
    const g = await gripAt(page);
    const tip = page.locator(`${P} .wtip`);
    await page.mouse.move(g.x, g.y);
    await page.mouse.down();
    await page.mouse.move(g.x - 50, g.y, { steps: 3 });
    expect(await width(page)).toBe(450);
    await expect(tip).toHaveText('寬 450px');
    expect(await page.locator(`${P} .grip`).evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgb(31, 95, 214)');
    await page.mouse.move(g.x - 600, g.y, { steps: 4 });
    expect(await width(page)).toBe(600);
    await expect(tip).toHaveText('寬 600px · 已到最大寬度');
    await page.mouse.move(g.x + 600, g.y, { steps: 4 });
    expect(await width(page)).toBe(320);
    await expect(tip).toHaveText('寬 320px · 已到最小寬度');
    await page.mouse.up();
    await expect(tip).toBeHidden();
    expect(await width(page)).toBe(320);
    // 關閉後再開回到 400px
    await page.evaluate(() => window.__dcUI.toggle());
    await openPanel(page);
    expect(await width(page)).toBe(400);
  });

  test('UI-10 面板在左側時拖曳右緣調寬', async ({ page }) => {
    await page.locator(`${P} .head [data-a="side"]`).click();
    const pb = await page.locator(`${P} .panel`).boundingBox();
    expect(Math.round(pb.x)).toBe(12);
    const g = await gripAt(page);
    expect(Math.abs(g.x - (pb.x + pb.width))).toBeLessThanOrEqual(1);
    await page.mouse.move(g.x, g.y);
    await page.mouse.down();
    await page.mouse.move(g.x + 100, g.y, { steps: 3 });
    await page.mouse.up();
    expect(await width(page)).toBe(500);
    expect(Math.round((await page.locator(`${P} .panel`).boundingBox()).x)).toBe(12);
  });
});

test.describe('窄視窗收合（UI-10，T1）', () => {
  const collapseBtn = (page) => page.locator(`${P} .head [data-a="collapse"]`);
  const fab = (page) => page.locator(`${P} .fab`);
  const hlShown = (page) => page.evaluate(() => [...document.querySelector('#dc-host').shadowRoot.querySelectorAll('.hl, .hl-label, .hl-rule')].filter((x) => x.style.display === 'block').length);

  test('UI-10 視窗 800px 時收合與還原', async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 600 });
    await page.goto('/t1-news.html');
    await openPanel(page);
    await expect(collapseBtn(page)).toBeVisible();
    await expect(collapseBtn(page)).toHaveAttribute('aria-label', '收合到右側邊緣');
    // 隱藏右側欄：熱門新聞與側欄廣告兩個區塊
    await row(page, POP).locator('.r').click();
    await row(page, POP).locator('[data-a="hide"]').click();
    expect(await isDisplayed(t(page, 'sidebar'))).toBe(false);
    const first = page.locator(`${P} .item`).first();
    const firstName = await first.locator('.nm').textContent();
    // 600px 高時列表區很矮（下方有儲存提示），黏住的分組標題會蓋住第一列，改用除錯介面選取
    const firstId = await first.getAttribute('data-block');
    await page.evaluate((id) => window.__dcUI._debug.select(window.__dcUI._debug.getAnalysis().blocks.find((b) => b.id === id).el), firstId);
    await expect(first).toHaveClass(/open/);
    const w = await page.evaluate(() => window.__dcUI._debug.panelWidth());
    expect(await hlShown(page)).toBeGreaterThan(0);

    await collapseBtn(page).click();
    expect(await page.evaluate(() => window.__dcUI._debug.collapsed())).toBe(true);
    await expect(page.locator(`${P} .panel`)).toBeHidden();
    await expect(fab(page)).toBeVisible();
    await expect(fab(page)).toHaveAttribute('aria-label', '展開頁面整理面板，本頁已隱藏 2 個區塊');
    await expect(fab(page).locator('.n')).toHaveText('2');
    const fb = await fab(page).boundingBox();
    expect([Math.round(fb.x + fb.width), Math.round(fb.width), Math.round(fb.height), Math.round(fb.y + fb.height / 2)]).toEqual([800, 40, 156, 300]);
    // 頁面上沒有反白，已隱藏的區塊維持隱藏
    await page.waitForTimeout(100);
    expect(await hlShown(page)).toBe(0);
    expect(await isDisplayed(t(page, 'sidebar'))).toBe(false);
    // 收合後視窗變寬仍維持收合
    await page.setViewportSize({ width: 1000, height: 600 });
    await expect(fab(page)).toBeVisible();
    await page.setViewportSize({ width: 800, height: 600 });

    await fab(page).click();
    expect(await page.evaluate(() => window.__dcUI._debug.collapsed())).toBe(false);
    await expect(page.locator(`${P} .panel`)).toBeVisible();
    await expect(fab(page)).toBeHidden();
    expect(await page.evaluate(() => window.__dcUI._debug.panelWidth())).toBe(w);
    await expect(page.locator(`${P} .item.open .nm`)).toHaveText(firstName);
    expect(await page.evaluate(() => window.__dcUI._debug.undoStack.length)).toBe(1);
    expect(await page.evaluate(() => document.querySelector('#dc-host').shadowRoot.activeElement.dataset.a)).toBe('collapse');
  });

  test('UI-10 面板在左側時收合到左側邊緣', async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 600 });
    await page.goto('/t1-news.html');
    await openPanel(page);
    await page.locator(`${P} .head [data-a="side"]`).click();
    await expect(collapseBtn(page)).toHaveAttribute('aria-label', '收合到左側邊緣');
    await collapseBtn(page).click();
    const fb = await fab(page).boundingBox();
    expect(Math.round(fb.x)).toBe(0);
    await expect(fab(page)).toHaveAttribute('aria-label', '展開頁面整理面板，本頁已隱藏 0 個區塊');
  });

  test('UI-10 寬視窗沒有收合按鈕', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/t1-news.html');
    await openPanel(page);
    await expect(collapseBtn(page)).toBeHidden();
    // 視窗縮小到 900px 以下時出現
    await page.setViewportSize({ width: 899, height: 900 });
    await expect(collapseBtn(page)).toBeVisible();
    await page.setViewportSize({ width: 900, height: 900 });
    await expect(collapseBtn(page)).toBeHidden();
  });
});

test.describe('verify／review 後補的情況', () => {
  const activeInfo = (page) => page.evaluate(() => { const a = document.querySelector('#dc-host').shadowRoot.activeElement; return a ? { a: a.dataset.a || null, cat: a.dataset.cat || null, tip: a.dataset.tip || null } : null; });

  test('UI-09 用鍵盤按分組按鈕後焦點留在按鈕上，Ctrl+Z 可復原', async ({ page }) => {
    await page.goto('/t1-news.html');
    await openPanel(page);
    const g = page.locator(`${P} .ghead`).filter({ hasText: '導覽' }).locator('.glink');
    await g.focus();
    await page.keyboard.press('Enter');
    expect(await isDisplayed(t(page, 'nav'))).toBe(false);
    expect(await activeInfo(page)).toMatchObject({ a: 'batch', cat: 'nav' });
    await page.keyboard.press('Control+z');
    expect(await isDisplayed(t(page, 'nav'))).toBe(true);
  });

  test('UI-09 行寬上限核取方塊用鍵盤聚焦時有焦點框', async ({ page }) => {
    await page.goto('/t1-news.html');
    await openPanel(page);
    const main = page.locator(`${P} .item[data-cat="main"]`).first();
    await main.locator('.r').click();
    await main.locator('[data-a="stretch"]').click();
    const box = page.locator(`${P} .item.open [data-a="measure"]`);
    await page.keyboard.press('Shift'); // 讓瀏覽器以鍵盤操作判斷焦點
    await box.focus();
    expect(await box.evaluate((el) => el.matches(':focus-visible') && getComputedStyle(el).outlineStyle !== 'none')).toBe(true);
  });

  test('FR-24 用鍵盤從畫面縮圖選取區塊（T10）', async ({ page }) => {
    await page.goto('/t10-landing.html');
    await openPanel(page);
    await expect(page.locator(`${P} .vbox`)).toHaveAttribute('role', 'group');
    const cell = page.locator(`${P} .vbox .vb[data-tip="線上客服"]`);
    await expect(cell).toHaveAttribute('role', 'button');
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press('Tab');
      if ((await activeInfo(page))?.tip === '線上客服') break;
    }
    expect((await activeInfo(page)).tip).toBe('線上客服');
    await expect(page.locator(`${P} .tip`)).toHaveText('線上客服');
    await page.keyboard.press('Enter');
    await expect(page.locator(`${P} .item.open .nm`)).toHaveText('線上客服');
  });

  test('UI-10 收合保留拖曳後的寬度；視窗變寬後展開，焦點到關閉按鈕', async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 600 });
    await page.goto('/t1-news.html');
    await openPanel(page);
    const b = await page.locator(`${P} .rz`).boundingBox();
    await page.mouse.move(b.x + 8, b.y + b.height / 2);
    await page.mouse.down();
    await page.mouse.move(b.x + 8 - 100, b.y + b.height / 2, { steps: 3 });
    await page.mouse.up();
    expect(await page.evaluate(() => window.__dcUI._debug.panelWidth())).toBe(500);
    await page.locator(`${P} [data-a="collapse"]`).click();
    await page.setViewportSize({ width: 1000, height: 600 });
    await page.locator(`${P} .fab`).click();
    expect(await page.evaluate(() => window.__dcUI._debug.panelWidth())).toBe(500);
    // 視窗 ≥ 900px 時沒有收合按鈕，焦點改到關閉按鈕
    expect((await activeInfo(page)).a).toBe('close');
  });

  test('UI-10 收合中關閉面板，下次開啟回到展開', async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 600 });
    await page.goto('/t1-news.html');
    await openPanel(page);
    await page.locator(`${P} [data-a="collapse"]`).click();
    await page.evaluate(() => window.__dcUI.toggle());
    await openPanel(page);
    expect(await page.evaluate(() => window.__dcUI._debug.collapsed())).toBe(false);
    await expect(page.locator(`${P} .panel`)).toBeVisible();
    await expect(page.locator(`${P} .fab`)).toBeHidden();
  });

  test('UI-10 框選中收合等同取消框選', async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 600 });
    await page.goto('/t1-news.html');
    await openPanel(page);
    await page.locator(`${P} .head [data-a="pick"]`).click();
    await expect(page.locator(`${P} .shield`)).toBeVisible();
    await page.locator(`${P} [data-a="collapse"]`).click({ force: true });
    await expect(page.locator(`${P} .shield`)).toBeHidden();
    await page.locator(`${P} .fab`).click();
    await expect(page.locator(`${P} .status`)).toHaveText('已取消框選');
  });
});

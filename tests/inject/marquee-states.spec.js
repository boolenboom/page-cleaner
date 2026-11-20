// marquee-and-panel-states 驗收：框選加入區塊（FR-03、AC-04、AC-05、UI-06）、空狀態（UI-03）、分析中（UI-04）。
const { injectTest: test, expect, openPanel, waitAnalysed } = require('../fixtures');

const P = '#dc-host';
const headBtn = (page, a) => page.locator(`${P} .head button[data-a="${a}"]`);
const row = (page, name) => page.locator(`${P} .item`).filter({ has: page.locator('.nm', { hasText: new RegExp(`^${name}$`) }) });
const group = (page, label) => page.locator(`${P} .ghead`).filter({ has: page.locator('.gl', { hasText: new RegExp(`^${label}$`) }) });
const status = (page) => page.locator(`${P} .status`);
const shield = (page) => page.locator(`${P} .shield`);

/** 在頁面上拖曳框出 box 的範圍（內縮幾個像素，避免碰到相鄰元素） */
async function drag(page, box) {
  await page.mouse.move(box.x + 2, box.y + 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width - 4, box.y + box.height - 2, { steps: 4 });
  await page.mouse.up();
}

test.describe('框選（T1）', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/t1-news.html');
    await openPanel(page);
    await expect(page.locator(`${P} .item`).first()).toBeVisible();
  });

  test('AC-04 框住作者列後次要內容多一個區塊，名稱取自標題或位置描述', async ({ page }) => {
    await expect(group(page, '次要內容').locator('.gn')).toHaveText('2');
    const box = await page.locator('article .byline').boundingBox();
    await headBtn(page, 'pick').click();
    await drag(page, box);
    await expect(group(page, '次要內容').locator('.gn')).toHaveText('3');
    // 作者列沒有標題，也不是連結清單或圖片：以位置描述命名（與分析相同的命名順序）
    const added = row(page, '主欄文章開頭的區塊');
    await expect(added.locator('.ps')).toHaveText('主欄 · 框選加入');
    await expect(added).toHaveClass(/open/);
    // 成功列（設計稿 15）
    await expect(status(page)).toHaveText('已加入「主欄文章開頭的區塊」到次要內容');
    await expect(status(page)).toHaveClass('status ok');
    expect(await status(page).evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgb(239, 248, 242)');
  });

  test('FR-03 框選加入的區塊依序以標題、內容類型加數量命名', async ({ page }) => {
    const names = await page.evaluate(() => {
      const art = document.querySelector('article');
      const withHeading = document.createElement('div');
      withHeading.innerHTML = '<h3>延伸閱讀</h3><p>相關研究的說明文字，介紹珊瑚復育的其他方法。</p>';
      const links = document.createElement('div');
      links.innerHTML = '<a href="#a">第一則</a> <a href="#b">第二則</a> <a href="#c">第三則</a>';
      art.append(withHeading, links);
      const a = window.__dcUI._debug.getAnalysis();
      const out = [window.DCAnalyze.nameCustom(withHeading, a), window.DCAnalyze.nameCustom(links, a)];
      withHeading.remove(); links.remove();
      return out;
    });
    expect(names[0]).toEqual({ name: '延伸閱讀', columnId: expect.any(String), position: '主欄 · 框選加入' });
    expect(names[1].name).toBe('3 則連結');
  });

  test('AC-05 框選模式中按 Esc 遮罩消失、列表不變', async ({ page }) => {
    const before = await page.locator(`${P} .list`).innerHTML();
    await headBtn(page, 'pick').click();
    await expect(shield(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(shield(page)).toBeHidden();
    await expect(status(page)).toHaveText('已取消框選');
    await expect(status(page)).toHaveClass('status'); // 一般樣式
    await expect(headBtn(page, 'pick')).not.toHaveAttribute('aria-pressed', 'true');
    expect(await page.locator(`${P} .list`).innerHTML()).toBe(before);
  });

  test('UI-06 框選模式：十字游標、淡色遮罩、狀態列提示 Esc、拖曳時矩形跟著游標', async ({ page }) => {
    await headBtn(page, 'pick').click();
    await expect(headBtn(page, 'pick')).toHaveAttribute('aria-pressed', 'true');
    await expect(status(page)).toHaveText('在頁面上拖曳框出要加入的區域，按 Esc 取消');
    const look = await shield(page).evaluate((el) => { const s = getComputedStyle(el); return { cursor: s.cursor, bg: s.backgroundColor }; });
    expect(look.cursor).toBe('crosshair');
    expect(look.bg).not.toBe('rgba(0, 0, 0, 0)');
    const marquee = page.locator(`${P} .marquee`);
    await page.mouse.move(200, 200);
    await page.mouse.down();
    await page.mouse.move(300, 260, { steps: 3 });
    await expect(marquee).toBeVisible();
    expect(await marquee.evaluate((el) => getComputedStyle(el).borderTopStyle)).toBe('dashed');
    expect(await marquee.boundingBox()).toMatchObject({ x: 200, y: 200, width: 100, height: 60 });
    await page.mouse.move(360, 320, { steps: 3 });
    expect(await marquee.boundingBox()).toMatchObject({ width: 160, height: 120 });
    await page.mouse.up();
    await expect(marquee).toBeHidden();
    await expect(shield(page)).toBeHidden();
  });
});

test.describe('狀態列語氣（T1）', () => {
  test('FR-03 框選模式的狀態列為資訊列', async ({ page }) => {
    await page.goto('/t1-news.html');
    await openPanel(page);
    await headBtn(page, 'pick').click();
    await expect(status(page)).toHaveClass('status info');
    expect(await status(page).evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgb(238, 243, 252)');
    await expect(status(page).locator('.kbd')).toHaveText('Esc');
  });

  test('UI-05 隱藏區塊後狀態列為一般樣式', async ({ page }) => {
    await page.goto('/t1-news.html');
    await openPanel(page);
    await headBtn(page, 'pick').click();
    await page.keyboard.press('Escape');
    await row(page, '相關新聞（3 則連結）').locator('button[data-a="eye"]').click();
    await expect(status(page)).toHaveText('已隱藏相關新聞（3 則連結）');
    await expect(status(page)).toHaveClass('status');
  });
});

test.describe('列表狀態', () => {
  test('UI-03 空白頁面顯示空狀態並可進入框選', async ({ page }) => {
    await page.goto('/t1-news.html');
    await page.evaluate(() => { document.body.innerHTML = ''; });
    await openPanel(page);
    const empty = page.locator(`${P} .list .empty`);
    await expect(empty).toBeVisible();
    await expect(empty.locator('.et')).toHaveText('這個頁面沒有找到可整理的區塊');
    await expect(page.locator(`${P} .layout .v`)).toHaveText('未偵測到欄位');
    await expect(page.locator(`${P} .layout .n`)).toHaveText('0 個區塊');
    await expect(empty.locator('button[data-a="reanalyze"]')).toHaveText('重新分析');
    await empty.locator('button[data-a="pick"]').click();
    await expect(shield(page)).toBeVisible();
    await expect(status(page)).toHaveText('在頁面上拖曳框出要加入的區域，按 Esc 取消');
  });

  test('UI-03 內容晚到時按重新分析後出現列表', async ({ page }) => {
    await page.goto('/t1-news.html');
    await page.evaluate(() => { document.body.innerHTML = ''; });
    await openPanel(page);
    await expect(page.locator(`${P} .list .empty`)).toBeVisible();
    await page.evaluate(() => {
      document.body.innerHTML = '<article style="max-width:640px;margin:40px auto"><h1>晚到的文章標題</h1>'
        + '<p>這是頁面載入後才插入的第一段內容，用來確認重新分析可以找到它，段落要夠長才會被當成正文。</p>'
        + '<p>第二段內容同樣是晚一步出現的文字，測試按下重新分析之後，空狀態會被分類列表取代。</p>'
        + '<p>第三段補足字數，讓分析能判斷這是一篇文章，而不是零散的文字片段或導覽選單。</p></article>';
    });
    await page.locator(`${P} .list .empty button[data-a="reanalyze"]`).click();
    await waitAnalysed(page);
    await expect(page.locator(`${P} .list .empty`)).toHaveCount(0);
    await expect(page.locator(`${P} .item`).first()).toBeVisible();
  });

  test('UI-03 只有絕對定位圖片、沒有文字的頁面不顯示空狀態', async ({ page }) => {
    await page.goto('/t1-news.html');
    await page.evaluate(() => {
      document.body.innerHTML = '<div id="app" style="position:relative;height:600px"><canvas width="800" height="500" style="position:absolute;left:0;top:0"></canvas></div>';
    });
    await openPanel(page);
    await expect(page.locator(`${P} .item`)).toHaveCount(1);
    await expect(page.locator(`${P} .list .empty`)).toHaveCount(0);
  });

  test('UI-04 「分析中」層在 300ms 後才顯示，完成後由結果取代', async ({ page }) => {
    await page.goto('/t1-news.html');
    await openPanel(page);
    // 在同一段程式裡開始分析並讀取狀態：分析在下一個畫面才執行，此時「分析中」層已放上但仍透明
    const s = await page.evaluate(() => {
      window.__dcUI._debug.reanalyze();
      const busy = document.querySelector('#dc-host').shadowRoot.querySelector('.busy');
      const cs = getComputedStyle(busy);
      return { hidden: busy.hidden, text: busy.textContent, duration: cs.animationDuration, opacity: cs.opacity, pending: window.__dcUI._debug.busy() };
    });
    expect(s).toMatchObject({ hidden: false, duration: '0.3s', opacity: '0', pending: true });
    expect(s.text).toContain('分析中');
    await waitAnalysed(page);
    await expect(page.locator(`${P} .busy`)).toBeHidden();
    await expect(page.locator(`${P} .item`).first()).toBeVisible();
  });

  test('UI-04 「分析中」的顯示動畫由合成執行緒執行（分析佔住頁面時仍會出現）', async ({ page, browser }) => {
    // 自動測試拍不到分析中的畫面（截圖要等主執行緒），改由效能追蹤確認動畫沒有被退回主執行緒
    await page.goto('/t1-news.html');
    await openPanel(page);
    await browser.startTracing(page, { categories: ['blink.animations', 'devtools.timeline'] });
    await page.evaluate(() => window.__dcUI._debug.reanalyze());
    await waitAnalysed(page);
    const events = JSON.parse((await browser.stopTracing()).toString()).traceEvents;
    const started = events.filter((e) => e.name === 'Animation' && e.args && e.args.data && e.args.data.displayName === 'dc-reveal');
    expect(started.length).toBeGreaterThan(0);
    // T1 本身沒有動畫，追蹤到的動畫只有面板的顯示與轉圈，兩者都不得退回主執行緒
    const failed = events.filter((e) => e.name === 'Animation' && e.args && e.args.data && 'compositeFailed' in e.args.data);
    expect(failed.map((e) => e.args.data.compositeFailed)).toEqual([]);
  });

  test('UI-04 T3 顯示分析中後出現列表', async ({ page }) => {
    // 以 CPU 降速讓 T3 的分析超過 300ms（這台機器不降速約 150–200ms）
    await page.goto('/t3-large.html');
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await openPanel(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    const run = await page.evaluate(() => window.__dcUI._debug.lastRun());
    expect(run.ms).toBeGreaterThan(300);
    expect(run.busyShown).toBe(true);
    await expect(page.locator(`${P} .busy`)).toBeHidden();
    await expect(page.locator(`${P} .ghead`).first()).toBeVisible();
  });

  test('UI-04 T1 不顯示分析中', async ({ page }) => {
    await page.goto('/t1-news.html');
    await openPanel(page);
    const run = await page.evaluate(() => window.__dcUI._debug.lastRun());
    expect(run.busyShown).toBe(false);
    await expect(page.locator(`${P} .busy`)).toBeHidden();
  });
});

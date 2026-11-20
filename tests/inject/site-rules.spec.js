// readable-site-rules 驗收：網站規則 v2（依類別／依欄位／依區塊）、自動套用、規則分頁、重新指定、清除確認、儲存提示。
// 涵蓋 AC-21、24、25、26、33、34，FR-17、18、19、21、23，UI-11、12。
// inject 模式以 injectApply() 模擬 content script（lib.js、Readability.js、analyze.js、apply.js），
// 記憶體儲存區存在 sessionStorage，重新載入後仍保留。AC-22、23 的載入時間在 extension 模式測。
const { injectTest: test, expect, openPanel, injectApply, memRules, t, isDisplayed } = require('../fixtures');

const P = '#dc-host';
const btn = (page, a) => page.locator(`${P} button[data-a="${a}"]`).first();
const row = (page, name) => page.locator(`${P} .item`).filter({ has: page.locator('.nm', { hasText: new RegExp(`^${name.replace(/[()（）]/g, '\\$&')}$`) }) });
const group = (page, label) => page.locator(`${P} .ghead`).filter({ has: page.locator('.gl', { hasText: new RegExp(`^${label}$`) }) });
const ruleRow = (page, name) => page.locator(`${P} .rule`).filter({ has: page.locator('.rn b', { hasText: new RegExp(`^${name.replace(/[()（）]/g, '\\$&')}$`) }) });
const shown = (page, name) => isDisplayed(t(page, name));
const width = (page, name) => t(page, name).evaluate((el) => Math.round(el.getBoundingClientRect().width));

let seq = 0;
/** 建立一條 v2 規則（測試用） */
function rule(action, target, extra = {}) {
  const name = target.kind === 'category' ? '所有廣告' : target.name;
  return { id: 'test' + (++seq), action, label: { hide: '隱藏', stretch: '拉伸', focus: '只保留' }[action] + name, target,
    path: null, createdAt: '2026-11-10T08:00:00.000Z', lastAppliedAt: null, ...extra };
}
const v2 = (rules, paused = false) => ({ version: 2, paused, rules });
const RIGHT = { kind: 'column', role: 'side', side: 'right', section: null, name: '右側欄', width: 300, sels: ['body > div > aside'] };
const MAIN = { kind: 'column', role: 'main', side: null, section: null, name: '正文欄', width: 620, sels: ['body > div > main'] };
const ADS = { kind: 'category', category: 'ad' };

/** 寫入規則後重新載入，模擬下次造訪：content scripts 自動套用 */
async function visit(page, url, rules) {
  await page.goto(url);
  if (rules) await memRules.set(page, rules);
  await page.reload();
  await injectApply(page);
}

// ---------- 儲存（FR-17） ----------
test.describe('儲存', () => {
  test('AC-21 四種操作存成依類別、依欄位隱藏、依欄位拉伸、依區塊四條規則，再存一次不重複', async ({ page }) => {
    await page.goto('/t1-news.html');
    await openPanel(page);
    await group(page, '廣告').locator('.glink').click();
    await row(page, '熱門新聞（3 則連結）').locator('.r').click();
    await page.locator(`${P} .item.open button[data-a="hide"]`).click(); // 預設作用範圍為整個右側欄
    await row(page, '相關新聞（3 則連結）').locator('.r').click();
    await page.locator(`${P} .item.open button[data-a="hide"]`).click(); // 正文欄內預設只有此區塊
    await btn(page, 'save').click();
    await expect.poll(async () => ((await memRules.get(page)) || { rules: [] }).rules.length).toBe(4);
    const { version, rules } = await memRules.get(page);
    expect(version).toBe(2);
    expect(rules.map((r) => [r.target.kind, r.action, r.label])).toEqual([
      ['category', 'hide', '隱藏所有廣告'],
      ['column', 'hide', '隱藏右側欄'],
      ['column', 'stretch', '拉伸正文欄'],
      ['block', 'hide', '隱藏相關新聞（3 則連結）'],
    ]);
    expect(rules[1].target).toMatchObject({ role: 'side', side: 'right', width: 300 });
    expect(rules[2].measure).toBe(true);
    expect(rules[3].target.text.length).toBeGreaterThan(0);
    await btn(page, 'save').click();
    await expect(page.locator(`${P} .status`)).toContainText('共有 4 條規則');
    expect((await memRules.get(page)).rules).toHaveLength(4);
    // 「這個頁面」分頁不出現選擇器（UI-14）
    expect(await page.locator(`${P} [data-view="page"]`).innerText()).not.toMatch(/body >|nth-of-type/);
  });

  test('FR-17 T1 頁首只保留存成含所有元素的依欄位規則', async ({ page }) => {
    await page.goto('/t1-news.html');
    await openPanel(page);
    const header = await page.evaluate(() => window.__dcUI._debug.getAnalysis().columns.find((c) => c.role === 'header').els.length);
    await page.evaluate(() => window.__dcUI._debug.select(document.querySelector('[data-t="header"]')));
    await expect(page.locator(`${P} .item.open .seg [aria-checked="true"]`)).toHaveText('整個頁首');
    await page.locator(`${P} .item.open button[data-a="focus"]`).click();
    const drafts = await page.evaluate(() => window.__dcUI._debug.drafts());
    expect(drafts).toHaveLength(1);
    expect(drafts[0]).toMatchObject({ action: 'focus', label: '只保留頁首', target: { kind: 'column', role: 'header' } });
    expect(drafts[0].target.sels).toHaveLength(header);
  });

  test('FR-17 v0.1 規則自動遷移為依區塊規則', async ({ page }) => {
    await visit(page, '/news/', [{ sel: '#popular', action: 'hide' }]);
    const data = await memRules.get(page);
    expect(data.version).toBe(2);
    expect(data.rules).toHaveLength(1);
    expect(data.rules[0]).toMatchObject({ action: 'hide', target: { kind: 'block', sel: '#popular', text: '' } });
    expect(await page.locator('#popular').getAttribute('data-dc-hidden')).toBe('');
  });

  test('AC-33 兩項操作後按只用這次，提示消失且無規則', async ({ page }) => {
    await page.goto('/t1-news.html');
    await openPanel(page);
    const prompt = page.locator(`${P} .sprompt`);
    await expect(prompt).toBeHidden();
    await row(page, '熱門新聞（3 則連結）').locator('.r').click();
    await page.locator(`${P} .item.open button[data-a="hide"]`).click();
    await expect(prompt).toBeVisible();
    await expect(prompt.locator('.d')).toHaveText('本次有 2 項變更：隱藏右側欄、拉伸正文欄');
    // 位置：狀態列之後、復原列之前（UI-01）
    const ys = await Promise.all(['.status', '.sprompt', '.bar'].map((s) => page.locator(`${P} ${s}`).evaluate((el) => el.getBoundingClientRect().top)));
    expect(ys[0] < ys[1] && ys[1] < ys[2]).toBe(true);
    await btn(page, 'prompt-dismiss').click();
    await expect(prompt).toBeHidden();
    await row(page, '相關新聞（3 則連結）').locator('.r').click();
    await page.locator(`${P} .item.open button[data-a="hide"]`).click();
    await expect(prompt).toBeHidden(); // 本次開啟期間不再出現
    expect(await memRules.get(page)).toBeUndefined();
  });

  test('FR-26 按提示的儲存為網站規則後提示消失', async ({ page }) => {
    await page.goto('/t1-news.html');
    await openPanel(page);
    await row(page, '熱門新聞（3 則連結）').locator('.r').click();
    await page.locator(`${P} .item.open button[data-a="hide"]`).click();
    await btn(page, 'prompt-save').click();
    await expect(page.locator(`${P} .sprompt`)).toBeHidden();
    await expect.poll(async () => ((await memRules.get(page)) || { rules: [] }).rules.length).toBe(2);
  });
});

// ---------- 自動套用（FR-18） ----------
test.describe('自動套用', () => {
  test('FR-18 依欄位規則在 class 改名後仍找到右側欄', async ({ page }) => {
    // 規則記錄的選擇器已失效（網站改了 class 與結構），以角色、側邊與寬度找回右側欄
    await page.goto('/t1-news.html');
    await page.evaluate(() => { const s = document.querySelector('[data-t="sidebar"]'); s.className = 'rail-2026'; });
    await memRules.set(page, v2([rule('hide', { ...RIGHT, sels: ['.sidebar'] })]));
    await injectApply(page);
    expect(await shown(page, 'sidebar')).toBe(false);
    expect(await shown(page, 'article')).toBe(true);
  });

  test('FR-18 拉伸規則重新載入後正文欄為 950px 且保留行寬上限', async ({ page }) => {
    await visit(page, '/t1-news.html', v2([rule('hide', RIGHT), rule('stretch', MAIN, { measure: true })]));
    expect(await shown(page, 'sidebar')).toBe(false);
    expect(await width(page, 'main-col')).toBe(950);
    const vw = await page.evaluate(() => document.documentElement.clientWidth);
    expect(await width(page, 'main-col')).toBeLessThan(vw);
    expect(await t(page, 'main-col').getAttribute('data-dc-measure')).toBe('');
    const p = await page.locator('[data-t="article"] p').first().evaluate((el) => el.getBoundingClientRect().width);
    expect(p).toBeLessThan(950);
  });

  test('FR-18 依欄位的隱藏規則本身不拉伸正文欄', async ({ page }) => {
    await visit(page, '/t1-news.html', v2([rule('hide', RIGHT)]));
    expect(await shown(page, 'sidebar')).toBe(false);
    expect(await width(page, 'main-col')).toBe(620);
  });

  test('FR-18 T10 依段落位置找到第 3 段左欄，其他兩欄仍顯示', async ({ page }) => {
    await page.goto('/t10-landing.html');
    await openPanel(page);
    const target = await page.evaluate(() => {
      const a = window.__dcUI._debug.getAnalysis();
      return window.DC.columnTarget(a.columns.find((c) => c.name === '第 3 段 · 左欄'), a);
    });
    expect(target).toMatchObject({ role: 'section', side: null, section: { index: 3, col: 1, cols: 3 }, name: '第 3 段 · 左欄' });
    await visit(page, '/t10-landing.html', v2([rule('hide', { ...target, sels: ['#gone'] })]));
    expect([await shown(page, 'card-free'), await shown(page, 'card-count'), await shown(page, 'card-weekly')]).toEqual([false, true, true]);
  });

  test('FR-18 T13 沒有主欄時拉伸規則找不到目標', async ({ page }) => {
    await visit(page, '/t13-link-paras.html', v2([rule('stretch', { ...MAIN, sels: ['body > main'] }, { measure: true })]));
    expect(await page.locator('[data-dc-stretch]').count()).toBe(0);
    const st = await page.evaluate(() => window.__dcApply.status().rules[0]);
    expect(st.found).toBe(false);
    await openPanel(page);
    await page.locator(`${P} [data-tab="rules"]`).click();
    await expect(ruleRow(page, '正文欄').locator('.rs')).toHaveText('本頁找不到，網站可能改版');
  });

  test('FR-21 改版後依區塊規則找不到目標', async ({ page }) => {
    await page.goto('/news/');
    const text = await page.locator('#popular').evaluate((el) => el.textContent.replace(/\s+/g, '').slice(0, 40));
    await visit(page, '/news/?redesign=1', v2([rule('hide', { kind: 'block', name: '熱門新聞（3 則連結）', sel: '#popular', text })]));
    const st = await page.evaluate(() => window.__dcApply.status().rules[0]);
    expect(st).toMatchObject({ found: false, count: 0 });
    expect(await page.locator('[data-dc-hidden]').count()).toBe(0);
  });

  test('FR-18 依區塊規則的文字指紋不符時不套用', async ({ page }) => {
    await visit(page, '/news/', v2([rule('hide', { kind: 'block', name: '熱門新聞', sel: '#popular', text: '別的內容' })]));
    expect(await page.locator('#popular').getAttribute('data-dc-hidden')).toBeNull();
  });

  test('AC-34 限定 /news/ 的規則不套用到 /about', async ({ page }) => {
    const rules = v2([rule('hide', { ...RIGHT, sels: ['[data-t="sidebar"]'] }, { path: '/news/' })]);
    await visit(page, '/about', rules);
    expect(await shown(page, 'sidebar')).toBe(true);
    await page.goto('/news/');
    await injectApply(page);
    expect(await shown(page, 'sidebar')).toBe(false);
  });
});

// ---------- 網站規則分頁（FR-19、UI-12） ----------
test.describe('網站規則分頁', () => {
  const three = () => v2([
    rule('hide', ADS),
    rule('hide', RIGHT),
    rule('hide', { kind: 'block', name: '相關新聞（3 則連結）', sel: '[data-t="related"]', text: '' }, { lastAppliedAt: '2026-11-08T03:00:00.000Z' }),
  ]);

  test('AC-24 三條規則刪除一條後重新載入只套用兩條', async ({ page }) => {
    await visit(page, '/t1-news.html', three());
    await openPanel(page);
    await expect(page.locator(`${P} .tab .count`)).toHaveText('3');
    await page.locator(`${P} [data-tab="rules"]`).click();
    const rows = page.locator(`${P} .rule`);
    await expect(rows).toHaveCount(3);
    await expect(rows.locator('.rn b')).toHaveText(['所有廣告', '右側欄', '相關新聞（3 則連結）']);
    await expect(rows.locator('.chip')).toHaveText(['隱藏', '隱藏', '隱藏']);
    // 依區塊規則顯示最後一次生效的日期（apply.js 在這次載入套用時更新）
    await expect(rows.locator('.rd')).toHaveText(['依類別 · 本頁符合 2 個區塊', '版面欄位 · 含熱門新聞、側欄廣告', /^區塊 · 最後一次生效：\d{4}-\d{2}-\d{2}$/]);
    await expect(rows.locator('.rs')).toHaveText(['生效中', '生效中', '生效中']);
    await expect(page.locator(`${P} .n-ok`)).toHaveText('3');
    await expect(page.locator(`${P} .n-bad`)).toHaveText('0');
    await ruleRow(page, '右側欄').locator('button[data-a="rule-del"]').click();
    await expect(rows).toHaveCount(2);
    await expect(page.locator(`${P} .tab .count`)).toHaveText('2');
    await page.reload();
    await injectApply(page);
    expect(await shown(page, 'sidebar')).toBe(true);
    expect(await shown(page, 'related')).toBe(false);
    expect(await shown(page, 'side-ad')).toBe(false);
    expect((await memRules.get(page)).rules).toHaveLength(2);
  });

  test('UI-12 未展開技術細節時分頁不出現選擇器；滑鼠所指的規則展開並在頁面標出目標', async ({ page }) => {
    await visit(page, '/t1-news.html', three());
    await openPanel(page);
    await page.locator(`${P} [data-tab="rules"]`).click();
    const view = page.locator(`${P} [data-view="rules"]`);
    expect(await view.innerText()).not.toMatch(/data-t|body >|\[|選擇器/);
    const r = ruleRow(page, '相關新聞（3 則連結）');
    await r.hover();
    await expect(r.locator('.rx')).toBeVisible();
    await expect(r.locator('.rx')).toContainText('適用頁面');
    await expect(r.locator('.rx')).toContainText('建立時間2026-11-10');
    expect(await view.innerText()).not.toMatch(/data-t|選擇器/);
    await r.locator('button[data-a="tech"]').click();
    await expect(r.locator('.tech')).toContainText('選擇器：[data-t="related"]');
    // 頁面反白：所有廣告有 2 個目標，但已隱藏的目標沒有位置可標；未隱藏的熱門新聞（無規則）不標
    await page.locator(`${P} [data-tab="page"]`).click();
    await row(page, '相關新聞（3 則連結）').locator('button[data-a="eye"]').click(); // 顯示，讓目標有位置
    await page.locator(`${P} [data-tab="rules"]`).click();
    await ruleRow(page, '相關新聞（3 則連結）').hover();
    await expect(page.locator(`${P} .hl-rule`).first()).toBeVisible();
    const box = await page.locator(`${P} .hl-rule`).first().boundingBox();
    const tr = await t(page, 'related').boundingBox();
    expect(Math.abs(box.x + 3 - tr.x)).toBeLessThan(2);
  });

  test('AC-34 在分頁改為只限 /news/，/about 不套用', async ({ page }) => {
    await visit(page, '/news/2026/bus', v2([rule('hide', { ...RIGHT, sels: ['[data-t="sidebar"]'] })]));
    expect(await shown(page, 'sidebar')).toBe(false);
    await openPanel(page);
    await page.locator(`${P} [data-tab="rules"]`).click();
    const r = ruleRow(page, '右側欄');
    await r.hover();
    await r.locator('button[data-a="path-limit"]').click();
    await expect(r.locator('.rx')).toContainText('只限 /news/');
    expect((await memRules.get(page)).rules[0].path).toBe('/news/');
    await page.goto('/about');
    await injectApply(page);
    expect(await shown(page, 'sidebar')).toBe(true);
    await page.goto('/news/');
    await injectApply(page);
    expect(await shown(page, 'sidebar')).toBe(false);
  });

  test('FR-19 暫停自動套用後重新載入右側欄顯示，規則仍保留', async ({ page }) => {
    await visit(page, '/t1-news.html', v2([rule('hide', RIGHT)]));
    await openPanel(page);
    await page.locator(`${P} [data-tab="rules"]`).click();
    const sw = page.locator(`${P} [data-a="pause"]`);
    await expect(sw).toHaveAttribute('aria-checked', 'true');
    await sw.click();
    await expect(sw).toHaveAttribute('aria-checked', 'false');
    expect(await shown(page, 'sidebar')).toBe(true); // 不需重新整理即恢復
    await page.reload();
    await injectApply(page);
    expect(await shown(page, 'sidebar')).toBe(true);
    await openPanel(page);
    await page.locator(`${P} [data-tab="rules"]`).click();
    await expect(page.locator(`${P} .rule`)).toHaveCount(1);
    await expect(page.locator(`${P} .rule .rs`)).toHaveText('已暫停自動套用');
  });

  test('AC-26 T7 改版後重新指定，規則由找不到變為生效中', async ({ page }) => {
    await page.goto('/news/');
    const text = await page.locator('#popular').evaluate((el) => el.textContent.replace(/\s+/g, '').slice(0, 40));
    await visit(page, '/news/?redesign=1', v2([rule('hide', { kind: 'block', name: '熱門新聞（3 則連結）', sel: '#popular', text })]));
    await openPanel(page);
    await page.locator(`${P} [data-tab="rules"]`).click();
    const r = ruleRow(page, '熱門新聞（3 則連結）');
    await expect(r.locator('.rs')).toHaveText('本頁找不到，網站可能改版');
    await expect(r).toHaveClass(/broken/);
    await expect(page.locator(`${P} .n-bad`)).toHaveText('1');
    await r.locator('button[data-a="reassign"]').click();
    await expect(page.locator(`${P} .shield`)).toBeVisible();
    // 停在網站規則分頁（設計稿 16）
    await expect(page.locator(`${P} [data-tab="rules"]`)).toHaveAttribute('aria-selected', 'true');
    await expect(r).toHaveClass(/reassigning/);
    await expect(r.locator('.rs')).toHaveText('在頁面上框出這條規則的新目標');
    await expect(page.locator(`${P} .rbar .rstatus`)).toHaveText('按 Esc 取消重新指定');
    await expect(page.locator(`${P} .head button[data-a="pick"]`)).toHaveAttribute('aria-pressed', 'true');
    const box = await page.locator('.trending').boundingBox();
    await page.mouse.move(box.x + 4, box.y + 4);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width - 4, box.y + box.height - 4, { steps: 4 });
    await page.mouse.up();
    await expect(r.locator('.rs')).toHaveText('生效中');
    await expect(page.locator(`${P} [data-tab="rules"]`)).toHaveAttribute('aria-selected', 'true');
    expect(await isDisplayed(page.locator('.trending'))).toBe(false);
    const saved = (await memRules.get(page)).rules[0];
    expect(saved).toMatchObject({ action: 'hide', label: '隱藏熱門新聞（3 則連結）', path: null, target: { kind: 'block', name: '熱門新聞（3 則連結）' } });
    expect(saved.target.sel).not.toBe('#popular');
  });

  test('AC-25 清除並重新載入後頁面恢復原狀、儲存區無資料', async ({ page }) => {
    await visit(page, '/t1-news.html', three());
    await openPanel(page);
    await page.locator(`${P} [data-tab="rules"]`).click();
    await btn(page, 'clear').click();
    await expect(page.locator(`${P} .dlg-t`)).toHaveText('刪除 localhost 的 3 條規則？');
    await btn(page, 'clear-confirm').click();
    await expect(page.locator(`${P} .dlg`)).toBeHidden();
    await expect(page.locator(`${P} .rule`)).toHaveCount(0);
    await expect(page.locator(`${P} .tab .count`)).toHaveText('0');
    expect(await page.locator('[data-dc-hidden]').count()).toBe(0); // 本頁效果立即還原
    expect(await memRules.get(page)).toBeUndefined();
    await page.reload();
    await injectApply(page);
    expect(await page.locator('[data-dc-hidden]').count()).toBe(0);
  });

  test('UI-11 取消清除時規則保留', async ({ page }) => {
    await visit(page, '/t1-news.html', three());
    await openPanel(page);
    await page.locator(`${P} [data-tab="rules"]`).click();
    await btn(page, 'clear').click();
    await btn(page, 'clear-cancel').click();
    await expect(page.locator(`${P} .dlg`)).toBeHidden();
    await expect(page.locator(`${P} .rule`)).toHaveCount(3);
    expect((await memRules.get(page)).rules).toHaveLength(3);
    // 焦點回到「清除全部規則」
    expect(await page.evaluate(() => document.querySelector('#dc-host').shadowRoot.activeElement.dataset.a)).toBe('clear');
  });

  test('UI-11 確認視窗：標題、預設焦點、Tab 循環', async ({ page }) => {
    await visit(page, '/t1-news.html', three());
    await openPanel(page);
    await page.locator(`${P} [data-tab="rules"]`).click();
    await btn(page, 'clear').click();
    const dlg = page.locator(`${P} .dlg`);
    await expect(dlg).toBeVisible();
    await expect(dlg.locator('[role="dialog"]')).toHaveAttribute('aria-modal', 'true');
    await expect(dlg.locator('.dlg-t')).toHaveText('刪除 localhost 的 3 條規則？');
    await expect(dlg.locator('p')).toHaveText('刪除後，下次造訪不會再自動套用，這個頁面也會恢復原狀。這個動作無法復原。');
    await expect(btn(page, 'clear-confirm')).toHaveText('刪除 3 條規則');
    const focused = () => page.evaluate(() => document.querySelector('#dc-host').shadowRoot.activeElement.dataset.a);
    expect(await focused()).toBe('clear-cancel');
    await page.keyboard.press('Tab');
    expect(await focused()).toBe('clear-confirm');
    await page.keyboard.press('Tab');
    expect(await focused()).toBe('clear-cancel');
    // 遮罩蓋住整個面板
    const [veil, panel] = await Promise.all([dlg.boundingBox(), page.locator(`${P} .panel`).boundingBox()]);
    expect(Math.abs(veil.height - panel.height)).toBeLessThan(3);
  });

  test('UI-11 Esc 關閉確認視窗', async ({ page }) => {
    await visit(page, '/t1-news.html', three());
    await openPanel(page);
    await page.locator(`${P} [data-tab="rules"]`).click();
    await btn(page, 'clear').click();
    await page.keyboard.press('Escape');
    await expect(page.locator(`${P} .dlg`)).toBeHidden();
    await expect(page.locator(`${P} .rule`)).toHaveCount(3);
    expect(await page.evaluate(() => document.querySelector('#dc-host').shadowRoot.activeElement.dataset.a)).toBe('clear');
  });

  test('UI-12 沒有規則時顯示空狀態，回到這個頁面切換分頁', async ({ page }) => {
    await visit(page, '/t1-news.html', three());
    await openPanel(page);
    await page.locator(`${P} [data-tab="rules"]`).click();
    await btn(page, 'clear').click();
    await btn(page, 'clear-confirm').click();
    const empty = page.locator(`${P} .rempty`);
    await expect(empty).toBeVisible();
    await expect(empty.locator('.et')).toHaveText('這個網域還沒有規則');
    await expect(page.locator(`${P} .stats`)).toBeHidden();
    await expect(btn(page, 'clear')).toBeDisabled();
    await expect(page.locator(`${P} .rbar .rstatus`)).toHaveText('已刪除 3 條規則');
    await expect(page.locator(`${P} .rbar .rstatus`)).toHaveClass(/ok/);
    await expect(page.locator(`${P} .rbar .hint`)).toBeHidden();
    await empty.locator('button[data-a="rules-back"]').click();
    await expect(page.locator(`${P} [data-tab="page"]`)).toHaveAttribute('aria-selected', 'true');
  });

  test('FR-19 滑鼠移到目標已隱藏的規則上顯示說明、不畫反白', async ({ page }) => {
    await visit(page, '/t1-news.html', three());
    await openPanel(page);
    await page.locator(`${P} [data-tab="rules"]`).click();
    const r = ruleRow(page, '右側欄');
    await expect(r.locator('.rh')).toBeHidden(); // 滑鼠沒指著時不顯示
    await r.hover();
    await expect(r.locator('.rh')).toBeVisible();
    await expect(r.locator('.rh')).toHaveText('目標已隱藏，頁面上沒有位置可以標出');
    await expect(r.locator('.mk')).toHaveCount(0);
    await expect(page.locator(`${P} .hl-rule:visible`)).toHaveCount(0);
  });

  test('FR-21 重新指定可按取消，規則維持失效', async ({ page }) => {
    await page.goto('/news/');
    const text = await page.locator('#popular').evaluate((el) => el.textContent.replace(/\s+/g, '').slice(0, 40));
    await visit(page, '/news/?redesign=1', v2([rule('hide', { kind: 'block', name: '熱門新聞（3 則連結）', sel: '#popular', text })]));
    await openPanel(page);
    await page.locator(`${P} [data-tab="rules"]`).click();
    const r = ruleRow(page, '熱門新聞（3 則連結）');
    await r.locator('button[data-a="reassign"]').click();
    await r.locator('button[data-a="reassign-cancel"]').click();
    await expect(page.locator(`${P} .shield`)).toBeHidden();
    await expect(r.locator('.rs')).toHaveText('本頁找不到，網站可能改版');
    await expect(page.locator(`${P} .rbar .rstatus`)).toHaveText('已取消重新指定');
    await expect(page.locator(`${P} [data-tab="rules"]`)).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator(`${P} .head button[data-a="pick"]`)).not.toHaveAttribute('aria-pressed', 'true');
    // Esc 也可取消
    await r.locator('button[data-a="reassign"]').click();
    await page.keyboard.press('Escape');
    await expect(page.locator(`${P} .shield`)).toBeHidden();
    await expect(page.locator(`${P} .rbar .rstatus`)).toHaveText('已取消重新指定');
  });
});

// ---------- 面板接手規則拉伸的正文欄（FR-23） ----------
test('FR-23 正文欄由規則拉伸時隱藏左側欄仍預覽擴展寬度', async ({ page }) => {
  await page.goto('/t2-grid.html');
  await openPanel(page);
  const rules = await page.evaluate(() => {
    const a = window.__dcUI._debug.getAnalysis();
    const col = (role, x) => a.columns.filter((c) => c.role === role).sort((p, q) => (x ? q.rect.x - p.rect.x : p.rect.x - q.rect.x))[0];
    return [window.DC.columnTarget(col('side', true), a), window.DC.columnTarget(col('main'), a)];
  });
  rules[1].name = '正文欄';
  await visit(page, '/t2-grid.html', v2([rule('hide', rules[0]), rule('stretch', rules[1], { measure: true })]));
  expect(await width(page, 'article')).toBe(240 + 24 + 640);
  await openPanel(page);
  const left = page.locator(`${P} .item`).filter({ hasText: '本文目錄' });
  await left.locator('.r').click();
  await expect(left.locator('.pv')).toHaveText('隱藏後正文欄可從 904px 擴展到 1168px');
  await left.locator('button[data-a="hide"]').click();
  expect(await width(page, 'article')).toBe(1168);
  await page.locator(`${P} button[data-a="undo"]`).click();
  expect(await width(page, 'article')).toBe(904);
});

// ---------- 失敗處理與狀態同步（verify、review 後補） ----------
// ---------- panel-design-followups 審查後補的測試 ----------
test.describe('清除與重新指定的失敗、關閉面板', () => {
  const redesign = async (page) => {
    await page.goto('/news/');
    const text = await page.locator('#popular').evaluate((el) => el.textContent.replace(/\s+/g, '').slice(0, 40));
    await visit(page, '/news/?redesign=1', v2([rule('hide', { kind: 'block', name: '熱門新聞（3 則連結）', sel: '#popular', text })]));
    await openPanel(page);
    await page.locator(`${P} [data-tab="rules"]`).click();
    return ruleRow(page, '熱門新聞（3 則連結）');
  };

  test('UI-11 清除失敗時關閉確認視窗、規則保留、底列說明', async ({ page }) => {
    await page.goto('/t1-news.html');
    await memRules.set(page, v2([rule('hide', ADS), rule('hide', RIGHT)]));
    await page.reload();
    await injectApply(page);
    await openPanel(page);
    await page.locator(`${P} [data-tab="rules"]`).click();
    // 刪除全部規則時儲存區移除這個網域的資料：讓它失敗
    await page.evaluate(() => { window.chrome.storage.local.remove = async () => { throw new Error('無法寫入'); }; window.chrome.storage.local.set = async () => { throw new Error('無法寫入'); }; });
    await btn(page, 'clear').click();
    await btn(page, 'clear-confirm').click();
    await expect(page.locator(`${P} .dlg`)).toBeHidden();
    await expect(page.locator(`${P} .rbar .rstatus`)).toHaveText('清除失敗：無法寫入');
    await expect(page.locator(`${P} .rule`)).toHaveCount(2);
  });

  test('FR-21 重新指定時儲存失敗，規則列回到一般樣式並說明', async ({ page }) => {
    const r = await redesign(page);
    await page.evaluate(() => { window.chrome.storage.local.set = async () => { throw new Error('無法寫入'); }; });
    await r.locator('button[data-a="reassign"]').click();
    const box = await page.locator('.trending').boundingBox();
    await page.mouse.move(box.x + 4, box.y + 4);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width - 4, box.y + box.height - 4, { steps: 4 });
    await page.mouse.up();
    await expect(page.locator(`${P} .rbar .rstatus`)).toHaveText('儲存失敗：無法寫入');
    await expect(r).not.toHaveClass(/reassigning/);
    await expect(r.locator('.rs')).toHaveText('本頁找不到，網站可能改版');
  });

  test('FR-21 重新指定中關閉面板，重新開啟時底列不留提示', async ({ page }) => {
    const r = await redesign(page);
    await r.locator('button[data-a="reassign"]').click();
    await expect(page.locator(`${P} .rbar .rstatus`)).toHaveText('按 Esc 取消重新指定');
    await page.evaluate(() => window.__dcUI.toggle()); // 關閉
    await openPanel(page); // 再開啟
    await page.locator(`${P} [data-tab="rules"]`).click();
    await expect(page.locator(`${P} .rbar .rstatus`)).toHaveText('');
    await expect(page.locator(`${P} .rbar .hint`)).toBeVisible();
    await expect(page.locator(`${P} .shield`)).toBeHidden();
  });
});

test.describe('失敗處理與同步', () => {
  test('FR-17 儲存區寫入失敗時狀態列顯示儲存失敗，不建立規則', async ({ page }) => {
    await page.goto('/t1-news.html');
    await openPanel(page);
    await page.evaluate(() => { window.chrome.storage.local.set = async () => { throw new Error('配額已滿'); }; });
    await row(page, '熱門新聞（3 則連結）').locator('button[data-a="eye"]').click();
    await btn(page, 'save').click();
    await expect(page.locator(`${P} .status`)).toHaveText('儲存失敗：配額已滿');
    await expect(page.locator(`${P} .tab .count`)).toHaveText('0');
  });

  test('FR-18 分析失敗時依類別規則找不到目標，依區塊規則照常套用', async ({ page }) => {
    await visit(page, '/t1-news.html', v2([
      rule('hide', ADS),
      rule('hide', { kind: 'block', name: '相關新聞（3 則連結）', sel: '[data-t="related"]', text: '' }),
    ]));
    // 重新載入並讓分析拋出錯誤，再注入 content scripts（analyze.js 不覆寫已存在的 DCAnalyze）
    await page.reload();
    await page.evaluate(() => { window.DCAnalyze = { analyze() { throw new Error('分析失敗'); } }; });
    await injectApply(page);
    expect(await shown(page, 'related')).toBe(false);
    expect(await shown(page, 'side-ad')).toBe(true);
    const st = await page.evaluate(() => window.__dcApply.status().rules.map((r) => r.found));
    expect(st).toEqual([false, true]);
  });

  test('FR-19 刪除規則時保留其他分頁剛存的規則', async ({ page }) => {
    await visit(page, '/t1-news.html', v2([rule('hide', ADS), rule('hide', RIGHT)]));
    await openPanel(page);
    await page.locator(`${P} [data-tab="rules"]`).click();
    await expect(page.locator(`${P} .rule`)).toHaveCount(2);
    // 面板開著時，另一個分頁存了一條新規則
    const extra = rule('hide', { kind: 'block', name: '相關新聞（3 則連結）', sel: '[data-t="related"]', text: '' });
    await page.evaluate(async (r) => {
      const k = 'dc:localhost';
      const d = (await window.chrome.storage.local.get(k))[k];
      d.rules.push(r);
      await window.chrome.storage.local.set({ [k]: d });
    }, extra);
    await ruleRow(page, '右側欄').locator('button[data-a="rule-del"]').click();
    await expect(page.locator(`${P} .rule`)).toHaveCount(2);
    expect((await memRules.get(page)).rules.map((r) => DCname(r))).toEqual(['所有廣告', '相關新聞（3 則連結）']);
  });

  test('FR-19 面板接手規則拉伸後暫停自動套用：右側欄回到原位，正文欄依新的隱藏狀態重新拉伸', async ({ page }) => {
    await page.goto('/t2-grid.html');
    await openPanel(page);
    const targets = await page.evaluate(() => {
      const a = window.__dcUI._debug.getAnalysis();
      const side = a.columns.filter((c) => c.role === 'side').sort((p, q) => q.rect.x - p.rect.x)[0];
      return [window.DC.columnTarget(side, a), window.DC.columnTarget(a.columns.find((c) => c.role === 'main'), a)];
    });
    const original = await t(page, 'right').boundingBox();
    await visit(page, '/t2-grid.html', v2([rule('hide', targets[0]), rule('stretch', { ...targets[1], name: '正文欄' }, { measure: true })]));
    await openPanel(page);
    const left = page.locator(`${P} .item`).filter({ hasText: '本文目錄' });
    await left.locator('.r').click();
    await left.locator('button[data-a="hide"]').click();
    expect(await width(page, 'article')).toBe(1168);
    await page.locator(`${P} [data-tab="rules"]`).click();
    await page.locator(`${P} [data-a="pause"]`).click();
    await expect(page.locator(`${P} [data-a="pause"]`)).toHaveAttribute('aria-checked', 'false');
    expect(await shown(page, 'right')).toBe(true);
    expect(await width(page, 'article')).toBe(240 + 24 + 640); // 只有左側欄（本次）隱藏
    const now = await t(page, 'right').boundingBox();
    expect([Math.round(now.x), Math.round(now.y)]).toEqual([Math.round(original.x), Math.round(original.y)]);
  });
});

/** 規則顯示名稱（與 DC.targetName 相同） */
function DCname(r) { return r.target.kind === 'category' ? '所有廣告' : r.target.name; }

// dark-mode 驗收：面板依系統配色切換淺色與深色，文字對比度符合 WCAG AA（NFR-10；設計稿 19～22）。
const { injectTest: test, expect, openPanel, injectApply, memRules } = require('../fixtures');

const P = '#dc-host';
const POP = '熱門新聞（3 則連結）';
const row = (page, name) => page.locator(`${P} .item`).filter({ has: page.locator('.nm', { hasText: new RegExp(`^${name.replace(/[()（）]/g, '\\$&')}$`) }) });
const css = (loc, prop) => loc.evaluate((el, p) => getComputedStyle(el)[p], prop);

/** 規則分頁用的規則：一條依類別、一條依欄位、一條找不到目標的依區塊（失效規則列） */
const RULES = {
  version: 2, paused: false, rules: [
    { id: 'd1', action: 'hide', label: '隱藏所有廣告', target: { kind: 'category', category: 'ad' }, path: null, createdAt: '2026-11-10T08:00:00.000Z', lastAppliedAt: null },
    { id: 'd2', action: 'hide', label: '隱藏右側欄', target: { kind: 'column', role: 'side', side: 'right', section: null, name: '右側欄', width: 300, sels: ['body > div > aside'] }, path: null, createdAt: '2026-11-10T08:00:00.000Z', lastAppliedAt: null },
    { id: 'd3', action: 'hide', label: '隱藏訂閱彈窗', target: { kind: 'block', name: '訂閱彈窗', sel: '#no-such-thing', text: '訂閱' }, path: null, createdAt: '2026-11-10T08:00:00.000Z', lastAppliedAt: null },
  ],
};

/**
 * 計算面板內所有可見、非停用元素的文字對比度，回傳低於 4.5:1 的項目。
 * 字色依元素與祖先的 opacity 混到背景上；背景往上找到第一個不透明的底色（半透明的一路疊上去）。
 */
function lowContrast(page) {
  return page.evaluate(() => {
    const root = document.querySelector('#dc-host').shadowRoot;
    const parse = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const v = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: v[0], g: v[1], b: v[2], a: v.length > 3 ? v[3] : 1 }; };
    const over = (top, bot) => ({ r: top.r * top.a + bot.r * (1 - top.a), g: top.g * top.a + bot.g * (1 - top.a), b: top.b * top.a + bot.b * (1 - top.a), a: 1 });
    const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
    const lum = (c) => 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
    const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
    const parentOf = (el) => el.parentElement;
    // 面板內的元素都在有底色的容器裡；找不到不透明底色時回傳 null，由呼叫端記為失敗，不假設成白底
    const bgOf = (el) => {
      const layers = [];
      for (let e = el; e; e = parentOf(e)) {
        const c = parse(getComputedStyle(e).backgroundColor);
        if (c && c.a > 0) { layers.push(c); if (c.a >= 1) break; }
      }
      if (!layers.length || layers[layers.length - 1].a < 1) return null;
      let bg = layers[layers.length - 1];
      for (let i = layers.length - 2; i >= 0; i--) bg = over(layers[i], bg);
      return bg;
    };
    const opacityOf = (el) => { let o = 1; for (let e = el; e; e = parentOf(e)) o *= Number(getComputedStyle(e).opacity); return o; };
    const visible = (el) => {
      if (!el.getClientRects().length) return false;
      for (let e = el; e; e = parentOf(e)) { const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden') return false; }
      return true;
    };
    const bad = [];
    let checked = 0;
    for (const el of root.querySelectorAll('*')) {
      if (el.closest('style, svg')) continue;
      const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      if (!own || !visible(el) || el.closest('button:disabled')) continue;
      const bg = bgOf(el);
      if (!bg) { bad.push(`${el.textContent.trim().slice(0, 20)}（${el.className || el.tagName}）找不到不透明底色`); continue; }
      const fg = parse(getComputedStyle(el).color);
      const shown = over({ ...fg, a: fg.a * opacityOf(el) }, bg);
      const r = ratio(shown, bg);
      checked++;
      if (r < 4.5) bad.push(`${el.textContent.trim().slice(0, 20)}（${el.className || el.tagName}）${r.toFixed(2)}`);
    }
    return { checked, bad };
  });
}

for (const scheme of ['light', 'dark']) {
  test.describe(`${scheme} 配色`, () => {
    test.use({ colorScheme: scheme });

    if (scheme === 'dark') {
      test('NFR-10 深色模式下面板使用深色配色', async ({ page }) => {
        await page.goto('/t1-news.html');
        await openPanel(page);
        await row(page, POP).locator('.r').click();
        expect(await css(page.locator(`${P} .panel`), 'backgroundColor')).toBe('rgb(28, 30, 34)');
        expect(await css(page.locator(`${P} .panel`), 'color')).toBe('rgb(236, 237, 239)');
        const pri = row(page, POP).locator('.ops .btn-pri');
        expect(await css(pri, 'backgroundColor')).toBe('rgb(138, 180, 248)');
        expect(await css(pri, 'color')).toBe('rgb(14, 27, 51)');
        expect(await css(page.locator(`${P} .ghead.g-secondary .gl`), 'color')).toBe('rgb(240, 200, 120)'); // 次要內容字色
        expect(await css(page.locator(`${P} .item.open`), 'backgroundColor')).toBe('rgb(51, 38, 27)'); // 選取列底
        expect(await css(page.locator(`${P} .vbox`), 'backgroundColor')).toBe('rgb(32, 34, 38)'); // 縮圖底
        const keycap = await row(page, POP).locator('.ops .btn[data-key="F"]').evaluate((el) => getComputedStyle(el, '::after').backgroundColor);
        expect(keycap).toBe('rgb(42, 45, 51)'); // 鍵帽底 #2A2D33
      });

      test('NFR-10 深色模式下頁面反白跟著面板配色', async ({ page }) => {
        await page.goto('/t1-news.html');
        const before = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
        await openPanel(page);
        await row(page, POP).locator('.r').click();
        expect(await css(page.locator(`${P} .hl-sel`), 'borderTopColor')).toBe('rgb(240, 149, 74)');
        const label = page.locator(`${P} .hl-label`);
        await expect(label).toBeVisible();
        expect(await css(label, 'backgroundColor')).toBe('rgb(240, 149, 74)');
        expect(await css(label, 'color')).toBe('rgb(27, 29, 33)');
        expect(await css(page.locator(`${P} .hl-scope`), 'borderTopColor')).toBe('rgb(240, 149, 74)');
        // 滑鼠所指：藍色虛線、沒有填色（設計稿 19）；只檢查樣式，不需要實際出現
        expect(await css(page.locator(`${P} .hl-hover`), 'borderTopColor')).toBe('rgb(138, 180, 248)');
        expect(await css(page.locator(`${P} .hl-hover`), 'backgroundColor')).toBe('rgba(0, 0, 0, 0)');
        expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe(before);
      });
    } else {
      test('NFR-10 淺色模式維持設計稿配色', async ({ page }) => {
        await page.goto('/t1-news.html');
        await openPanel(page);
        await row(page, POP).locator('.r').click();
        expect(await css(page.locator(`${P} .panel`), 'backgroundColor')).toBe('rgb(255, 255, 255)');
        expect(await css(page.locator(`${P} .panel`), 'color')).toBe('rgb(27, 29, 33)');
        const pri = row(page, POP).locator('.ops .btn-pri');
        expect(await css(pri, 'backgroundColor')).toBe('rgb(31, 95, 214)');
        expect(await css(pri, 'color')).toBe('rgb(255, 255, 255)');
        expect(await css(page.locator(`${P} .hl-sel`), 'borderTopColor')).toBe('rgb(194, 86, 12)');
      });
    }

    test(`NFR-10 圖示、焦點外框、選取線對背景至少 3:1（${scheme}）`, async ({ page }) => {
      await page.goto('/t1-news.html');
      await openPanel(page);
      const bad = await page.evaluate(() => {
        const cs = getComputedStyle(document.querySelector('#dc-host'));
        const hex = (n) => { const v = cs.getPropertyValue(n).trim(); return [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16)); };
        const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
        const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
        const ratio = (a, b) => { const x = lum(hex(a)), y = lum(hex(b)); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
        // 類別圖示畫在分組標題列（--sub）；焦點外框畫在面板底與選取列上；選取線畫在選取列與面板底上
        const pairs = [];
        for (const c of ['main', 'secondary', 'nav', 'ad']) pairs.push([`--${c}-ic`, '--sub'], [`--${c}-ic`, '--bg']);
        pairs.push(['--pri', '--bg'], ['--pri', '--selbg'], ['--sel', '--bg'], ['--sel', '--selbg']);
        return pairs.map(([f, b]) => [f, b, ratio(f, b)]).filter(([, , r]) => r < 3).map(([f, b, r]) => `${f} 對 ${b}：${r.toFixed(2)}`);
      });
      expect(bad).toEqual([]);
    });

    test(`NFR-10 兩種配色的文字對比度符合 WCAG AA（${scheme}）`, async ({ page }) => {
      // 這個頁面：展開的列、縮圖、分類列表
      await page.goto('/t1-news.html');
      await openPanel(page);
      await row(page, POP).locator('.r').click();
      let res = await lowContrast(page);
      expect(res.checked).toBeGreaterThan(20);
      expect(res.bad, '這個頁面').toEqual([]);

      // 網站規則：生效、找不到目標、展開的規則細節；再開清除確認
      await page.goto('/t1-news.html');
      await injectApply(page);
      await memRules.set(page, RULES);
      await page.reload();
      await injectApply(page);
      await openPanel(page);
      await page.locator(`${P} [data-tab="rules"]`).click();
      await expect(page.locator(`${P} .rule.broken`)).toHaveCount(1);
      await page.locator(`${P} .rule`).first().hover();
      res = await lowContrast(page);
      expect(res.bad, '網站規則').toEqual([]);
      await page.locator(`${P} button[data-a="clear"]`).click();
      await expect(page.locator(`${P} .dlg`)).toBeVisible();
      res = await lowContrast(page);
      expect(res.bad, '清除確認').toEqual([]);

      // 空狀態
      await page.goto('/t1-news.html');
      await page.evaluate(() => { document.body.innerHTML = ''; });
      await openPanel(page);
      await expect(page.locator(`${P} .list .empty`)).toBeVisible();
      res = await lowContrast(page);
      expect(res.bad, '空狀態').toEqual([]);
    });
  });
}

// 階段 0 驗收：v0.1 原型現有功能在 T1 上跑過一次（inject 模式）。
// 這些測試鎖定的是 v0.1 的行為（DOM 樹狀圖、只作用在選取元素）。階段 2、3 改寫介面與操作後，
// 這個檔案會由對應 AC 的新測試取代；屆時刪除本檔，不要為了讓它通過而保留舊行為。
const { injectTest: test, expect, openPanel, t, panelButton, snapshot, elementCount, isDisplayed } = require('../fixtures');

/** 以 v0.1 的除錯介面選取頁面元素（樹狀圖必須已建立） */
async function selectEl(page, name) {
  const ok = await page.evaluate((n) => window.__dcUI._debug.select(document.querySelector(`[data-t="${n}"]`)), name);
  expect(ok, `樹狀圖中找不到 ${name}`).toBe(true);
}

/**
 * 樹狀圖中某一列。字串比對整列文字（標籤、class、標記）；正規式比對該列的內容預覽（第二行），
 * 因為父節點的預覽也包含子節點的文字，用預覽找子節點時要整行比對。
 */
const row = (page, match) => {
  const rows = page.locator('#dc-host .node');
  return (typeof match === 'string'
    ? rows.filter({ hasText: match })
    : rows.filter({ has: page.locator('.l2', { hasText: match }) })).first();
};

test.beforeEach(async ({ page }) => {
  await page.goto('/t1-news.html');
  await openPanel(page);
  await panelButton(page, 'page').click(); // 整頁分析
  await expect(page.locator('#dc-host .status')).toContainText('已分析');
});

test('面板只有一個，再觸發一次會關閉 (FR-01)', async ({ page }) => {
  const host = page.locator('#dc-host');
  await expect(host).toHaveCount(1);
  await expect(page.locator('#dc-host .panel')).toBeVisible();
  await openPanel(page); // 再按一次工具列圖示
  await expect(host).toHaveCount(1);
  expect(await host.evaluate((el) => el.style.display)).toBe('none');
  await openPanel(page);
  await expect(host).toHaveCount(1);
  await expect(page.locator('#dc-host .panel')).toBeVisible();
});

test('面板位置可左右切換 (FR-02)', async ({ page }) => {
  const x = () => page.locator('#dc-host .panel').evaluate((el) => el.getBoundingClientRect().x);
  expect(await x()).toBeGreaterThan(700);
  await panelButton(page, 'side').click();
  expect(await x()).toBeLessThan(100);
  await panelButton(page, 'side').click();
  expect(await x()).toBeGreaterThan(700);
});

test('Readability 判定文章為正文 (FR-09)', async ({ page }) => {
  const isArticle = await page.evaluate(() => window.__dcUI._debug.getMain() === document.querySelector('[data-t="article"]'));
  expect(isArticle).toBe(true);
});

test('廣告判定：側欄 300×250 與文中「廣告」標記 (FR-10)', async ({ page }) => {
  // v0.1 樹狀圖預設展開兩層，先展開右側欄
  await row(page, '.sidebar').locator('.tg').click();
  await expect(row(page, /^300 × 250$/)).toContainText('廣告?');
  // 主欄 → 文章 → 文中廣告
  await row(page, '.main-col').locator('.tg').click();
  await page.locator('#dc-host .node').filter({ has: page.locator('.tag', { hasText: /^article$/ }) }).first().locator('.tg').click();
  await expect(row(page, /^廣告 贊助商訊息$/)).toContainText('廣告?');
  // 熱門新聞不是廣告
  await expect(row(page, /^熱門新聞 颱風/)).not.toContainText('廣告?');
});

test('導覽判定：頁首與頁尾 (FR-11)', async ({ page }) => {
  await expect(row(page, /^範例新聞 首頁 國際 科技 財經$/)).toContainText('導覽');
  await expect(row(page, /^版權所有/)).toContainText('導覽');
});

test('隱藏以屬性實作、不移除節點，可復原 (FR-12、FR-16、ADR-003)', async ({ page }) => {
  const before = await snapshot(page);
  const count = await elementCount(page);
  await selectEl(page, 'sidebar');
  await panelButton(page, 'hide').click();

  const side = t(page, 'sidebar');
  await expect(side).toHaveAttribute('data-dc-hidden', '');
  expect(await isDisplayed(side)).toBe(false);
  expect(await elementCount(page)).toBe(count);
  await expect(page.locator('#dc-host .status')).toContainText('已隱藏');

  await panelButton(page, 'undo').click();
  expect(await snapshot(page)).toEqual(before);
  await expect(panelButton(page, 'undo')).toBeDisabled();
});

test('拉伸：隱藏右側欄後主欄吃下空出的寬度，沒有水平捲軸 (FR-13，v0.1 行為)', async ({ page }) => {
  await selectEl(page, 'sidebar');
  await panelButton(page, 'hide').click();
  await selectEl(page, 'main-col');
  await panelButton(page, 'stretch').click();

  const width = await t(page, 'main-col').evaluate((el) => el.getBoundingClientRect().width);
  // v0.1 會一路解除到與視窗同寬（v1 的 AC-16 要求停在 950px，階段 3 處理）
  expect(width).toBeGreaterThan(620);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  await expect(t(page, 'main-col')).toHaveAttribute('data-dc-stretch', '');
});

test('只保留文章：其他區塊全部隱藏 (FR-15)', async ({ page }) => {
  await selectEl(page, 'article');
  await panelButton(page, 'focus').click();
  for (const name of ['header', 'sidebar', 'related', 'footer']) {
    expect(await isDisplayed(t(page, name)), name).toBe(false);
  }
  expect(await isDisplayed(t(page, 'article'))).toBe(true);
  // 文章內部（包含文中廣告）不受影響
  expect(await isDisplayed(t(page, 'inline-ad'))).toBe(true);
});

test('隱藏、拉伸、只保留後按復原三次，每次撤銷一步並回到原狀 (FR-16)', async ({ page }) => {
  const s0 = await snapshot(page);
  await selectEl(page, 'sidebar');
  await panelButton(page, 'hide').click();
  const s1 = await snapshot(page);
  await selectEl(page, 'main-col');
  await panelButton(page, 'stretch').click();
  const s2 = await snapshot(page);
  await selectEl(page, 'article');
  await panelButton(page, 'focus').click();
  expect(await snapshot(page)).not.toEqual(s2);

  await panelButton(page, 'undo').click();
  expect(await snapshot(page)).toEqual(s2);
  await panelButton(page, 'undo').click();
  expect(await snapshot(page)).toEqual(s1);
  await panelButton(page, 'undo').click();
  expect(await snapshot(page)).toEqual(s0);
  await expect(panelButton(page, 'undo')).toBeDisabled();
});

test('全部還原回到開啟面板時的狀態，復原變為停用 (FR-16)', async ({ page }) => {
  const s0 = await snapshot(page);
  await expect(panelButton(page, 'undo')).toBeDisabled();
  await expect(panelButton(page, 'reset')).toBeDisabled();
  for (const name of ['related', 'sidebar']) {
    await selectEl(page, name);
    await panelButton(page, 'hide').click();
  }
  await selectEl(page, 'main-col');
  await panelButton(page, 'stretch').click();
  await panelButton(page, 'reset').click();
  expect(await snapshot(page)).toEqual(s0);
  await expect(panelButton(page, 'undo')).toBeDisabled();
});

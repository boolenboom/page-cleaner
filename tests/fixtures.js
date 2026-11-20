// 共用的 Playwright fixture 與工具函式。
const path = require('path');
const base = require('@playwright/test');
const { chromium, expect } = base;

const APP = path.join(__dirname, '..', 'app');
// 開面板時注入的檔案：直接讀 background.js，避免兩邊不一致
const PANEL_FILES = (() => {
  const src = require('fs').readFileSync(path.join(APP, 'background.js'), 'utf8');
  const m = src.match(/files:\s*\[([^\]]+)\]/);
  if (!m) throw new Error('background.js 找不到 files 清單');
  return [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]);
})();

// ---------- inject 模式 ----------
// 在一般分頁裡直接注入 app/ 的腳本（main world）。
// content.js 的儲存功能需要 chrome.storage，這裡給一個記憶體版本。
const injectTest = base.test.extend({
  page: async ({ page }, use) => {
    await page.addInitScript(() => {
      if (window.chrome && window.chrome.storage) return;
      // 存在 sessionStorage，同一分頁重新載入後仍保留（模擬網站規則跨頁面載入）
      let mem = {};
      try { mem = JSON.parse(sessionStorage.getItem('__dcMem') || '{}'); } catch { mem = {}; }
      const persist = () => { try { sessionStorage.setItem('__dcMem', JSON.stringify(mem)); } catch { /* 無法寫入時只留在記憶體 */ } };
      const local = {
        async get(key) { return key in mem ? { [key]: structuredClone(mem[key]) } : {}; },
        async set(obj) { Object.assign(mem, structuredClone(obj)); persist(); },
        async remove(key) { delete mem[key]; persist(); },
      };
      window.chrome = Object.assign(window.chrome || {}, { storage: { local } });
      window.__memStorage = mem;
    });
    await use(page);
  },
});

/** manifest 宣告的 content scripts（lib.js、Readability.js、analyze.js、apply.js） */
const CONTENT_FILES = JSON.parse(require('fs').readFileSync(path.join(APP, 'manifest.json'), 'utf8')).content_scripts[0].js;

/** 模擬 content script：注入 manifest 的 content scripts，讓 apply.js 套用網站規則（FR-18） */
async function injectApply(page) {
  for (const f of CONTENT_FILES) await page.addScriptTag({ path: path.join(APP, f) });
  await page.waitForFunction(() => !!window.__dcApply);
}

/** inject 模式寫入網站規則（記憶體儲存區，重新載入後仍保留） */
const memRules = {
  set: (page, value) => page.evaluate((v) => window.chrome.storage.local.set({ 'dc:localhost': v }), value),
  get: (page) => page.evaluate(async () => (await window.chrome.storage.local.get('dc:localhost'))['dc:localhost']),
};

/** 開啟面板（等同按下工具列圖示）。再呼叫一次會切換開關。 */
async function openPanel(page) {
  for (const f of PANEL_FILES) await page.addScriptTag({ path: path.join(APP, f) });
  await waitAnalysed(page);
}

/** 等面板的分析完成（分析在放上「分析中」層的下一個畫面才執行，UI-04） */
async function waitAnalysed(page) {
  await page.waitForFunction(() => !!window.__dcUI && !window.__dcUI._debug.busy());
}

// ---------- extension 模式 ----------
// 以「載入未封裝項目」的方式載入 app/，headless 也可以；要看畫面時用 npm run test:headed。
// 瀏覽器：預設用 Playwright 內建的 Chromium（channel 'chromium'）。品牌版 Chrome 137 起不接受
// --load-extension，不能用。內建 Chromium 無法啟動時（例如部分 Windows 環境出現
// side-by-side 設定錯誤）改用系統的 Edge，並在主控台提示。可用環境變數 PW_EXT_CHANNEL 指定。
let fallbackWarned = false;
async function launchWithExtension(headless) {
  const opts = (channel) => ({
    channel,
    headless,
    viewport: { width: 1440, height: 900 },
    args: [`--disable-extensions-except=${APP}`, `--load-extension=${APP}`],
  });
  if (process.env.PW_EXT_CHANNEL) return chromium.launchPersistentContext('', opts(process.env.PW_EXT_CHANNEL));
  try {
    return await chromium.launchPersistentContext('', opts('chromium'));
  } catch (err) {
    if (!fallbackWarned) {
      fallbackWarned = true;
      console.warn(`[測試] 內建 Chromium 無法啟動（${err.message.split('\n')[0]}），改用 Edge（msedge）`);
    }
    return chromium.launchPersistentContext('', opts('msedge'));
  }
}

const extTest = base.test.extend({
  context: async ({ headless }, use) => {
    const context = await launchWithExtension(headless);
    await use(context);
    await context.close();
  },
  serviceWorker: async ({ context }, use) => {
    let [sw] = context.serviceWorkers();
    if (!sw) sw = await context.waitForEvent('serviceworker');
    await use(sw);
  },
  extensionId: async ({ serviceWorker }, use) => {
    await use(serviceWorker.url().split('/')[2]);
  },
  page: async ({ context }, use) => {
    const page = context.pages()[0] || (await context.newPage());
    await use(page);
  },
});

/**
 * 在擴充功能模式下開關面板：在背景 service worker 裡對目前分頁執行與 background.js 相同的注入。
 * Playwright 無法點擊工具列圖示，也無法觸發瀏覽器層級的快捷鍵，所以用這個方式代替。
 */
async function toggleExtPanel(serviceWorker, page) {
  await page.bringToFront();
  await serviceWorker.evaluate(async (files) => {
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files });
  }, PANEL_FILES);
}

/** 讀寫擴充功能的 chrome.storage.local */
const storage = {
  get: (sw, key) => sw.evaluate(async (k) => (await chrome.storage.local.get(k))[k], key),
  set: (sw, obj) => sw.evaluate((o) => chrome.storage.local.set(o), obj),
  clear: (sw) => sw.evaluate(() => chrome.storage.local.clear()),
};

// ---------- 共用工具 ----------

/** 以 data-t 找頁面元素 */
const t = (page, name) => page.locator(`[data-t="${name}"]`).first();

/** 面板內的按鈕（Playwright 的 CSS 定位會穿透 open shadow root） */
const panelButton = (page, action) => page.locator(`#dc-host button[data-a="${action}"]`);

/**
 * 取得頁面狀態快照：每個元素的 style 屬性、工具加上的 data-dc-* 屬性與尺寸。
 * 用於比對「復原後與操作前完全一致」（AC-19、AC-20）。不含面板本身與工具注入的樣式表。
 */
function snapshot(page) {
  return page.evaluate(() => {
    const out = [];
    for (const el of document.body.querySelectorAll('*')) {
      if (el.closest('#dc-host') || el.id === 'dc-style') continue;
      const r = el.getBoundingClientRect();
      const dc = [...el.attributes].filter((a) => a.name.startsWith('data-dc-')).map((a) => a.name).join(',');
      out.push(`${el.tagName}|${el.getAttribute('style') || ''}|${dc}|${Math.round(r.x)},${Math.round(r.y)},${Math.round(r.width)},${Math.round(r.height)}`);
    }
    return out;
  });
}

/** 頁面元素數量（不含面板與工具注入的樣式表），用來確認沒有移除節點（ADR-003） */
const elementCount = (page) => page.evaluate(() =>
  [...document.querySelectorAll('*')].filter((el) => !el.closest('#dc-host') && el.id !== 'dc-style').length);

/** 元素是否顯示在畫面上 */
const isDisplayed = (locator) => locator.evaluate((el) => el.getClientRects().length > 0);

module.exports = { injectTest, extTest, expect, openPanel, waitAnalysed, injectApply, memRules, CONTENT_FILES, toggleExtPanel, storage, t, panelButton, snapshot, elementCount, isDisplayed };

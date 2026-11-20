// 頁面載入時自動套用此網站已儲存的規則（FR-18），並在頁面動態變化時（無限捲動、SPA 換頁）重新套用。
// 套用順序：依區塊規則（不需分析，最快生效）→ 分析一次 → 依欄位的隱藏與只保留 → 依類別 → 拉伸。
// 拉伸以欄位為單位、停在原本的版面容器（DC.stretchColumn），所以要在所有隱藏之後。
// 面板（content.js）與這裡在同一個 isolated world，透過 window.__dcApply 取得狀態與撤除效果。
(() => {
  if (window.__dcApply) return;
  const DC = window.DC;
  const REAPPLY_DELAY = 400;     // 頁面變動後的防抖
  const ANALYSIS_INTERVAL = 1000; // 重新分析的最短間隔（分析成本較高，見 iconoir-analysis-fixes 的效能紀錄）

  let data = { version: 2, paused: false, rules: [] };
  let effects = [];               // 依套用順序記錄的 { ruleId, undo }
  const results = new Map();      // ruleId → { found, count }
  let stretched = null;           // { el, ruleId }：由規則拉伸的正文欄
  let lastAnalysisAt = -Infinity;
  let observer = null;
  let timer = null;
  let pendingAdded = [];
  const timings = {};             // 測試與實作說明用：各階段完成時間（performance.now()）

  const active = () => (data.paused ? [] : data.rules.filter(DC.pathMatches));
  const needsAnalysis = (rules) => rules.some((r) => r.target && r.target.kind !== 'block');

  /** 記錄規則這一次套用的結果（每次套用都覆寫，目標被移除後會回報找不到） */
  function record(rule, els) {
    results.set(rule.id, { found: els.length > 0, count: els.length });
  }

  function applyHideOrFocus(rule, els) {
    if (!els.length) return;
    if (rule.action === 'focus') {
      const u = DC.focusMany(els); // 重跑以處理動態新增的兄弟元素
      if (u) effects.push({ ruleId: rule.id, undo: u.undo });
      return;
    }
    for (const el of els) {
      const u = DC.hide(el);
      if (u) effects.push({ ruleId: rule.id, undo: u.undo });
    }
  }

  function applyStretch(rule, analysis) {
    const els = DC.resolveTarget(rule, analysis);
    const el = els[0];
    if (!el) { record(rule, []); return; }
    if (el.hasAttribute(DC.STRETCH)) { record(rule, [el]); return; } // 已拉伸（本次或面板）
    const container = DC.layoutContainer(analysis);
    const s = DC.canStretchColumn(el, container) ? DC.stretchColumn(el, container) : null;
    if (!s) { record(rule, []); return; }
    const m = rule.measure ? DC.setMeasure(el, true) : null;
    const undo = () => { if (m) m.undo(); s.undo(); if (stretched && stretched.el === el) stretched = null; };
    effects.push({ ruleId: rule.id, undo });
    stretched = { el, ruleId: rule.id };
    record(rule, [el]);
  }

  function analyze() {
    lastAnalysisAt = performance.now();
    try { return window.DCAnalyze ? window.DCAnalyze.analyze() : null; } catch { return null; }
  }

  /** 套用一次；withAnalysis 為 false 時只套用依區塊規則 */
  function run(withAnalysis) {
    const rules = active();
    for (const r of rules.filter((x) => x.target && x.target.kind === 'block')) {
      const els = DC.resolveTarget(r, null);
      record(r, els);
      if (r.action === 'stretch') {
        // v0.1 遷移來的拉伸規則：維持舊的拉伸方式
        for (const el of els) { const u = DC.stretch(el); if (u) effects.push({ ruleId: r.id, undo: u.undo }); }
      } else applyHideOrFocus(r, els);
    }
    if (!timings.blocks) timings.blocks = performance.now();
    if (!withAnalysis || !needsAnalysis(rules)) return;
    const analysis = analyze();
    if (!timings.analyzed) timings.analyzed = performance.now();
    const nonBlock = rules.filter((x) => x.target && x.target.kind !== 'block');
    const order = [
      ...nonBlock.filter((x) => x.target.kind === 'column' && x.action !== 'stretch'),
      ...nonBlock.filter((x) => x.target.kind === 'category'),
    ];
    for (const r of order) {
      const els = DC.resolveTarget(r, analysis);
      record(r, els);
      applyHideOrFocus(r, els);
    }
    for (const r of nonBlock.filter((x) => x.target.kind === 'column' && x.action === 'stretch')) applyStretch(r, analysis);
    if (!timings.columns) timings.columns = performance.now();
  }

  /** 第一次套用後，把有找到目標的規則記下最後生效時間 */
  async function stampApplied() {
    const now = new Date().toISOString();
    const ids = new Set([...results].filter(([, v]) => v.found).map(([k]) => k));
    if (!ids.size) return;
    try {
      const fresh = await DC.loadRules();
      let changed = false;
      for (const r of fresh.rules) if (ids.has(r.id)) { r.lastAppliedAt = now; changed = true; }
      if (changed) await DC.saveRules(fresh);
    } catch { /* 寫入失敗不影響頁面 */ }
  }

  function clearEffects() {
    for (const e of effects.reverse()) { try { e.undo(); } catch { /* 元素可能已移除 */ } }
    effects = [];
    stretched = null;
    results.clear();
  }

  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const added = pendingAdded.filter((n) => n.isConnected && n.getClientRects().length);
      pendingAdded = [];
      const wait = lastAnalysisAt + ANALYSIS_INTERVAL - performance.now();
      if (added.length && needsAnalysis(active()) && wait > 0) {
        // 距離上次分析不到 1 秒：先套用依區塊規則，等到間隔滿了再分析
        pendingAdded = added;
        observer.disconnect();
        run(false);
        observe();
        timer = setTimeout(() => { pendingAdded = []; observer.disconnect(); run(true); observe(); }, wait);
        return;
      }
      observer.disconnect(); // 避免自己的修改觸發自己
      run(added.length > 0);
      observe();
    }, REAPPLY_DELAY);
  }

  function observe() {
    if (!observer) {
      observer = new MutationObserver((records) => {
        for (const rec of records) for (const n of rec.addedNodes) if (n.nodeType === 1) pendingAdded.push(n);
        schedule();
      });
    }
    if (document.body && active().length) observer.observe(document.body, { childList: true, subtree: true });
  }

  /** 重新讀取規則並重新套用（面板儲存、刪除、暫停、限定路徑之後呼叫） */
  async function reapply() {
    try { data = await DC.loadRules(); } catch { return; }
    if (observer) observer.disconnect();
    clearTimeout(timer);
    clearEffects();
    run(true);
    observe();
  }

  window.__dcApply = {
    reapply,
    clearEffects() { if (observer) observer.disconnect(); clearTimeout(timer); clearEffects(); },
    /** 各規則在本頁是否找到目標，以及正文欄是否由規則拉伸 */
    status: () => ({
      paused: data.paused,
      rules: data.rules.map((r) => ({ id: r.id, applicable: !data.paused && DC.pathMatches(r), ...(results.get(r.id) || { found: false, count: 0 }) })),
      stretchedMain: stretched ? stretched.el : null,
    }),
    /** 面板接手規則拉伸的正文欄：回傳撤除函式，之後由面板負責 */
    takeStretch(el) {
      if (!stretched || stretched.el !== el) return null;
      const i = effects.findIndex((e) => e.ruleId === stretched.ruleId);
      if (i < 0) return null;
      const [e] = effects.splice(i, 1);
      stretched = null;
      return e.undo;
    },
    timings,
  };

  // content script 在 document_start 執行：先讀規則，DOMContentLoaded 時套用（通常早於 load 事件，NFR-02），
  // load 時再套用一次，涵蓋圖片與樣式載入後才確定的版面。效果都可重複套用（已隱藏、已拉伸的會略過）。
  const domReady = () => new Promise((res) => (document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', res, { once: true }) : res()));
  const loaded = () => new Promise((res) => (document.readyState === 'complete' ? res() : window.addEventListener('load', res, { once: true })));
  (async () => {
    timings.start = performance.now();
    try { data = await DC.loadRules(); } catch { return; }
    timings.rulesLoaded = performance.now();
    if (!active().length) return;
    await domReady();
    run(true);
    observe();
    stampApplied();
    await loaded();
    if (!active().length) return;
    if (observer) observer.disconnect();
    run(true);
    observe();
  })();
})();

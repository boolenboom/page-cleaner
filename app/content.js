// 主介面（v1 面板，依 docs/design/ 的 v2 設計稿）：
// 標題列、「這個頁面」／「網站規則」分頁、版面縮圖（FR-24）、分類列表（FR-08）、原地展開（UI-15）、
// 列表狀態（UI-08）、頁面反白（FR-07、UI-07）、復原列（FR-16）。分析由 analyze.js 提供（FR-04）。
// 「這個頁面」分頁不得出現 HTML 標籤名、class、id 或選擇器（UI-14）。
(() => {
  if (window.__dcUI) { window.__dcUI.toggle(); return; }
  const DC = window.DC;

  // ============ 常數 ============
  const ICON = {
    pick: '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="3 2" aria-hidden="true"><rect x="2" y="2" width="12" height="12" rx="1"></rect></svg>',
    close: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"></path></svg>',
    side: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 5h11M10 2l3 3-3 3M14 11H3M6 8l-3 3 3 3"></path></svg>',
    eye: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8z"></path><circle cx="8" cy="8" r="2"></circle></svg>',
    eyeOff: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8z"></path><path d="M2.5 2.5l11 11"></path></svg>',
  };
  // 類別：顏色與圖示依設計稿；每個類別另有線條圖示，不只靠顏色區分
  const CATS = [
    { key: 'main', label: '正文', icon: '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="#1D7A46" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="2" width="10" height="12" rx="1.5"></rect><path d="M5.5 5.5h5M5.5 8h5M5.5 10.5h3"></path></svg>' },
    { key: 'secondary', label: '次要內容', icon: '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="#B26B0A" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M8 2l6 3-6 3-6-3 6-3z"></path><path d="M2 8.5l6 3 6-3"></path><path d="M2 11.5l6 3 6-3"></path></svg>' },
    { key: 'nav', label: '導覽', icon: '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="#4B33A8" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M2.5 4h11M2.5 8h11M2.5 12h11"></path></svg>' },
    { key: 'ad', label: '廣告', icon: '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="#9A2A1E" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 6.5h2.5l6-3v9l-6-3H2.5z"></path><path d="M5 9.5l1 3.5"></path></svg>' },
  ];
  const ACTION_NAMES = { hide: '隱藏', show: '顯示', stretch: '拉伸', focus: '只保留' };

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => (s || '').replace(/\s+/g, ' ').trim();
  function lca(a, b) {
    const set = new Set();
    for (let x = a; x; x = x.parentElement) set.add(x);
    for (let y = b; y; y = y.parentElement) if (set.has(y)) return y;
    return null;
  }

  // ============ 介面骨架 ============
  const host = document.createElement('div');
  host.id = 'dc-host';
  host.style.cssText = 'all:initial;position:fixed;top:0;left:0;width:0;height:0;z-index:2147483647;';
  document.documentElement.appendChild(host);
  DC.setIgnore(host);
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `
<style>
:host{--fg:#1B1D21;--fg2:#464B55;--mut:#5E6470;--line:#E6E7EA;--frame:#D9DBDF;--btnline:#CDD0D5;--sub:#F7F7F8;
  --pri:#1F5FD6;--danger:#B42318;--sel:#C2560C;--selbg:#FFF7EF;--disbg:#F4F4F5;--disline:#E3E4E7;--disfg:#8A8F99;}
*{box-sizing:border-box;font-family:"Noto Sans TC","Noto Sans CJK TC","PingFang TC","Microsoft JhengHei",system-ui,sans-serif;}
[hidden]{display:none!important;}
button{font-family:inherit;}
/* 頁面反白（UI-07）：顏色與線型同時區分 */
.hl{position:fixed;pointer-events:none;display:none;border-radius:3px;}
.hl-hover{border:2px dashed var(--pri);background:rgba(31,95,214,.06);}
.hl-sel{border:3px solid var(--sel);}
.hl-scope{border:2px dashed var(--sel);background:repeating-linear-gradient(135deg,rgba(194,86,12,.10) 0 6px,rgba(194,86,12,0) 6px 12px);}
.hl-label{position:fixed;pointer-events:none;display:none;font-size:12px;font-weight:500;line-height:24px;padding:0 8px;border-radius:4px;background:var(--sel);color:#fff;white-space:nowrap;}
.shield{position:fixed;inset:0;cursor:crosshair;background:rgba(0,0,0,.04);}
.marquee{position:fixed;border:2px solid var(--pri);background:rgba(31,95,214,.12);pointer-events:none;}
/* 面板 */
.panel{position:fixed;top:12px;right:12px;bottom:12px;width:400px;max-width:calc(100vw - 24px);background:#fff;color:var(--fg);
  border:1px solid var(--frame);border-radius:12px;box-shadow:0 10px 32px rgba(20,24,32,.16);display:flex;flex-direction:column;overflow:hidden;font-size:13px;line-height:1.45;}
.panel.left{right:auto;left:12px;}
.head{display:flex;align-items:center;gap:8px;padding:10px 12px 10px 16px;border-bottom:1px solid var(--line);}
.head .ttl{flex:1;min-width:0;}
.head .ttl b{display:block;font-size:15px;font-weight:700;}
.head .ttl span{display:block;font-size:12px;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.btn{font-size:13px;height:32px;padding:0 12px;border:1px solid var(--btnline);border-radius:6px;background:#fff;color:var(--fg);display:inline-flex;align-items:center;gap:6px;cursor:pointer;flex:none;}
.btn:hover:not(:disabled){background:var(--sub);}
.btn-pri{background:var(--pri);border-color:var(--pri);color:#fff;}
.btn-pri:hover:not(:disabled){background:#1A52BA;}
.btn-danger{color:var(--danger);}
.btn-icon{width:32px;padding:0;justify-content:center;}
.btn:disabled{background:var(--disbg);border-color:var(--disline);color:var(--disfg);cursor:default;}
.ghost{width:32px;height:32px;border:0;border-radius:6px;background:transparent;color:var(--fg2);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;flex:none;}
.ghost:hover{background:#ECEDEF;}
.chip{font-size:11px;line-height:18px;padding:0 6px;border-radius:4px;flex:none;}
.chip-rule{background:#E6EEFC;color:#163F8F;} .chip-session{background:#FFF1E3;color:#8A3A06;} .chip-stretch{background:#DDF3F1;color:#0E5F59;}
.tabs{display:flex;padding:0 16px;gap:20px;border-bottom:1px solid var(--line);}
.tab{font-size:13px;height:40px;border:0;background:transparent;padding:0;color:var(--fg2);display:inline-flex;align-items:center;gap:6px;cursor:pointer;}
.tab[aria-selected="true"]{color:var(--fg);font-weight:500;box-shadow:inset 0 -2px 0 var(--pri);}
.tab .count{font-size:11px;line-height:18px;min-width:18px;padding:0 4px;text-align:center;border-radius:9px;background:#E6EEFC;color:#163F8F;font-weight:400;}
.view{flex:1;min-height:0;display:flex;flex-direction:column;}
/* 版面縮圖（FR-24） */
.layout{padding:12px 16px;border-bottom:1px solid var(--line);display:flex;flex-direction:column;gap:8px;}
.layout .sum{display:flex;align-items:baseline;gap:8px;}
.layout .sum .k{font-size:12px;color:var(--mut);}
.layout .sum .v{font-size:13px;font-weight:500;}
.layout .sum .n{margin-left:auto;font-size:12px;color:var(--mut);}
.thumb{height:98px;display:flex;flex-direction:column;gap:4px;}
.trow{flex:1;min-height:0;display:flex;gap:4px;}
.band{display:flex;gap:4px;flex:none;}
.band.top .tb{height:14px;line-height:14px;} .band.bottom .tb{height:12px;line-height:12px;}
.tcol{min-width:0;display:flex;flex-direction:column;gap:3px;padding:3px;border-radius:3px;border:1px solid var(--disline);overflow:hidden;}
.tcol.scope{padding:2px;border:2px dashed var(--sel);background:var(--selbg);}
.tcol.off{flex:none!important;width:14px;padding:0;border:0;background:repeating-linear-gradient(135deg,#DADCE0 0 3px,#F1F2F4 3px 6px);}
.tb{min-height:10px;border-radius:2px;font-size:10px;line-height:12px;padding:0 6px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;cursor:pointer;flex-basis:0;}
.band .tb{border-radius:3px;flex:1;}
.tb.sel{box-shadow:inset 0 0 0 2px var(--sel);}
.tb.off{text-decoration:line-through;}
.c-main{background:#E3F3E9;color:#155C34;} .c-secondary{background:#FBF0D9;color:#7A4A05;}
.c-nav{background:#ECE8FB;color:#4B33A8;} .c-ad{background:#FCE7E6;color:#9A2A1E;}
.tb.off.c-main{background:repeating-linear-gradient(135deg,#C9E6D3 0 3px,#E3F3E9 3px 6px);}
.tb.off.c-secondary{background:repeating-linear-gradient(135deg,#F1DDB4 0 3px,#FBF0D9 3px 6px);}
.tb.off.c-nav{background:repeating-linear-gradient(135deg,#D9D2F5 0 3px,#ECE8FB 3px 6px);}
.tb.off.c-ad{background:repeating-linear-gradient(135deg,#F3D5D2 0 3px,#FCE7E6 3px 6px);}
/* 分類列表（FR-08） */
.list{flex:1;min-height:0;overflow:auto;}
.ghead{display:flex;align-items:center;gap:8px;height:28px;padding:0 16px;background:var(--sub);font-size:12px;color:var(--fg2);position:sticky;top:0;z-index:1;}
.ghead .gl{font-weight:500;}
.g-main .gl{color:#155C34;} .g-secondary .gl{color:#7A4A05;} .g-nav .gl{color:#4B33A8;} .g-ad .gl{color:#9A2A1E;}
.gempty{padding:8px 16px;font-size:12px;color:var(--mut);}
.item{cursor:pointer;}
.item:hover{background:#FAFAFB;}
.item.open{background:var(--selbg);box-shadow:inset 0 0 0 1.5px var(--sel);}
.item .r{display:flex;align-items:center;gap:10px;padding:6px 8px 6px 16px;}
.item .tx{flex:1;min-width:0;}
.item .nm{font-size:13px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.item .ps{font-size:12px;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.item.off .tx{opacity:.6;}
.item.off .nm{text-decoration:line-through;}
.item .more{padding:2px 16px 14px;display:flex;flex-direction:column;gap:10px;cursor:default;}
.item .ops{display:flex;gap:6px;flex-wrap:wrap;}
/* 狀態列與復原列 */
.status{padding:6px 16px;font-size:12px;color:var(--mut);border-top:1px solid var(--line);min-height:30px;}
.bar{display:flex;align-items:center;gap:6px;padding:10px 12px;border-top:1px solid var(--line);background:var(--sub);}
/* 網站規則分頁（階段 4 完成） */
.rules{padding:16px;display:flex;flex-direction:column;gap:12px;font-size:13px;}
.rules p{margin:0;color:var(--fg2);line-height:1.6;}
</style>
<div class="hl hl-scope"></div><div class="hl hl-sel"></div><div class="hl hl-hover"></div><div class="hl-label"></div>
<div class="shield" hidden></div><div class="marquee" hidden></div>
<div class="panel" role="dialog" aria-label="頁面整理">
  <div class="head">
    <div class="ttl"><b>頁面整理</b><span class="host"></span></div>
    <button class="btn" type="button" data-a="pick">${ICON.pick}框選</button>
    <button class="btn btn-icon" type="button" data-a="side" aria-label="面板移到另一側" title="面板移到另一側">${ICON.side}</button>
    <button class="btn btn-icon" type="button" data-a="close" aria-label="關閉面板" title="關閉（Alt+Shift+D）">${ICON.close}</button>
  </div>
  <div class="tabs" role="tablist" aria-label="面板分頁">
    <button class="tab" role="tab" type="button" data-tab="page" aria-selected="true">這個頁面</button>
    <button class="tab" role="tab" type="button" data-tab="rules" aria-selected="false">網站規則 <span class="count">0</span></button>
  </div>
  <div class="view" data-view="page">
    <section class="layout">
      <div class="sum"><span class="k">版面</span><span class="v"></span><span class="n"></span></div>
      <div class="thumb" role="img" aria-label="版面縮圖"></div>
    </section>
    <div class="list"></div>
    <div class="status" role="status" aria-live="polite"></div>
    <div class="bar">
      <button class="btn" type="button" data-a="undo">復原</button>
      <button class="btn" type="button" data-a="reset">全部還原</button>
      <button class="btn" type="button" data-a="save" style="margin-left:auto">儲存為網站規則</button>
    </div>
  </div>
  <div class="view" data-view="rules" hidden>
    <div class="rules">
      <p class="rules-sum"></p>
      <div><button class="btn btn-danger" type="button" data-a="clear">清除全部規則</button></div>
    </div>
  </div>
</div>`;

  const $ = (s) => root.querySelector(s);
  const panel = $('.panel'), listEl = $('.list'), thumbEl = $('.thumb'), statusEl = $('.status');
  const shield = $('.shield'), marquee = $('.marquee');
  const hl = { hover: $('.hl-hover'), sel: $('.hl-sel'), scope: $('.hl-scope'), label: $('.hl-label') };
  $('.host').textContent = location.hostname || location.protocol.replace(':', '');

  // ============ 狀態 ============
  let analysis = null;        // 最近一次分析結果
  let customBlocks = [];      // 框選加入的區塊
  let selectedEl = null;      // 已選取（展開）的區塊元素；以元素記錄，重新分析後仍能對應
  let hoverEl = null;         // 滑鼠所指
  let scope = null;           // 作用範圍 { el, label }；階段 3 由作用範圍選擇設定
  let ruleCount = 0;
  let running = true;
  const undoStack = [];       // { undo, rule, label }
  const sessionHidden = new Set(); // 本次開啟面板後由使用者隱藏的元素（區分「本次」與「規則」）

  const status = (t) => { statusEl.textContent = t; };
  const allBlocks = () => (analysis ? [...analysis.blocks, ...customBlocks] : customBlocks);
  const blockByEl = (el) => allBlocks().find((b) => b.el === el) || null;
  const blockById = (id) => allBlocks().find((b) => b.id === id) || null;
  const colOf = (b) => (analysis && analysis.columns.find((c) => c.id === b.columnId)) || null;

  /** 區塊目前的狀態（UI-08） */
  function stateOf(b) {
    const hiddenBy = b.el.closest('[' + DC.HIDE + ']');
    const stretched = !!(b.el.closest('[' + DC.STRETCH + ']') || b.el.querySelector('[' + DC.STRETCH + ']'));
    return {
      hidden: !!hiddenBy,
      viaParent: !!hiddenBy && hiddenBy !== b.el,
      source: hiddenBy ? (sessionHidden.has(hiddenBy) ? 'session' : 'rule') : null,
      stretched,
    };
  }

  // ============ 分析（FR-04） ============
  let analyzedHref = '';
  function runAnalysis() {
    try {
      analysis = window.DCAnalyze.analyze();
    } catch (err) {
      analysis = null;
      status('分析失敗：' + err.message);
      render();
      return;
    }
    analyzedHref = location.href;
    customBlocks = customBlocks.filter((b) => b.el.isConnected && !analysis.blocks.some((x) => x.el === b.el));
    if (selectedEl && !blockByEl(selectedEl)) selectedEl = null;
    status(analysis.blocks.length
      ? `已分析整頁，找到 ${analysis.blocks.length} 個區塊` + (analysis.mainFound ? '' : '，未找到明確正文')
      : '這個頁面沒有找到可整理的區塊，可以用「框選」自己指定');
    render();
  }

  function analysisStale() {
    if (!analysis) return true;
    if (location.href !== analyzedHref) return true;
    if (analysis.main && !analysis.main.isConnected) return true;
    return analysis.columns.some((c) => c.els.some((el) => !el.isConnected));
  }

  // 面板開著時，頁面大幅變動（SPA 換頁、正文或欄位被替換）就重新分析
  let reanalyzeTimer = null;
  const pageObserver = new MutationObserver(() => {
    if (!running) return;
    clearTimeout(reanalyzeTimer);
    reanalyzeTimer = setTimeout(() => { if (running && analysisStale()) runAnalysis(); }, 500);
  });
  pageObserver.observe(document.body, { childList: true, subtree: true });
  window.addEventListener('popstate', () => { if (running) setTimeout(runAnalysis, 0); });

  // ============ 繪製 ============
  function render() {
    renderLayout();
    renderList();
    renderButtons();
  }

  const shortName = (b) => (b.category === 'main' ? '文章' : b.category === 'ad' ? '廣告' : b.name.split('（')[0]);
  const colHidden = (c) => c.els.every((el) => el.closest('[' + DC.HIDE + ']'));

  function renderLayout() {
    const vEl = $('.layout .v'), nEl = $('.layout .n');
    if (!analysis) { vEl.textContent = ''; nEl.textContent = ''; thumbEl.textContent = ''; return; }
    const blocks = allBlocks();
    const sides = analysis.columns.filter((c) => c.role === 'side');
    const hiddenSides = sides.filter(colHidden).length;
    if (hiddenSides) {
      const left = sides.length - hiddenSides;
      vEl.textContent = (['單欄', '雙欄', '三欄'][left] || `${left + 1} 欄`) + '（已整理）';
      nEl.textContent = `隱藏 ${hiddenSides} 欄 · ${blocks.filter((b) => !stateOf(b).hidden).length} 個區塊`;
    } else {
      vEl.textContent = analysis.layoutName;
      nEl.textContent = `${analysis.columns.length} 個欄位 · ${blocks.length} 個區塊`;
    }

    const chip = (b, label) => {
      const st = stateOf(b);
      const cls = ['tb', 'c-' + b.category, st.hidden ? 'off' : '', b.el === selectedEl ? 'sel' : ''].filter(Boolean).join(' ');
      const text = label + (b.category === 'main' && st.stretched ? '（已拉伸）' : '');
      const grow = Math.max(1, Math.round(b.rect.height));
      return `<div class="${cls}" data-block="${esc(b.id)}" style="flex-grow:${grow}" title="${esc(b.name)}">${esc(text)}</div>`;
    };
    const topLevel = (c) => blocks.filter((b) => b.columnId === c.id && !b.parentId).sort((a, b) => a.rect.y - b.rect.y);
    const band = (c, where) => {
      const bs = topLevel(c);
      if (!bs.length) return '';
      return `<div class="band ${where}">${bs.map((b) => chip(b, bs.length === 1 ? c.name : shortName(b))).join('')}</div>`;
    };

    let html = '';
    for (const c of analysis.columns.filter((x) => x.role === 'header')) html += band(c, 'top');
    const row = analysis.columns.filter((x) => x.role === 'main' || x.role === 'side').sort((a, b) => a.rect.x - b.rect.x);
    html += '<div class="trow">' + row.map((c) => {
      if (colHidden(c)) return `<div class="tcol off" title="${esc(c.name)}（已隱藏）"></div>`;
      const inScope = scope && c.els.includes(scope.el);
      return `<div class="tcol${inScope ? ' scope' : ''}" style="flex:${Math.max(1, c.width)} 1 0">${topLevel(c).map((b) => chip(b, shortName(b))).join('')}</div>`;
    }).join('') + '</div>';
    for (const c of analysis.columns.filter((x) => x.role === 'footer')) html += band(c, 'bottom');
    thumbEl.innerHTML = html;
  }

  function renderList() {
    const blocks = allBlocks();
    if (!blocks.length) {
      listEl.innerHTML = `<div class="gempty">${analysis ? '這個頁面沒有找到可整理的區塊。按上方的「框選」，在頁面上拖曳框出想整理的範圍。' : ''}</div>`;
      return;
    }
    let html = '';
    for (const cat of CATS) {
      const items = blocks.filter((b) => b.category === cat.key);
      const allHidden = items.length && items.every((b) => stateOf(b).hidden);
      html += `<div class="ghead g-${cat.key}" role="heading" aria-level="3">${cat.icon}<span class="gl">${cat.label}</span><span class="gn">${items.length}${allHidden ? ' · 已全部隱藏' : ''}</span></div>`;
      if (!items.length) {
        if (cat.key === 'main') html += '<div class="gempty">未找到明確正文</div>';
        continue;
      }
      for (const b of items) html += itemHtml(b);
    }
    listEl.innerHTML = html;
  }

  function itemHtml(b) {
    const st = stateOf(b);
    const open = b.el === selectedEl;
    const colName = (colOf(b) || {}).name || b.position.split(' · ')[0];
    const pos = st.viaParent ? `${colName} · 隨欄位隱藏` : b.position;
    const chips = [
      st.hidden ? `<span class="chip chip-${st.source}">${st.source === 'rule' ? '規則' : '本次'}</span>` : '',
      st.stretched ? '<span class="chip chip-stretch">已拉伸</span>' : '',
    ].join('');
    const eyeLabel = (st.hidden ? '顯示' : '隱藏') + b.name;
    let html = `<div class="item${st.hidden ? ' off' : ''}${open ? ' open' : ''}" data-block="${esc(b.id)}">
      <div class="r" data-a="select">
        <div class="tx"><div class="nm">${esc(b.name)}</div><div class="ps">${esc(pos)}</div></div>
        ${chips}
        <button class="ghost" type="button" data-a="eye" aria-label="${esc(eyeLabel)}" title="${esc(eyeLabel)}">${st.hidden ? ICON.eyeOff : ICON.eye}</button>
      </div>`;
    if (open) {
      // 原地展開（UI-15）。作用範圍切換與影響預覽（FR-22、FR-23）在階段 3 加入。
      html += `<div class="more">
        <div class="ops">
          <button class="btn btn-pri" type="button" data-a="hide"${st.hidden ? ' disabled' : ''}>隱藏</button>
          <button class="btn" type="button" data-a="stretch"${st.stretched || st.hidden ? ' disabled' : ''}>拉伸</button>
          <button class="btn" type="button" data-a="focus"${st.hidden ? ' disabled' : ''}>只保留</button>
        </div>
      </div>`;
    }
    return html + '</div>';
  }

  function renderButtons() {
    $('[data-a="undo"]').disabled = !undoStack.length;
    $('[data-a="reset"]').disabled = !undoStack.length;
    $('[data-a="save"]').disabled = !undoStack.some((u) => u.rule);
    $('[data-a="clear"]').disabled = !ruleCount;
    $('.tab .count').textContent = String(ruleCount);
    $('.rules-sum').textContent = ruleCount
      ? `這個網站有 ${ruleCount} 條規則，開啟網站任一頁面時會自動套用。`
      : '這個網站還沒有規則。整理頁面後按「儲存為網站規則」，下次開啟就會自動套用。';
  }

  function setTab(t) {
    root.querySelectorAll('.tab').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === t)));
    root.querySelectorAll('.view').forEach((v) => { v.hidden = v.dataset.view !== t; });
  }

  // ============ 選取 ============
  /** 選取並原地展開；再點一次同一列則收合。一次只展開一列（UI-15） */
  function select(b, { toggle = true } = {}) {
    if (!b) return;
    selectedEl = toggle && selectedEl === b.el ? null : b.el;
    render();
    if (selectedEl) {
      const row = listEl.querySelector(`.item[data-block="${CSS.escape(b.id)}"]`);
      if (row) row.scrollIntoView({ block: 'nearest' });
    }
  }

  // ============ 操作 ============
  const hiddenNow = () => new Set(document.querySelectorAll('[' + DC.HIDE + ']'));

  /** 執行一個操作並記錄到復原堆疊；回傳是否成功 */
  function perform(kind, b) {
    const el = b.el;
    if (kind === 'show') {
      // 顯示：移除隱藏屬性（本次或規則加上的皆可），可再復原
      if (!el.hasAttribute(DC.HIDE)) {
        status(`${b.name}是隨所在欄位一起隱藏的，請顯示該欄位或按復原`);
        return false;
      }
      const wasSession = sessionHidden.has(el);
      el.removeAttribute(DC.HIDE);
      sessionHidden.delete(el);
      undoStack.push({
        label: `顯示${b.name}`, rule: null,
        undo() { el.setAttribute(DC.HIDE, ''); if (wasSession) sessionHidden.add(el); },
      });
      status(`已顯示${b.name}`);
      return true;
    }
    const fn = { hide: DC.hide, stretch: DC.stretch, focus: DC.focus }[kind];
    const before = hiddenNow();
    const result = fn(el);
    if (!result) {
      status(kind === 'hide' ? `${b.name}已經是隱藏狀態` : `${b.name}已經拉伸過了`);
      return false;
    }
    const added = [...hiddenNow()].filter((x) => !before.has(x));
    added.forEach((x) => sessionHidden.add(x));
    undoStack.push({
      label: `${ACTION_NAMES[kind]}${b.name}`,
      rule: { sel: DC.cssPath(el), action: kind },
      undo() { result.undo(); added.forEach((x) => sessionHidden.delete(x)); },
    });
    const done = { hide: `已隱藏${b.name}`, stretch: `已拉伸${b.name}`, focus: `已只保留${b.name}，其他區塊都已隱藏` };
    status(done[kind]);
    return true;
  }

  function act(kind, b) {
    if (b && perform(kind, b)) render();
  }

  function undo() {
    const u = undoStack.pop();
    if (!u) return;
    u.undo();
    status(`已復原：${u.label}`);
    render();
  }

  function reset() {
    if (!undoStack.length) return;
    while (undoStack.length) undoStack.pop().undo();
    status('已還原本次所有變更');
    render();
  }

  // ---- 網站規則（儲存格式在階段 4 改版，FR-17） ----
  async function loadRuleCount() {
    try {
      const key = DC.storageKey();
      const data = await chrome.storage.local.get(key);
      ruleCount = (data[key] || []).length;
    } catch { ruleCount = 0; }
    renderButtons();
  }

  async function saveRules() {
    const key = DC.storageKey();
    const data = await chrome.storage.local.get(key);
    const merged = [...(data[key] || [])];
    for (const u of undoStack) {
      const r = u.rule;
      if (r && !merged.some((m) => m.sel === r.sel && m.action === r.action)) merged.push(r);
    }
    await chrome.storage.local.set({ [key]: merged });
    ruleCount = merged.length;
    status(`已儲存，這個網站共有 ${merged.length} 條規則，下次開啟會自動套用`);
    renderButtons();
  }

  async function clearRules() {
    if (!ruleCount) return;
    // UI-11：二次確認並寫明規則數（確認視窗的 v2 樣式尚未設計，先用瀏覽器內建視窗）
    if (!window.confirm(`確定要刪除這個網站的 ${ruleCount} 條規則嗎？這個動作無法復原。`)) {
      status('已取消清除');
      return;
    }
    await chrome.storage.local.remove(DC.storageKey());
    if (window.__dcApplyObserver) window.__dcApplyObserver.disconnect();
    ruleCount = 0;
    status('已清除這個網站的規則。已自動套用的效果請重新整理頁面以恢復');
    renderButtons();
  }

  // ============ 框選 ============
  let drag = null;
  function startPick() {
    shield.hidden = false;
    status('在頁面上拖曳框出範圍，按 Esc 取消');
  }
  function endPick() { shield.hidden = true; marquee.hidden = true; drag = null; }
  shield.addEventListener('mousedown', (e) => {
    e.preventDefault();
    drag = { x: e.clientX, y: e.clientY };
    Object.assign(marquee.style, { left: e.clientX + 'px', top: e.clientY + 'px', width: '0px', height: '0px' });
    marquee.hidden = false;
  });
  window.addEventListener('mousemove', (e) => {
    if (!drag) return;
    const x = Math.min(drag.x, e.clientX), y = Math.min(drag.y, e.clientY);
    Object.assign(marquee.style, { left: x + 'px', top: y + 'px', width: Math.abs(e.clientX - drag.x) + 'px', height: Math.abs(e.clientY - drag.y) + 'px' });
  }, true);
  window.addEventListener('mouseup', (e) => {
    if (!drag) return;
    const r = { x1: Math.min(drag.x, e.clientX), y1: Math.min(drag.y, e.clientY), x2: Math.max(drag.x, e.clientX), y2: Math.max(drag.y, e.clientY) };
    endPick();
    const el = elementInRect(r);
    if (el) addCustomBlock(el); else status('框選範圍內沒有找到內容');
  }, true);
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !shield.hidden) { endPick(); status('已取消框選'); }
  }, true);

  // 在框選範圍內取樣多個點，找出這些點下元素的最近共同祖先
  function elementInRect({ x1, y1, x2, y2 }) {
    const pts = [];
    if (x2 - x1 < 6 && y2 - y1 < 6) pts.push([x1, y1]);
    else {
      const N = 8;
      for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) pts.push([x1 + 2 + (x2 - x1 - 4) * i / N, y1 + 2 + (y2 - y1 - 4) * j / N]);
    }
    host.style.display = 'none';
    const els = pts.map(([x, y]) => document.elementFromPoint(x, y)).filter(Boolean);
    host.style.display = '';
    if (!els.length) return null;
    let r = els[0];
    for (const e of els) r = lca(r, e) || r;
    while (r && r !== document.body && getComputedStyle(r).display === 'inline') r = r.parentElement;
    if (r === document.documentElement) r = document.body;
    return r;
  }

  // 框選結果加入列表（FR-03 的完整命名與 UI-06 在階段 5 處理）
  let customN = 0;
  function addCustomBlock(el) {
    const existing = blockByEl(el);
    if (existing) { select(existing, { toggle: false }); status(`已選取${existing.name}`); return; }
    const col = analysis && analysis.columns.find((c) => c.els.some((x) => x === el || x.contains(el)));
    const h = el.querySelector('h1,h2,h3,h4,h5,h6');
    const heading = h ? norm(h.textContent).slice(0, 24) : '';
    const colName = col ? col.name : '頁面';
    const r = el.getBoundingClientRect();
    const b = {
      id: 'u' + (++customN), name: heading || `${colName}的自訂區塊`, category: 'secondary',
      columnId: col ? col.id : null, parentId: null, position: `${colName} · 框選加入`, reason: '使用者框選',
      rect: { x: Math.round(r.left + scrollX), y: Math.round(r.top + scrollY), width: Math.round(r.width), height: Math.round(r.height) },
      hidden: false, el, custom: true,
    };
    customBlocks.push(b);
    selectedEl = el;
    render();
    status(`已加入${b.name}`);
  }

  // ============ 頁面反白（FR-07、UI-07），每個畫面更新位置，跟著捲動走 ============
  function place(box, el, pad) {
    if (!el || !el.isConnected || el.closest('[' + DC.HIDE + ']')) { box.style.display = 'none'; return null; }
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) { box.style.display = 'none'; return null; }
    Object.assign(box.style, { display: 'block', left: r.left - pad + 'px', top: r.top - pad + 'px', width: r.width + pad * 2 + 'px', height: r.height + pad * 2 + 'px' });
    return r;
  }
  function loop() {
    if (!running) return;
    place(hl.hover, hoverEl, 2);
    place(hl.sel, selectedEl, 4);
    const sr = place(hl.scope, scope && scope.el, 6);
    if (sr) {
      hl.label.textContent = `作用範圍：${scope.label}`;
      Object.assign(hl.label.style, { display: 'block', left: sr.left + 4 + 'px', top: Math.max(4, sr.bottom - 34) + 'px' });
    } else hl.label.style.display = 'none';
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  // ============ 事件 ============
  root.addEventListener('click', (e) => {
    const tabBtn = e.target.closest('[data-tab]');
    if (tabBtn) { setTab(tabBtn.dataset.tab); return; }
    const chipEl = e.target.closest('.tb[data-block]');
    if (chipEl) { select(blockById(chipEl.dataset.block), { toggle: false }); return; } // AC-31
    const t = e.target.closest('[data-a]');
    if (!t || t.disabled) return;
    const a = t.dataset.a;
    const item = t.closest('.item');
    const b = item ? blockById(item.dataset.block) : null;
    if (a === 'select') select(b);
    else if (a === 'eye') act(stateOf(b).hidden ? 'show' : 'hide', b);
    else if (a === 'hide' || a === 'stretch' || a === 'focus') act(a, b);
    else if (a === 'pick') startPick();
    else if (a === 'close') toggle();
    else if (a === 'side') panel.classList.toggle('left');
    else if (a === 'undo') undo();
    else if (a === 'reset') reset();
    else if (a === 'save') saveRules().catch((err) => status('儲存失敗：' + err.message));
    else if (a === 'clear') clearRules().catch((err) => status('清除失敗：' + err.message));
  });

  // 滑鼠移到列表列或縮圖上：頁面出現「滑鼠所指」反白（AC-10）
  root.addEventListener('mouseover', (e) => {
    const t = e.target.closest('[data-block]');
    const b = t ? blockById(t.dataset.block) : null;
    hoverEl = b ? b.el : null;
  });
  panel.addEventListener('mouseleave', () => { hoverEl = null; });

  function toggle() {
    const showing = host.style.display !== 'none';
    if (showing) {
      // 關閉後頁面上不留任何反白或遮罩（UI-13）
      host.style.display = 'none'; running = false; endPick(); hoverEl = null;
    } else {
      host.style.display = ''; running = true; requestAnimationFrame(loop); runAnalysis(); loadRuleCount();
    }
  }

  // 測試與除錯用
  window.__dcUI = {
    toggle,
    _debug: {
      getAnalysis: () => analysis,
      getMain: () => (analysis ? analysis.main : null),
      select: (el) => { const b = blockByEl(el); if (b) select(b, { toggle: false }); return !!b; },
      getSelected: () => selectedEl,
      setScope: (el, label) => { scope = el ? { el, label } : null; render(); },
      undoStack,
    },
  };

  runAnalysis();
  loadRuleCount();
})();

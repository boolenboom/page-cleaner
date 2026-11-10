// 主介面：框選、內容樹狀圖、隱藏／拉伸／只保留、復原、網站規則。
(() => {
  if (window.__dcUI) { window.__dcUI.toggle(); return; }
  const DC = window.DC;

  // ============ 區塊樹（輕量 VIPS） ============
  const LEAF_TAGS = new Set(['IMG', 'VIDEO', 'AUDIO', 'IFRAME', 'SVG', 'CANVAS', 'PICTURE', 'INPUT',
    'TEXTAREA', 'SELECT', 'BUTTON', 'P', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'PRE', 'TABLE', 'EMBED', 'OBJECT']);
  const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'LINK', 'META', 'NOSCRIPT', 'TEMPLATE', 'BR', 'WBR']);
  const NAV_TAGS = new Set(['NAV', 'HEADER', 'FOOTER', 'ASIDE']);
  const NAV_ROLES = new Set(['navigation', 'banner', 'contentinfo', 'complementary', 'menu', 'menubar']);
  const AD_RE = /(^|[\s_-])(ad|ads|adv|advert|advertisement|adslot|adunit|adsbygoogle|sponsor|sponsored|banner|promo|dfp|gpt|taboola|outbrain)([\s_-]|\d|$)/i;
  const AD_SIZES = [[300, 250], [728, 90], [160, 600], [300, 600], [320, 50], [970, 250], [336, 280], [320, 100], [970, 90], [468, 60]];
  const AD_LABELS = new Set(['廣告', '贊助', '贊助內容', 'advertisement', 'sponsored', 'ad', 'ads']);
  const MAX_NODES = 2000, MAX_DEPTH = 40;
  let host; // 稍後建立

  // 回傳 false（不顯示）、'hidden'（被本工具隱藏）或 true
  function rendered(el) {
    if (el === host || SKIP_TAGS.has(el.tagName)) return false;
    if (el.hasAttribute(DC.HIDE)) return 'hidden';
    const cs = getComputedStyle(el);
    if (cs.display === 'contents') return true;
    if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') return false;
    const r = el.getBoundingClientRect();
    return r.width * r.height >= 4;
  }
  const kids = (el) => [...el.children].filter((k) => rendered(k));
  const area = (r) => r.width * r.height;
  const ownText = (el) => [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.data).join('').trim();

  function isLeaf(el) {
    if (LEAF_TAGS.has(el.tagName) || el.hasAttribute(DC.HIDE)) return true;
    const ks = kids(el);
    return ks.every((k) => !k.hasAttribute(DC.HIDE) && getComputedStyle(k).display === 'inline');
  }

  let nodeCount = 0;
  function build(el, depth, parent) {
    nodeCount++;
    // 摺疊「只有一個子元素、沒有自己的文字、尺寸幾乎相同」的包裝層
    let inner = el, collapsed = 0;
    while (!isLeaf(inner)) {
      const ks = kids(inner);
      if (ks.length !== 1 || ownText(inner) || ks[0].hasAttribute(DC.HIDE)) break;
      const ir = inner.getBoundingClientRect(), kr = ks[0].getBoundingClientRect();
      if (area(ir) > 0 && area(kr) < 0.85 * area(ir)) break;
      inner = ks[0]; collapsed++;
    }
    const node = { el, inner, collapsed, depth, parent, children: [] };
    if (!isLeaf(inner) && depth < MAX_DEPTH) {
      for (const k of kids(inner)) {
        if (nodeCount >= MAX_NODES) { node.truncated = true; break; }
        node.children.push(build(k, depth + 1, node));
      }
    }
    return node;
  }

  function classOf(el) {
    const c = (el.getAttribute('class') || '').trim().split(/\s+/)[0];
    return el.id ? '#' + el.id : c ? '.' + c : '';
  }

  function isAd(el) {
    const idc = (el.id || '') + ' ' + (el.getAttribute('class') || '');
    if (AD_RE.test(idc)) return true;
    if (el.tagName === 'IFRAME') {
      try { if (new URL(el.src, location.href).origin !== location.origin) return true; } catch { /* 無效網址 */ }
    }
    const r = el.getBoundingClientRect();
    if (AD_SIZES.some(([w, h]) => Math.abs(r.width - w) <= 2 && Math.abs(r.height - h) <= 2)) return true;
    for (const k of el.children) {
      const t = (k.textContent || '').trim().toLowerCase();
      if (t.length <= 12 && AD_LABELS.has(t)) return true;
    }
    return false;
  }

  function badgesOf(node) {
    const b = [];
    const { el, inner } = node;
    if (el.hasAttribute(DC.HIDE)) b.push(['已隱藏', 'muted']);
    if (inner.hasAttribute(DC.STRETCH) || el.hasAttribute(DC.STRETCH)) b.push(['已拉伸', 'teal']);
    if (mainEl) {
      if (el === mainEl || inner === mainEl) b.push(['正文', 'green']);
      else if (el.contains(mainEl)) b.push(['含正文', 'green-soft']);
      else if (mainEl.contains(el)) b.push(['正文內', 'green-soft']);
    }
    if (isAd(el) || (inner !== el && isAd(inner))) b.push(['廣告?', 'red']);
    if (NAV_TAGS.has(inner.tagName) || NAV_TAGS.has(el.tagName) || NAV_ROLES.has(el.getAttribute('role')) || NAV_ROLES.has(inner.getAttribute('role'))) b.push(['導覽', 'purple']);
    const text = (inner.textContent || '').replace(/\s+/g, '');
    if (text.length > 40) {
      let linkText = 0;
      inner.querySelectorAll('a').forEach((a) => { linkText += (a.textContent || '').replace(/\s+/g, '').length; });
      if (linkText / text.length > 0.6) b.push(['連結多', 'amber']);
    }
    return b;
  }

  // ============ 共用工具 ============
  const norm = (s) => (s || '').replace(/\s+/g, ' ').trim();
  function lca(a, b) {
    const set = new Set();
    for (let x = a; x; x = x.parentElement) set.add(x);
    for (let y = b; y; y = y.parentElement) if (set.has(y)) return y;
    return null;
  }

  // ============ 介面 ============
  host = document.createElement('div');
  host.id = 'dc-host';
  host.style.cssText = 'all:initial;position:fixed;top:0;left:0;width:0;height:0;z-index:2147483647;';
  document.documentElement.appendChild(host);
  DC.setIgnore(host);
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `
<style>
:host{--bg:#fff;--fg:#1f2328;--mut:#6b7078;--line:#e3e5e8;--hov:#f3f5f7;--acc:#2563eb;--sel:#fff4e5;}
@media (prefers-color-scheme:dark){:host{--bg:#1e1f22;--fg:#e6e7e9;--mut:#9aa0a6;--line:#3a3c40;--hov:#2a2c30;--acc:#6ea0ff;--sel:#3a3020;}}
*{box-sizing:border-box;font-family:system-ui,-apple-system,"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif;}
.box{position:fixed;pointer-events:none;display:none;border-radius:2px;}
.hover{outline:2px dashed #2563eb;background:rgba(37,99,235,.08);}
.selb{outline:2px solid #f59e0b;background:rgba(245,158,11,.10);}
.mainb{outline:2px dashed #16a34a;}
.shield{position:fixed;inset:0;cursor:crosshair;background:rgba(0,0,0,.04);}
.marquee{position:fixed;border:2px solid #2563eb;background:rgba(37,99,235,.12);pointer-events:none;}
[hidden]{display:none!important;}
.panel{position:fixed;top:12px;right:12px;bottom:12px;width:400px;max-width:calc(100vw - 24px);background:var(--bg);color:var(--fg);
  border:1px solid var(--line);border-radius:10px;box-shadow:0 8px 30px rgba(0,0,0,.18);display:flex;flex-direction:column;font-size:13px;line-height:1.45;overflow:hidden;}
.panel.left{right:auto;left:12px;}
header{display:flex;align-items:center;gap:6px;padding:10px 12px;border-bottom:1px solid var(--line);}
header b{font-size:14px;font-weight:600;}
.sp{flex:1;}
button{font:inherit;font-size:12px;color:var(--fg);background:var(--bg);border:1px solid var(--line);border-radius:6px;padding:4px 9px;cursor:pointer;}
button:hover:not(:disabled){background:var(--hov);}
button:disabled{opacity:.45;cursor:default;}
button.pri{background:var(--acc);border-color:var(--acc);color:#fff;}
.hint{padding:8px 12px;color:var(--mut);border-bottom:1px solid var(--line);font-size:12px;}
.tree{flex:1;overflow:auto;padding:4px 0;}
.empty{padding:24px 16px;color:var(--mut);text-align:center;}
.node{padding:3px 10px 3px 0;cursor:pointer;border-left:3px solid transparent;}
.node:hover{background:var(--hov);}
.node.sel{background:var(--sel);border-left-color:#f59e0b;}
.node.off{opacity:.5;}
.node.off .tag{text-decoration:line-through;}
.l1{display:flex;align-items:center;gap:4px;white-space:nowrap;overflow:hidden;}
.tg{width:16px;flex:none;text-align:center;color:var(--mut);font-size:11px;}
.tag{font-weight:600;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12px;}
.cls{color:var(--mut);font-family:ui-monospace,Menlo,Consolas,monospace;font-size:11px;overflow:hidden;text-overflow:ellipsis;max-width:120px;}
.col{color:var(--mut);font-size:11px;}
.size{margin-left:auto;color:var(--mut);font-size:11px;flex:none;padding-left:6px;}
.bd{font-size:10.5px;padding:0 5px;border-radius:4px;flex:none;}
.green{background:#dcfce7;color:#166534;} .green-soft{background:#f0fdf4;color:#15803d;}
.red{background:#fee2e2;color:#991b1b;} .purple{background:#ede9fe;color:#5b21b6;}
.amber{background:#fef3c7;color:#92400e;} .teal{background:#ccfbf1;color:#115e59;} .muted{background:#e5e7eb;color:#374151;}
.l2{padding-left:20px;color:var(--mut);font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.ops{border-top:1px solid var(--line);padding:10px 12px;display:flex;flex-direction:column;gap:8px;}
.seltitle{font-size:12px;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.row{display:flex;flex-wrap:wrap;gap:6px;}
.status{font-size:12px;color:var(--mut);min-height:16px;}
.legend{display:flex;gap:10px;flex-wrap:wrap;font-size:11px;color:var(--mut);}
.legend i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:3px;vertical-align:-1px;}
</style>
<div class="box hover"></div><div class="box selb"></div><div class="box mainb"></div>
<div class="shield" hidden></div><div class="marquee" hidden></div>
<div class="panel">
  <header>
    <b>頁面整理</b><span class="sp"></span>
    <button data-a="pick" class="pri">框選</button>
    <button data-a="page">整頁</button>
    <button data-a="side" title="面板移到另一側">⇄</button>
    <button data-a="close" title="關閉（Alt+Shift+D）">✕</button>
  </header>
  <div class="hint">按「框選」後在頁面上拖曳出範圍，或按「整頁」分析整個頁面。滑鼠移到節點上會在頁面反白對應區域。</div>
  <div class="tree"><div class="empty">尚未選取範圍</div></div>
  <section class="ops">
    <div class="legend"><span><i style="outline:2px dashed #2563eb"></i>滑鼠所指</span><span><i style="outline:2px solid #f59e0b"></i>已選取</span><span><i style="outline:2px dashed #16a34a"></i>Readability 判定的正文</span></div>
    <div class="seltitle">未選取節點</div>
    <div class="row">
      <button data-a="hide" data-need>隱藏</button>
      <button data-a="stretch" data-need>拉伸</button>
      <button data-a="focus" data-need>只保留此區塊</button>
      <button data-a="up" data-need>選父節點</button>
      <button data-a="locate" data-need>捲動到此</button>
    </div>
    <div class="row">
      <button data-a="undo">復原</button>
      <button data-a="reset">全部還原</button>
      <button data-a="save">儲存為網站規則</button>
      <button data-a="clear">清除網站規則</button>
    </div>
    <div class="status"></div>
  </section>
</div>`;

  const $ = (s) => root.querySelector(s);
  const panel = $('.panel'), treeEl = $('.tree'), shield = $('.shield'), marquee = $('.marquee');
  const hoverBox = $('.hover'), selBox = $('.selb'), mainBox = $('.mainb');
  const statusEl = $('.status'), selTitle = $('.seltitle');

  let treeRoot = null, tree = null, selected = null, hoverEl = null, mainEl = null;
  let analysis = null; // 最近一次 DCAnalyze.analyze() 的結果（FR-04）
  const expanded = new WeakSet(), seen = new WeakSet();
  const undoStack = [];
  let rowOf = new Map();

  const status = (t) => { statusEl.textContent = t; };

  // ---- 框選 ----
  let drag = null;
  function startPick() {
    shield.hidden = false;
    status('在頁面上拖曳框選範圍（點一下則選取單一元素），Esc 取消');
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
    if (el) setRoot(el); else status('框選範圍內沒有找到元素');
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
      for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
        pts.push([x1 + 2 + (x2 - x1 - 4) * i / N, y1 + 2 + (y2 - y1 - 4) * j / N]);
      }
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

  // ---- 樹狀圖 ----
  function setRoot(el) {
    treeRoot = el;
    if (!analysis) runAnalysis();
    rebuild();
    if (tree) select(tree);
    status(`已分析 ${nodeCount} 個區塊` + (mainEl ? '，綠色虛線為 Readability 判定的正文' : '，Readability 未找到明確的正文'));
  }

  function rebuild() {
    if (!treeRoot || !treeRoot.isConnected) { treeEl.innerHTML = '<div class="empty">尚未選取範圍</div>'; tree = null; return; }
    nodeCount = 0;
    tree = build(treeRoot, 0, null);
    const keepSel = selected && selected.el;
    selected = null;
    rowOf = new Map();
    treeEl.textContent = '';
    renderNode(tree);
    if (keepSel) {
      const n = findNode(tree, keepSel);
      if (n) select(n, true);
    }
    updateButtons();
  }

  function findNode(n, el) {
    if (n.el === el) return n;
    for (const c of n.children) { const f = findNode(c, el); if (f) return f; }
    return null;
  }

  function renderNode(node) {
    if (!seen.has(node.el)) {
      seen.add(node.el);
      if (node.depth < 2) expanded.add(node.el);
    }
    const open = expanded.has(node.el);
    const d = document.createElement('div');
    d.className = 'node' + (node.el.hasAttribute(DC.HIDE) ? ' off' : '');
    d.style.paddingLeft = 6 + node.depth * 14 + 'px';

    const l1 = document.createElement('div'); l1.className = 'l1';
    const tg = document.createElement('span'); tg.className = 'tg';
    tg.textContent = node.children.length ? (open ? '▾' : '▸') : '·';
    const tag = document.createElement('span'); tag.className = 'tag'; tag.textContent = node.inner.tagName.toLowerCase();
    const cls = document.createElement('span'); cls.className = 'cls'; cls.textContent = classOf(node.inner);
    l1.append(tg, tag, cls);
    if (node.collapsed) {
      const c = document.createElement('span'); c.className = 'col'; c.textContent = `+${node.collapsed}層`;
      c.title = '已摺疊尺寸相同的包裝層';
      l1.append(c);
    }
    for (const [label, color] of badgesOf(node)) {
      const b = document.createElement('span'); b.className = 'bd ' + color; b.textContent = label; l1.append(b);
    }
    const size = document.createElement('span'); size.className = 'size';
    const r = node.inner.getBoundingClientRect();
    size.textContent = node.el.hasAttribute(DC.HIDE) ? '—' : `${Math.round(r.width)}×${Math.round(r.height)}`;
    l1.append(size);

    const l2 = document.createElement('div'); l2.className = 'l2';
    const preview = norm(node.el.hasAttribute(DC.HIDE) ? node.inner.textContent : node.inner.innerText).slice(0, 80);
    l2.textContent = preview || (node.inner.tagName === 'IMG' ? '(圖片) ' + (node.inner.alt || '') : '(無文字)');
    d.append(l1, l2);

    tg.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!node.children.length) return;
      if (open) expanded.delete(node.el); else expanded.add(node.el);
      rebuild();
    });
    d.addEventListener('click', () => select(node));
    d.addEventListener('mouseenter', () => { hoverEl = node.el.hasAttribute(DC.HIDE) ? null : node.inner; });
    d.addEventListener('mouseleave', () => { hoverEl = null; });

    treeEl.append(d);
    rowOf.set(node, d);
    if (open) node.children.forEach(renderNode);
    if (open && node.truncated) {
      const t = document.createElement('div'); t.className = 'l2'; t.style.paddingLeft = 26 + node.depth * 14 + 'px';
      t.textContent = `（節點過多，已截斷於 ${MAX_NODES} 個）`; treeEl.append(t);
    }
  }

  function select(node, quiet) {
    if (selected && rowOf.get(selected)) rowOf.get(selected).classList.remove('sel');
    selected = node;
    const row = rowOf.get(node);
    if (row) { row.classList.add('sel'); if (!quiet) row.scrollIntoView({ block: 'nearest' }); }
    selTitle.textContent = '已選取：' + DC.cssPath(node.el);
    selTitle.title = selTitle.textContent;
    updateButtons();
  }

  function updateButtons() {
    root.querySelectorAll('[data-need]').forEach((b) => { b.disabled = !selected; });
    $('[data-a="undo"]').disabled = !undoStack.length;
    $('[data-a="reset"]').disabled = !undoStack.length;
    $('[data-a="save"]').disabled = !undoStack.length;
  }

  // ---- 反白框（每個畫面更新位置，跟著捲動走） ----
  let running = true;
  function place(box, el) {
    if (!el || !el.isConnected) { box.style.display = 'none'; return; }
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) { box.style.display = 'none'; return; }
    Object.assign(box.style, { display: 'block', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
  }
  function loop() {
    if (!running) return;
    place(hoverBox, hoverEl);
    place(selBox, selected && !selected.el.hasAttribute(DC.HIDE) ? selected.inner : null);
    place(mainBox, mainEl);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  // ---- 自動分析（FR-04） ----
  // 開啟面板時分析整頁；面板開著時，頁面大幅變動（SPA 換頁、正文或欄位被替換）就重新分析。
  // 階段 2 的分類列表會讀取 analysis；目前先在狀態列顯示摘要。
  let analyzedHref = '';
  function runAnalysis() {
    try {
      analysis = window.DCAnalyze.analyze();
    } catch (err) {
      analysis = null;
      status('分析失敗：' + err.message);
      return;
    }
    analyzedHref = location.href;
    mainEl = analysis.main;
    const cols = analysis.columns.length, blocks = analysis.blocks.length;
    status(`已分析：${analysis.layoutName}，${cols} 個欄位、${blocks} 個區塊` + (analysis.mainFound ? '' : '，未找到明確正文'));
    if (treeRoot) rebuild();
  }

  function analysisStale() {
    if (!analysis) return true;
    if (location.href !== analyzedHref) return true;
    if (analysis.main && !analysis.main.isConnected) return true;
    return analysis.columns.some((c) => c.els.some((el) => !el.isConnected));
  }

  let reanalyzeTimer = null;
  const pageObserver = new MutationObserver(() => {
    if (!running) return;
    clearTimeout(reanalyzeTimer);
    reanalyzeTimer = setTimeout(() => { if (running && analysisStale()) runAnalysis(); }, 500);
  });
  pageObserver.observe(document.body, { childList: true, subtree: true });
  window.addEventListener('popstate', () => { if (running) setTimeout(runAnalysis, 0); });

  // ---- 操作 ----
  function act(kind) {
    if (!selected) return;
    const target = kind === 'stretch' ? selected.inner : selected.el;
    const fn = { hide: DC.hide, stretch: DC.stretch, focus: DC.focus }[kind];
    const result = fn(target);
    if (!result) { status(kind === 'hide' ? '此區塊已經是隱藏狀態' : '此區塊已經拉伸過了'); return; }
    undoStack.push({ undo: result.undo, rule: { sel: DC.cssPath(target), action: kind }, label: kind });
    const names = { hide: '已隱藏', stretch: '已拉伸', focus: '已隱藏其他區塊，只保留' };
    status(`${names[kind]}：${DC.cssPath(target)}`);
    rebuild();
  }

  async function saveRules() {
    const key = DC.storageKey();
    const data = await chrome.storage.local.get(key);
    const existing = data[key] || [];
    const add = undoStack.map((u) => u.rule);
    const merged = [...existing];
    for (const r of add) if (!merged.some((m) => m.sel === r.sel && m.action === r.action)) merged.push(r);
    await chrome.storage.local.set({ [key]: merged });
    status(`已儲存，${location.hostname} 共有 ${merged.length} 條規則，下次開啟會自動套用`);
  }

  async function clearRules() {
    await chrome.storage.local.remove(DC.storageKey());
    if (window.__dcApplyObserver) window.__dcApplyObserver.disconnect();
    status('已清除此網站規則。已自動套用的效果請重新整理頁面以恢復');
  }

  root.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-a]');
    if (!b || b.disabled) return;
    const a = b.dataset.a;
    if (a === 'pick') startPick();
    else if (a === 'page') setRoot(document.body);
    else if (a === 'close') toggle();
    else if (a === 'side') panel.classList.toggle('left');
    else if (a === 'hide' || a === 'stretch' || a === 'focus') act(a);
    else if (a === 'up') {
      if (selected.parent) select(selected.parent);
      else if (selected.el.parentElement && selected.el !== document.body) { setRoot(selected.el.parentElement); }
    }
    else if (a === 'locate') selected.inner.scrollIntoView({ block: 'center', behavior: 'smooth' });
    else if (a === 'undo') { const u = undoStack.pop(); if (u) { u.undo(); status('已復原上一步'); rebuild(); } }
    else if (a === 'reset') { while (undoStack.length) undoStack.pop().undo(); status('已還原本次所有變更'); rebuild(); }
    else if (a === 'save') saveRules().catch((err) => status('儲存失敗：' + err.message));
    else if (a === 'clear') clearRules().catch((err) => status('清除失敗：' + err.message));
  });

  function toggle() {
    const showing = host.style.display !== 'none';
    if (showing) { host.style.display = 'none'; running = false; endPick(); }
    else { host.style.display = ''; running = true; requestAnimationFrame(loop); runAnalysis(); }
  }

  window.__dcUI = { toggle, _debug: { setRoot, select: (el) => { const n = tree && findNode(tree, el); if (n) select(n); return !!n; }, act, getTree: () => tree, getMain: () => mainEl, getAnalysis: () => analysis, undoStack } };
  updateButtons();
  runAnalysis();
})();

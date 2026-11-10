// 頁面分析核心：版面欄位偵測（FR-05）、區塊切分與命名（FR-06）、分類（FR-09～FR-11）。
// 與介面無關：讀取目前頁面的渲染結果，輸出欄位與區塊（資料結構見 docs/實作計畫.md 階段 1）。
// 區塊的名稱、位置描述、判斷依據會直接顯示在面板上，不得包含 HTML 標籤名、class、id 或選擇器（UI-14）。
// 依賴：Readability.js（找正文，選用）。不修改頁面。
window.DCAnalyze = window.DCAnalyze || (() => {
  const SKIP = new Set(['SCRIPT', 'STYLE', 'LINK', 'META', 'NOSCRIPT', 'TEMPLATE', 'BR', 'WBR', 'HEAD', 'TITLE']);
  const LEAF = new Set(['IMG', 'VIDEO', 'AUDIO', 'IFRAME', 'SVG', 'CANVAS', 'PICTURE', 'EMBED', 'OBJECT',
    'INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'P', 'PRE', 'TABLE', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6']);
  const HEADING_SEL = 'h1,h2,h3,h4,h5,h6,[role="heading"]';
  const AD_RE = /(^|[\s_-])(ad|ads|adv|advert|advertisement|adslot|adunit|adsbygoogle|sponsor|sponsored|banner|promo|dfp|gpt|taboola|outbrain)([\s_-]|\d|$)/i;
  const AD_SIZES = [[300, 250], [728, 90], [160, 600], [300, 600], [320, 50], [970, 250], [336, 280], [320, 100], [970, 90], [468, 60]];
  const AD_LABELS = new Set(['廣告', '贊助', '贊助內容', 'advertisement', 'sponsored', 'ad', 'ads']);
  const NAV_ROLES = new Set(['navigation', 'banner', 'contentinfo', 'menu', 'menubar']);

  const MIN_COL_W = 100;   // 欄位最小寬度
  const MIN_COL_H = 150;   // 欄位最小高度（排除頁首裡並排的標誌與選單）
  const MIN_SPLIT_W = 0.4; // 並排欄位的容器至少要有視窗寬度的 40%
  const MAX_DEPTH = 14;

  // ============ 基本工具 ============
  const norm = (s) => (s || '').replace(/\s+/g, ' ').trim();
  const compact = (s) => (s || '').replace(/\s+/g, '');
  const area = (r) => r.width * r.height;
  const vw = () => document.documentElement.clientWidth;
  const isOwnUI = (el) => el.id === 'dc-host';

  function cs(el) { return getComputedStyle(el); }

  /** 可見的子元素；display: contents 的元素視為透明，取它的子元素 */
  function kids(el) {
    const out = [];
    for (const k of el.children) {
      if (SKIP.has(k.tagName) || isOwnUI(k)) continue;
      const s = cs(k);
      if (s.display === 'contents') { out.push(...kids(k)); continue; }
      if (s.display === 'none' || s.visibility === 'hidden') continue;
      const r = k.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) continue;
      out.push(k);
    }
    return out;
  }

  /** 夠大、值得當作區塊或繼續往下切的子元素 */
  const substantialKids = (el) => kids(el).filter((k) => {
    if (cs(k).position === 'fixed') return false;
    const r = k.getBoundingClientRect();
    return r.height >= 8 && area(r) >= 400;
  });

  const isFixed = (el) => cs(el).position === 'fixed';

  /** 頁面座標的矩形（加上捲動量，捲動後仍一致） */
  function docRect(el) {
    const r = el.getBoundingClientRect();
    return { x: Math.round(r.left + scrollX), y: Math.round(r.top + scrollY), width: Math.round(r.width), height: Math.round(r.height) };
  }
  function unionRect(els) {
    const rs = els.map((e) => e.getBoundingClientRect());
    const l = Math.min(...rs.map((r) => r.left)), t = Math.min(...rs.map((r) => r.top));
    const r = Math.max(...rs.map((x) => x.right)), b = Math.max(...rs.map((x) => x.bottom));
    return { x: Math.round(l + scrollX), y: Math.round(t + scrollY), width: Math.round(r - l), height: Math.round(b - t) };
  }

  function lca(a, b) {
    const set = new Set();
    for (let x = a; x; x = x.parentElement) set.add(x);
    for (let y = b; y; y = y.parentElement) if (set.has(y)) return y;
    return null;
  }

  const landmarkOf = (el) => {
    const role = el.getAttribute('role');
    if (el.tagName === 'HEADER' || role === 'banner') return 'header';
    if (el.tagName === 'FOOTER' || role === 'contentinfo') return 'footer';
    if (el.tagName === 'NAV' || NAV_ROLES.has(role)) return 'nav';
    return null;
  };

  function linkStats(el) {
    const text = compact(el.textContent).length;
    let linkText = 0, links = 0;
    for (const a of el.querySelectorAll('a[href]')) {
      links++;
      linkText += compact(a.textContent).length;
    }
    return { links, text, density: text ? linkText / text : 0 };
  }

  function firstHeading(el) {
    const h = el.matches(HEADING_SEL) ? el : el.querySelector(HEADING_SEL);
    const t = h ? norm(h.textContent) : '';
    return t ? (t.length > 24 ? t.slice(0, 24) + '…' : t) : '';
  }

  // ============ 正文（FR-09） ============
  // Readability 只輸出乾淨的文章 HTML，不告訴我們是頁面上哪個元素。
  // 取文章第一段與最後一段的文字回到頁面上找，再取共同祖先。
  // 段落太少、太短時視為沒有明確正文（例如搜尋結果列表，AC-12）。
  function findMain() {
    if (typeof Readability !== 'function') return null;
    let article;
    try { article = new Readability(document.cloneNode(true)).parse(); } catch { return null; }
    if (!article || !article.content) return null;
    const pdoc = new DOMParser().parseFromString(article.content, 'text/html'); // 不會執行或載入內容
    const paras = [...pdoc.querySelectorAll('p, li, pre, blockquote, h2, h3')]
      .map((p) => norm(p.textContent)).filter((t) => t.length >= 30);
    const total = paras.reduce((n, t) => n + t.length, 0);
    if (paras.length < 2 || total < 150) return null;
    const probe = (snippet) => {
      let best = null, bestLen = Infinity;
      for (const el of document.body.querySelectorAll('p, li, pre, blockquote, h2, h3, td, div')) {
        if (el.closest('#dc-host')) continue;
        const t = norm(el.textContent);
        if (t.length < 2000 && t.length < bestLen && t.includes(snippet)) { best = el; bestLen = t.length; }
      }
      return best;
    };
    const first = probe(paras[0].slice(0, 40));
    const last = probe(paras[paras.length - 1].slice(0, 40));
    if (!first) return null;
    if (!last || first === last) return first.parentElement;
    return lca(first, last);
  }

  // ============ 廣告（FR-10） ============
  /** 是廣告就回傳判斷依據（給使用者看的文字），否則 null */
  function adReason(el, main) {
    if (main && (el === main || el.contains(main))) return null;
    const idc = (el.id || '') + ' ' + (typeof el.className === 'string' ? el.className : (el.getAttribute('class') || ''));
    if (AD_RE.test(idc)) return '名稱含廣告關鍵字';
    if (el.tagName === 'IFRAME' && el.src) {
      try { if (new URL(el.src, location.href).origin !== location.origin) return '來自其他網站的嵌入內容'; } catch { /* 無效網址 */ }
    }
    const r = el.getBoundingClientRect();
    if (AD_SIZES.some(([w, h]) => Math.abs(r.width - w) <= 2 && Math.abs(r.height - h) <= 2)) return '標準廣告尺寸';
    for (const k of el.children) {
      const t = norm(k.textContent).toLowerCase();
      if (t && t.length <= 12 && AD_LABELS.has(t)) return '含「廣告」標記文字';
    }
    return null;
  }

  function adSize(el) {
    const r = el.getBoundingClientRect();
    const hit = AD_SIZES.find(([w, h]) => Math.abs(r.width - w) <= 2 && Math.abs(r.height - h) <= 2);
    return hit ? `${hit[0]}×${hit[1]}` : '';
  }

  /** 在 root 底下找出最外層的廣告元素 */
  function findAds(root, main, out) {
    for (const k of root.children) {
      if (SKIP.has(k.tagName) || isOwnUI(k)) continue;
      const r = k.getBoundingClientRect();
      if (r.width >= 40 && r.height >= 20) {
        const why = adReason(k, main);
        if (why) { out.push({ el: k, why }); continue; } // 只取最外層
      }
      if (k.children.length) findAds(k, main, out);
    }
  }

  // ============ 版面欄位（FR-05） ============
  /** 在容器的子元素中找出水平並排的一組（欄位候選），找不到回傳 null */
  function sideBySide(container) {
    const cands = kids(container)
      .filter((k) => !isFixed(k))
      .map((el) => ({ el, r: el.getBoundingClientRect() }))
      .filter((c) => c.r.height >= MIN_COL_H && c.r.width >= MIN_COL_W);
    if (cands.length < 2) return null;
    cands.sort((a, b) => area(b.r) - area(a.r));
    const anchor = cands[0];
    const row = [anchor];
    for (const c of cands.slice(1)) {
      const v = Math.min(c.r.bottom, anchor.r.bottom) - Math.max(c.r.top, anchor.r.top);
      if (v < 0.5 * Math.min(c.r.height, anchor.r.height)) continue;
      if (row.some((o) => Math.min(c.r.right, o.r.right) - Math.max(c.r.left, o.r.left) > 2)) continue;
      row.push(c);
    }
    if (row.length < 2) return null;
    return row.sort((a, b) => a.r.left - b.r.left);
  }

  /** 由上而下找出面積最大的並排容器 */
  function findSplit() {
    const minW = vw() * MIN_SPLIT_W;
    let best = null, bestArea = 0;
    const queue = [[document.body, 0]];
    while (queue.length) {
      const [el, depth] = queue.shift();
      const row = sideBySide(el);
      if (row) {
        const a = row.reduce((n, c) => n + area(c.r), 0);
        if (a > bestArea) { best = { container: el, row }; bestArea = a; }
      }
      if (depth >= MAX_DEPTH) continue;
      for (const k of kids(el)) {
        if (LEAF.has(k.tagName) || isFixed(k)) continue;
        if (k.getBoundingClientRect().width >= minW) queue.push([k, depth + 1]);
      }
    }
    return best;
  }

  /** 沒有並排欄位時：從 body 往下穿過單一子元素的包裝層，取面積最大的子元素作為主欄 */
  function findCore(main) {
    let el = document.body;
    for (let i = 0; i < MAX_DEPTH; i++) {
      const ks = kids(el).filter((k) => !isFixed(k) && cs(k).position !== 'absolute');
      if (!ks.length) return el;
      if (ks.length === 1) { el = ks[0]; continue; }
      if (main) {
        const holder = ks.find((k) => k.contains(main));
        if (holder) return holder;
      }
      return ks.reduce((a, b) => (area(b.getBoundingClientRect()) > area(a.getBoundingClientRect()) ? b : a));
    }
    return el;
  }

  /** core 以外、文件順序在它之前／之後的元素，分別歸入上方與下方區域 */
  function bands(core, extraTop = [], extraBottom = []) {
    const top = [...extraTop], bottom = [...extraBottom];
    for (let cur = core; cur && cur !== document.body; cur = cur.parentElement) {
      const parent = cur.parentElement;
      if (!parent) break;
      for (const s of kids(parent)) {
        if (s === cur || s.contains(cur) || isFixed(s) || cs(s).position === 'absolute') continue;
        const pos = cur.compareDocumentPosition(s);
        if (pos & Node.DOCUMENT_POSITION_PRECEDING) top.push(s);
        else if (pos & Node.DOCUMENT_POSITION_FOLLOWING) bottom.push(s);
      }
    }
    const byOrder = (a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);
    return { top: top.sort(byOrder), bottom: bottom.sort(byOrder) };
  }

  const hasLandmark = (els, kind) => els.some((e) => (kind === 'header'
    ? ['header', 'nav'].includes(landmarkOf(e)) || e.querySelector('header,[role="banner"],nav,[role="navigation"]')
    : landmarkOf(e) === 'footer' || e.querySelector('footer,[role="contentinfo"]')));

  function layoutKind(container, rowEls) {
    const d = cs(container).display;
    if (d.includes('flex')) return 'flex';
    if (d.includes('grid')) return 'grid';
    if (rowEls.some((e) => cs(e).position === 'absolute')) return 'absolute';
    if (rowEls.some((e) => cs(e).float !== 'none')) return 'float';
    return 'other';
  }

  function detectColumns(main) {
    const split = findSplit();
    const columns = [];
    let top, bottom;

    if (split) {
      const rowEls = split.row.map((c) => c.el);
      const rowTop = Math.min(...split.row.map((c) => c.r.top));
      // 容器內不在並排列裡的子元素（例如欄位上方的標題列）
      const extraTop = [], extraBottom = [];
      for (const k of kids(split.container)) {
        if (rowEls.includes(k) || isFixed(k)) continue;
        (k.getBoundingClientRect().bottom <= rowTop + 2 ? extraTop : extraBottom).push(k);
      }
      ({ top, bottom } = bands(split.container, extraTop, extraBottom));

      const layout = layoutKind(split.container, rowEls);
      let mainIdx = main ? rowEls.findIndex((e) => e.contains(main)) : -1;
      if (mainIdx < 0) mainIdx = split.row.reduce((bi, c, i, arr) => (c.r.width > arr[bi].r.width ? i : bi), 0);
      const lefts = mainIdx, rights = rowEls.length - mainIdx - 1;
      split.row.forEach((c, i) => {
        let role = 'side', name;
        if (i === mainIdx) { role = 'main'; name = '主欄'; }
        else if (i < mainIdx) name = lefts > 1 ? `左側欄 ${i + 1}` : '左側欄';
        else name = rights > 1 ? `右側欄 ${i - mainIdx}` : '右側欄';
        // 隱藏側欄時釋出的寬度：欄寬加上與朝向主欄那一側相鄰欄位的間距
        let releasable = 0;
        if (role === 'side' && layout !== 'absolute') {
          const nb = i < mainIdx ? split.row[i + 1] : split.row[i - 1];
          const gap = i < mainIdx ? nb.r.left - c.r.right : c.r.left - nb.r.right;
          releasable = Math.round(c.r.width + Math.max(0, gap));
        }
        columns.push({ role, name, els: [c.el], layout, releasable, stretchable: role === 'main' && layout !== 'absolute' });
      });
    } else {
      const core = findCore(main);
      ({ top, bottom } = bands(core));
      columns.push({ role: 'main', name: '主欄', els: [core], layout: 'single', releasable: 0, stretchable: false });
    }

    if (top.length) columns.unshift({ role: 'header', name: hasLandmark(top, 'header') ? '頁首' : '上方區域', els: top, layout: 'band', releasable: 0, stretchable: false });
    if (bottom.length) columns.push({ role: 'footer', name: hasLandmark(bottom, 'footer') ? '頁尾' : '下方區域', els: bottom, layout: 'band', releasable: 0, stretchable: false });

    const full = vw();
    columns.forEach((c, i) => {
      c.id = String.fromCharCode(65 + i); // A、B、C…，與設計稿一致
      c.rect = c.els.length === 1 ? docRect(c.els[0]) : unionRect(c.els);
      c.width = c.rect.width;
      c.fullWidth = c.width >= full - 4;
    });
    return columns;
  }

  // ============ 區塊切分（FR-06） ============
  /** 由多個相同結構的兄弟元素組成（列表、卡片格線） */
  function isRepeatedList(ks) {
    if (ks.length < 3) return false;
    const sig = (e) => e.tagName + '.' + (typeof e.className === 'string' ? e.className : '');
    const counts = new Map();
    for (const k of ks) counts.set(sig(k), (counts.get(sig(k)) || 0) + 1);
    return Math.max(...counts.values()) >= Math.max(3, ks.length * 0.6);
  }

  /** 是否作為一個完整區塊，不再往下切 */
  function isUnit(el, ks, main) {
    if (main && el === main) return true;
    if (main && el.contains(main)) return false;
    if (landmarkOf(el)) return true;
    if (LEAF.has(el.tagName) || el.tagName === 'FORM' || !ks.length) return true;
    if (ks[0].matches(HEADING_SEL) || (ks[0].firstElementChild && ks[0].firstElementChild.matches(HEADING_SEL) && ks.length === 1)) return true;
    if (isRepeatedList(ks)) return true;
    if (el.getBoundingClientRect().height < 60) return true;
    return false;
  }

  function segment(el, main, out, depth) {
    const ks = substantialKids(el);
    if (depth >= MAX_DEPTH || adReason(el, main) || isUnit(el, ks, main)) { out.push(el); return; }
    if (ks.length === 1) { segment(ks[0], main, out, depth + 1); return; } // 包裝層
    for (const k of ks) segment(k, main, out, depth + 1);
  }

  // ============ 分類（FR-09～FR-11）與命名 ============
  function classify(el, ctx) {
    if (el === ctx.main) {
      return { category: 'main', reason: 'Readability 判定正文' + (el.querySelector('h1') ? '，含主標題' : '') };
    }
    const ad = adReason(el, ctx.main);
    if (ad) return { category: 'ad', reason: ad };
    const ls = linkStats(el);
    const lm = landmarkOf(el);
    const listy = ls.links >= 2 && ls.density >= 0.6;
    if (lm === 'header') return { category: 'nav', reason: '頁首地標' + (listy ? '，內容幾乎全是連結' : '') };
    if (lm === 'footer') return { category: 'nav', reason: '頁尾地標' };
    if (lm === 'nav') return { category: 'nav', reason: '導覽地標' };
    const heading = firstHeading(el);
    if (listy && !heading && (ctx.col.role === 'header' || ctx.col.role === 'footer' || ls.density >= 0.9)) {
      return { category: 'nav', reason: '沒有標題、幾乎全是連結的選單' };
    }
    if (listy && heading && ctx.col.role !== 'main') return { category: 'secondary', reason: '有標題的連結清單，不在正文欄' };
    if (listy && ctx.main && (ctx.main.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING)) {
      return { category: 'secondary', reason: `連結文字佔 ${Math.round(ls.density * 100)}%，位於正文之後` };
    }
    if (listy) return { category: 'secondary', reason: `連結文字佔 ${Math.round(ls.density * 100)}%` };
    return { category: 'secondary', reason: '不是正文、廣告或導覽' };
  }

  function nameOf(el, category, ctx, parentBlock) {
    if (category === 'main') {
      const h = el.querySelector('h1') || el.querySelector(HEADING_SEL);
      const title = norm(h ? h.textContent : document.title);
      return '文章' + (title ? '｜' + title : '');
    }
    if (category === 'ad') {
      let prefix = '';
      if (parentBlock && parentBlock.category === 'main') prefix = '文中';
      else if (ctx.col.role === 'side') prefix = '側欄';
      else if (ctx.col.role === 'header') prefix = '頁首';
      else if (ctx.col.role === 'footer') prefix = '頁尾';
      const size = adSize(el);
      return `${prefix}廣告${size ? ' ' + size : ''}`;
    }
    const ls = linkStats(el);
    const lm = landmarkOf(el);
    if (lm === 'header') return ls.links >= 2 ? `頁首選單（${ls.links} 個連結）` : '頁首';
    if (lm === 'footer') return ls.links >= 3 ? `頁尾（${ls.links} 個連結）` : '頁尾';
    if (lm === 'nav') return `導覽選單（${ls.links} 個連結）`;
    const linkHeavy = ls.links >= 2 && ls.density >= 0.5;
    // 列表、卡片格線：以項目數命名，不取第一個項目的標題
    const ks = substantialKids(el);
    if (isRepeatedList(ks) && !ks[0].matches(HEADING_SEL)) {
      return linkHeavy ? `${ls.links} 則連結` : `${ks.length} 個項目`;
    }
    const heading = firstHeading(el);
    if (heading) return linkHeavy ? `${heading}（${ls.links} 則連結）` : heading;
    if (linkHeavy) return `${ls.links} 則連結`;
    const imgs = el.querySelectorAll('img, picture, svg').length;
    if (imgs && ls.text < 20) return `${imgs} 張圖片`;
    if (el.querySelector('form, input, textarea, select')) return '表單';
    if (el.querySelector('video') || el.tagName === 'VIDEO') return '影片';
    if (ls.links >= 2) return `${ls.links} 則連結`;
    return null; // 由位置描述命名
  }

  const COPYRIGHT_RE = /©|版權|copyright|all rights reserved/i;

  function describePositions(blocks, ctx) {
    const byCol = new Map();
    for (const b of blocks) {
      if (!byCol.has(b.columnId)) byCol.set(b.columnId, []);
      byCol.get(b.columnId).push(b);
    }
    for (const [colId, list] of byCol) {
      const col = ctx.columns.find((c) => c.id === colId);
      const colName = col ? col.name : '浮動層';
      const tops = list.filter((b) => !b.parentId).sort((a, b) => a.rect.y - b.rect.y);
      for (const b of list) {
        let detail = '';
        if (!col) detail = '浮動在畫面上';
        else if (b.category === 'main') detail = `約 ${Math.max(10, Math.round(compact(b.el.textContent).length / 10) * 10)} 字`;
        else if (b.parentId && ctx.main && ctx.main.contains(b.el)) {
          const n = [...ctx.main.querySelectorAll('p')].filter((p) => p.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING && !p.contains(b.el)).length;
          detail = n ? `文章第 ${n} 段後` : '文章開頭';
        } else if (['sticky', 'fixed'].includes(cs(b.el).position)) detail = '固定在頂端';
        else if (col.role === 'footer' && COPYRIGHT_RE.test(b.el.textContent)) detail = '版權資訊';
        else if (col.role === 'main' && ctx.main && !b.parentId && !b.el.contains(ctx.main)) {
          detail = ctx.main.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? '文章下方' : '文章上方';
        } else if (!b.parentId && tops.length >= 2) {
          const i = tops.indexOf(b);
          detail = i === 0 ? '頂端' : i === tops.length - 1 ? '底部' : '中段';
        }
        b.position = detail ? `${colName} · ${detail}` : colName;
        if (!b.name) b.name = `${colName}${detail && detail !== '浮動在畫面上' ? detail : ''}的區塊`;
      }
    }
  }

  // ============ 主程式 ============
  /**
   * 分析目前頁面。
   * @returns {{ columns, blocks, main, mainFound, layoutName, stats }}
   *   columns: [{ id, name, role: 'header'|'main'|'side'|'footer', rect, width, releasable, stretchable, layout, els }]
   *   blocks:  [{ id, name, category: 'main'|'secondary'|'nav'|'ad', columnId, parentId, position, reason, rect, hidden, el }]
   */
  function analyze() {
    const t0 = performance.now();
    // 被本工具隱藏的區塊仍要出現在結果裡（標示已隱藏），分析時暫時停用隱藏樣式表
    const hideSheet = document.getElementById('dc-style');
    if (hideSheet && hideSheet.sheet) hideSheet.sheet.disabled = true;
    try {
      const main = findMain();
      const columns = detectColumns(main);
      const ctx = { main, columns };
      const blocks = [];
      let n = 0;
      const add = (el, col, category, reason, parent) => {
        const b = { id: 'b' + (++n), name: null, category, columnId: col ? col.id : null, parentId: parent ? parent.id : null,
          position: '', reason, rect: docRect(el), hidden: el.hasAttribute('data-dc-hidden'), el };
        b.name = nameOf(el, category, { ...ctx, col: col || { role: 'overlay' } }, parent);
        blocks.push(b);
        return b;
      };

      for (const col of columns) {
        const units = [];
        for (const el of col.els) segment(el, main, units, 0);
        for (const el of units) {
          const { category, reason } = classify(el, { ...ctx, col });
          const b = add(el, col, category, reason, null);
          if (category === 'ad') continue;
          // 區塊內部的廣告（例如文中廣告）另外列為區塊
          const ads = [];
          findAds(el, main, ads);
          for (const a of ads) add(a.el, col, 'ad', a.why, b);
        }
      }

      // 固定在畫面上的浮動元素（彈窗、黏性廣告）
      for (const el of [...kids(document.body), ...kids(document.body).flatMap((k) => kids(k))]) {
        if (!isFixed(el) || isOwnUI(el) || area(el.getBoundingClientRect()) < 5000) continue;
        if (blocks.some((b) => b.el === el || b.el.contains(el))) continue;
        const ad = adReason(el, main);
        add(el, null, ad ? 'ad' : 'secondary', ad || '固定在畫面上的浮動區塊', null);
      }

      describePositions(blocks, ctx);

      const sides = columns.filter((c) => c.role === 'side').length;
      const layoutName = (['單欄', '雙欄', '三欄'][sides] || `${sides + 1} 欄`) + (main ? '文章頁' : '頁面');
      const elements = document.body.getElementsByTagName('*').length;
      return { columns, blocks, main, mainFound: !!main, layoutName, stats: { ms: Math.round(performance.now() - t0), elements } };
    } finally {
      if (hideSheet && hideSheet.sheet) hideSheet.sheet.disabled = false;
    }
  }

  /** 隱藏指定的側欄後，主欄預計的寬度（FR-23 的預覽用） */
  function expandedWidth(result, hiddenColumnIds) {
    const main = result.columns.find((c) => c.role === 'main');
    if (!main) return 0;
    if (!main.stretchable) return main.width;
    return main.width + result.columns
      .filter((c) => c.role === 'side' && hiddenColumnIds.includes(c.id))
      .reduce((n, c) => n + c.releasable, 0);
  }

  return { analyze, findMain, expandedWidth };
})();

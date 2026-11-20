// 頁面分析核心：版面段落與欄位偵測（FR-05）、區塊切分與命名（FR-06）、分類（FR-09～FR-11）、
// 固定與黏住元素的畫面位置（FR-24）。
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
  const MAX_EXPAND = 3;     // 段落最多往下展開幾層
  const HERO_TOP_VH = 1.5;  // 主視覺的頂端要在頁面前幾個視窗高度內
  const HERO_MIN_FONT = 28; // 沒有 h1 時，主視覺標題的最小字級（px）
  const HERO_MAX_TEXT = 600; // 主視覺的文字上限（字）
  const VISUAL_HEADING_MIN_FONT = 24; // 視覺標題（大字段落）的最小字級（px）
  const VISUAL_HEADING_RATIO = 1.5;   // 視覺標題字級至少是所在元素字級的幾倍
  const VISUAL_HEADING_MAX_TEXT = 40; // 視覺標題的文字上限（字）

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
  /** 在 root 底下找出含這段文字、文字最短的元素 */
  function probe(snippet, root = document.body) {
    let best = null, bestLen = Infinity;
    for (const el of root.querySelectorAll('p, li, pre, blockquote, h2, h3, td, div')) {
      if (el.closest('#dc-host')) continue;
      const t = norm(el.textContent);
      if (t.length < 2000 && t.length < bestLen && t.includes(snippet)) { best = el; bestLen = t.length; }
    }
    return best;
  }

  /** 正文元素與 Readability 找到的正文段落文字（之後收斂正文用）；沒有明確正文時 el 為 null */
  function readArticle() {
    const none = { el: null, paras: [] };
    if (typeof Readability !== 'function') return none;
    let article;
    try { article = new Readability(document.cloneNode(true)).parse(); } catch { return none; }
    if (!article || !article.content) return none;
    const pdoc = new DOMParser().parseFromString(article.content, 'text/html'); // 不會執行或載入內容
    const paras = [...pdoc.querySelectorAll('p, li, pre, blockquote, h2, h3')]
      .map((p) => norm(p.textContent)).filter((t) => t.length >= 30);
    const total = paras.reduce((n, t) => n + t.length, 0);
    if (paras.length < 2 || total < 150) return none;
    const first = probe(paras[0].slice(0, 40));
    const last = probe(paras[paras.length - 1].slice(0, 40));
    if (!first) return none;
    if (!last || first === last) return { el: first.parentElement, paras };
    return { el: lca(first, last), paras };
  }

  /** 正文元素（已收斂到單一段落，與 analyze().main 相同）；沒有明確正文時為 null。供手動除錯 */
  const findMain = () => narrowMain(readArticle());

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
      if (k.matches('a[href]')) continue; // 連結文字（例如導覽列的「贊助」）不是廣告標記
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

  /** 由上而下找出面積最大的並排容器（從 root 開始，root 預設為 body） */
  function findSplit(root = document.body) {
    const minW = vw() * MIN_SPLIT_W;
    let best = null, bestArea = 0;
    const queue = [[root, 0]];
    while (queue.length) {
      const [el, depth] = queue.shift();
      const row = el.getBoundingClientRect().width >= minW ? sideBySide(el) : null;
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

  // ============ 主視覺（FR-06） ============
  /**
   * 頁面上方、含大標題加連結或按鈕的區域（KV／hero）：整塊視為一個區塊，不再往下切，也不切成欄位。
   * 條件：頂端在頁面前 1.5 個視窗高度內、含 h1 或第一個標題字級 ≥ 28px、文字 ≤ 600 字、標題以外有連結或按鈕。
   */
  function isHero(el) {
    const r = el.getBoundingClientRect();
    if (r.top + scrollY > innerHeight * HERO_TOP_VH) return false;
    const h1 = el.querySelector('h1');
    const h = h1 || (el.matches(HEADING_SEL) ? el : el.querySelector(HEADING_SEL));
    if (!h || h === el) return false;
    if (!h1 && parseFloat(cs(h).fontSize) < HERO_MIN_FONT) return false;
    if (compact(el.textContent).length > HERO_MAX_TEXT) return false;
    return [...el.querySelectorAll('a[href], button')].some((x) => !h.contains(x));
  }

  // ============ 版面段落與欄位（FR-05，ADR-009） ============
  /** 流內可見的子元素（不含固定與絕對定位） */
  const flowKids = (el) => kids(el).filter((k) => !isFixed(k) && cs(k).position !== 'absolute');

  /** 候選段落能否再展開成它的子元素：不含正文、不是頁首頁尾地標、子元素上下堆疊且至少兩個夠高 */
  function canExpand(el, main) {
    if (main && el.contains(main)) return false;
    const lm = landmarkOf(el);
    if (lm === 'header' || lm === 'footer') return false;
    const ks = flowKids(el);
    if (ks.length < 2 || sideBySide(el)) return false;
    return ks.filter((k) => k.getBoundingClientRect().height >= MIN_COL_H).length >= 2;
  }

  /** 候選段落：穿過單一子元素的包裝層，取第一個有多個流內子元素的元素的子元素，再有條件地展開 */
  function sectionCandidates(main) {
    let el = document.body, ks = flowKids(el);
    for (let i = 0; i < MAX_DEPTH && ks.length === 1 && !LEAF.has(ks[0].tagName); i++) { el = ks[0]; ks = flowKids(el); }
    // 沒有任何可見內容（沒有可見子元素也沒有文字）：沒有段落，列表顯示空狀態（UI-03）
    // 以 kids 判斷（不排除絕對定位的子元素，例如只有絕對定位圖片的頁面仍有內容）；innerText 不含 script 與隱藏元素的文字
    if (!ks.length && !kids(el).length && !norm(el.innerText)) return [];
    if (ks.length <= 1) return [ks[0] || el];
    const out = [];
    const walk = (k, depth) => {
      if (depth < MAX_EXPAND && canExpand(k, main)) flowKids(k).forEach((c) => walk(c, depth + 1));
      else out.push(k);
    };
    ks.forEach((k) => walk(k, 0));
    return out;
  }

  /**
   * 正文元素包含兩個以上的候選段落時（正文段落分散在多段，共同祖先是段落的外層），
   * 收斂到含最多正文段落文字的那一段（同分取較前面的），以該段內第一段與最後一段正文的共同祖先為正文元素。
   * 確保正文段一定是主欄所在的段（FR-05、FR-09）。
   */
  function narrowMain(article) {
    const main = article.el;
    if (!main) return null;
    const inside = sectionCandidates(main).filter((c) => c !== main && main.contains(c));
    if (inside.length < 2) return main;
    // 每段正文找回頁面上的元素；連結文字佔一半以上的（例如圖示格線的連結）不算正文
    const counts = new Map();
    for (const p of article.paras) {
      const el = probe(p.slice(0, 40), main);
      if (!el || linkStats(el).density >= 0.5) continue;
      const c = inside.find((x) => x.contains(el));
      if (c) counts.set(c, (counts.get(c) || 0) + p.length);
    }
    let best = null, bestN = 0;
    for (const c of inside) if ((counts.get(c) || 0) > bestN) { best = c; bestN = counts.get(c); }
    // 收斂不到任何一段（正文段落都是連結清單或找不回頁面元素）：視為沒有明確正文，避免「找到正文」卻沒有主欄
    if (!best) return null;
    const found = article.paras.map((p) => probe(p.slice(0, 40), best)).filter(Boolean);
    if (!found.length) return best;
    const el = found.length === 1 || found[0] === found[found.length - 1]
      ? found[0].parentElement : lca(found[0], found[found.length - 1]);
    return el && best.contains(el) ? el : best;
  }

  /** 段落內並排區域以外的元素（位在並排區域之前、之後），各自成為一段 */
  function splitExtras(root, split) {
    const rowEls = split.row.map((c) => c.el);
    const rowTop = Math.min(...split.row.map((c) => c.r.top));
    const before = [], after = [];
    for (const k of flowKids(split.container)) {
      if (rowEls.includes(k)) continue;
      (k.getBoundingClientRect().bottom <= rowTop + 2 ? before : after).push(k);
    }
    for (let cur = split.container; cur !== root; cur = cur.parentElement) {
      for (const s of flowKids(cur.parentElement)) {
        if (s === cur) continue;
        (cur.compareDocumentPosition(s) & Node.DOCUMENT_POSITION_PRECEDING ? before : after).push(s);
      }
    }
    const byOrder = (a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);
    return { before: before.sort(byOrder), after: after.sort(byOrder) };
  }

  const POS3 = ['左欄', '中欄', '右欄'];

  function detectColumns(main) {
    const cands = sectionCandidates(main);
    const headerish = (els) => hasLandmark(els, 'header') && !(main && els.some((e) => e.contains(main)));
    const footerish = (els) => hasLandmark(els, 'footer') && !(main && els.some((e) => e.contains(main)));

    // 先決定段落（每段為 { els, split }），頁首、頁尾與主視覺不切欄位
    const secs = [];
    cands.forEach((s, i) => {
      const edge = (i === 0 && headerish([s])) || (i === cands.length - 1 && footerish([s]));
      let split = edge || (!(main && s.contains(main)) && isHero(s)) ? null : findSplit(s);
      // 並排容器在正文元素之內（或就是正文元素）時，是正文內部的排版，不切欄位
      if (split && main && main.contains(split.container)) split = null;
      if (!split) { secs.push({ els: [s], split: null }); return; }
      const { before, after } = splitExtras(s, split);
      if (before.length) secs.push({ els: before, split: null });
      secs.push({ els: split.row.map((c) => c.el), split });
      if (after.length) secs.push({ els: after, split: null });
    });

    const columns = [], sections = [];
    const full = vw();
    secs.forEach((sec, si) => {
      const index = si + 1;
      const hasMain = !!main && sec.els.some((e) => e.contains(main));
      const isHeader = si === 0 && headerish(sec.els);
      const isFooter = si === secs.length - 1 && si > 0 && footerish(sec.els);
      const section = { id: 'S' + index, index, name: isHeader ? '頁首' : isFooter ? '頁尾' : `第 ${index} 段`, rect: null, columnIds: [] };
      const cols = [];
      if (!sec.split) {
        if (hasMain) cols.push({ role: 'main', name: '主欄', layout: 'single', stretchable: false });
        else if (isHeader) cols.push({ role: 'header', name: '頁首', layout: 'single' });
        else if (isFooter) cols.push({ role: 'footer', name: '頁尾', layout: 'single' });
        else cols.push({ role: 'section', name: section.name, layout: 'single' });
        cols[0].els = sec.els;
      } else {
        const row = sec.split.row, rowEls = row.map((c) => c.el);
        const layout = layoutKind(sec.split.container, rowEls);
        if (hasMain) {
          let mainIdx = rowEls.findIndex((e) => e.contains(main));
          if (mainIdx < 0) mainIdx = row.reduce((bi, c, i, arr) => (c.r.width > arr[bi].r.width ? i : bi), 0);
          const lefts = mainIdx, rights = rowEls.length - mainIdx - 1;
          row.forEach((c, i) => {
            let role = 'side', name;
            if (i === mainIdx) { role = 'main'; name = '主欄'; }
            else if (i < mainIdx) name = lefts > 1 ? `左側欄 ${i + 1}` : '左側欄';
            else name = rights > 1 ? `右側欄 ${i - mainIdx}` : '右側欄';
            // 隱藏側欄時釋出的寬度：欄寬加上與朝向主欄那一側相鄰欄位的間距
            let releasable = 0;
            if (role === 'side' && layout !== 'absolute') {
              const nb = i < mainIdx ? row[i + 1] : row[i - 1];
              const gap = i < mainIdx ? nb.r.left - c.r.right : c.r.left - nb.r.right;
              releasable = Math.round(c.r.width + Math.max(0, gap));
            }
            cols.push({ role, name, els: [c.el], layout, releasable, stretchable: role === 'main' && layout !== 'absolute' });
          });
        } else {
          row.forEach((c, i) => {
            const pos = row.length <= 3 ? POS3[row.length === 2 && i === 1 ? 2 : i] : `第 ${i + 1} 欄`;
            cols.push({ role: 'section', name: `第 ${index} 段 · ${pos}`, els: [c.el], layout });
          });
        }
      }
      for (const c of cols) {
        c.id = String.fromCharCode(65 + columns.length); // A、B、C…，與設計稿一致
        c.sectionId = section.id;
        if (c.releasable == null) c.releasable = 0;
        if (c.stretchable == null) c.stretchable = false;
        c.rect = c.els.length === 1 ? docRect(c.els[0]) : unionRect(c.els);
        c.width = c.rect.width;
        c.fullWidth = c.width >= full - 4;
        section.columnIds.push(c.id);
        columns.push(c);
      }
      section.rect = unionRect(cols.flatMap((c) => c.els));
      sections.push(section);
    });
    return { columns, sections };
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

  /**
   * 視覺標題：以大字段落代替標題元素（例如數字卡片的「1,671」）。
   * 條件：el 的第一個子元素不是也不含標題元素、文字 ≤ 40 字、字級 ≥ 24px 且 ≥ el 字級的 1.5 倍。
   */
  function visualHeading(el, ks = substantialKids(el)) {
    const k = ks[0];
    if (!k || (LEAF.has(k.tagName) && k.tagName !== 'P')) return null;
    if (k.matches(HEADING_SEL) || k.querySelector(HEADING_SEL)) return null;
    const t = norm(k.textContent);
    if (!t || t.length > VISUAL_HEADING_MAX_TEXT) return null;
    const fs = parseFloat(cs(k).fontSize), base = parseFloat(cs(el).fontSize);
    return fs >= VISUAL_HEADING_MIN_FONT && fs >= base * VISUAL_HEADING_RATIO ? k : null;
  }

  /** 是否作為一個完整區塊，不再往下切 */
  function isUnit(el, ks, main) {
    if (main && el === main) return true;
    if (main && el.contains(main)) return false;
    if (landmarkOf(el)) return true;
    if (isHero(el)) return true;
    if (LEAF.has(el.tagName) || el.tagName === 'FORM' || !ks.length) return true;
    if (ks[0].matches(HEADING_SEL) || (ks[0].firstElementChild && ks[0].firstElementChild.matches(HEADING_SEL) && ks.length === 1)) return true;
    if (ks.length >= 2 && visualHeading(el, ks)) return true;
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
    let heading = firstHeading(el);
    if (!heading) {
      const vh = visualHeading(el, ks);
      const t = vh ? norm(vh.textContent) : '';
      heading = t.length > 24 ? t.slice(0, 24) + '…' : t;
    }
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

  // ============ 固定與黏住元素（FR-24） ============
  /** 區塊元素本身或它在欄位內的祖先為 position: sticky 時，回傳最外層的黏住元素 */
  function stickyOf(el, col) {
    let found = null;
    for (let x = el; x && x !== document.body; x = x.parentElement) {
      if (cs(x).position === 'sticky') found = x;
      if (col && col.els.includes(x)) break;
    }
    return found;
  }

  /** 固定元素所在的畫面區域：貼齊上下緣的寬橫條為頂端／底部，其他依中心點所在位置 */
  function screenArea(el) {
    const r = el.getBoundingClientRect(), W = innerWidth, H = innerHeight;
    if (r.width >= W / 2 && r.top <= 2) return '畫面頂端';
    if (r.width >= W / 2 && r.bottom >= H - 2) return '畫面底部';
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    if (cx > W / 3 && cx < W * 2 / 3 && cy > H / 3 && cy < H * 2 / 3) return '畫面中央';
    return '畫面' + (cx < W / 2 ? '左' : '右') + (cy < H / 2 ? '上角' : '下角');
  }

  /**
   * 固定與黏住區塊在畫面上的位置。固定區塊一個項目；黏住的以最外層黏住元素為單位，
   * 同一個黏住元素裡的區塊合成一個項目（blockIds），矩形為黏住元素黏住後的位置。
   */
  function viewportOf(blocks, columns) {
    const items = [], bySticky = new Map();
    const box = (r, y) => ({ x: Math.round(r.left), y: Math.round(y), width: Math.round(r.width), height: Math.round(r.height) });
    for (const b of blocks) {
      const col = columns.find((c) => c.id === b.columnId) || null;
      if (!col && isFixed(b.el)) { items.push({ blockId: b.id, blockIds: [b.id], rect: box(b.el.getBoundingClientRect(), b.el.getBoundingClientRect().top), sticky: false }); continue; }
      const st = stickyOf(b.el, col);
      if (!st) continue;
      if (bySticky.has(st)) { bySticky.get(st).blockIds.push(b.id); continue; }
      const s = cs(st), sr = st.getBoundingClientRect();
      const y = s.top !== 'auto' ? parseFloat(s.top) : innerHeight - (parseFloat(s.bottom) || 0) - sr.height;
      const item = { blockId: b.id, blockIds: [b.id], rect: box(sr, y), sticky: true };
      bySticky.set(st, item);
      items.push(item);
    }
    return { width: innerWidth, height: innerHeight, items };
  }

  function describePositions(blocks, ctx) {
    const byCol = new Map();
    for (const b of blocks) {
      if (!byCol.has(b.columnId)) byCol.set(b.columnId, []);
      byCol.get(b.columnId).push(b);
    }
    for (const [colId, list] of byCol) {
      const col = ctx.columns.find((c) => c.id === colId);
      const colName = col ? col.name : '畫面';
      const tops = list.filter((b) => !b.parentId).sort((a, b) => a.rect.y - b.rect.y);
      for (const b of list) {
        let detail = '';
        if (!col) { b.position = `${screenArea(b.el)} · 固定`; if (!b.name) b.name = `${screenArea(b.el)}的浮動區塊`; continue; }
        if (!b.parentId && b.category !== 'main' && isHero(b.el)) detail = '主視覺';
        else if (b.category === 'main') detail = `約 ${Math.max(10, Math.round(compact(b.el.textContent).length / 10) * 10)} 字`;
        else if (b.parentId && ctx.main && ctx.main.contains(b.el)) {
          const n = [...ctx.main.querySelectorAll('p')].filter((p) => p.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING && !p.contains(b.el)).length;
          detail = n ? `文章第 ${n} 段後` : '文章開頭';
        } else if (stickyOf(b.el, col)) detail = '固定在頂端';
        else if (col.role === 'footer' && COPYRIGHT_RE.test(b.el.textContent)) detail = '版權資訊';
        else if (col.role === 'main' && ctx.main && !b.parentId && !b.el.contains(ctx.main)) {
          detail = ctx.main.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? '文章下方' : '文章上方';
        } else if (!b.parentId && tops.length >= 2) {
          const i = tops.indexOf(b);
          detail = i === 0 ? '頂端' : i === tops.length - 1 ? '底部' : '中段';
        }
        b.position = detail ? `${colName} · ${detail}` : colName;
        if (!b.name) b.name = `${colName}${detail}的區塊`;
      }
    }
  }

  // ============ 主程式 ============
  /**
   * 分析目前頁面。
   * @returns {{ sections, columns, blocks, viewport, main, mainFound, layoutName, stats }}
   *   sections: [{ id, index, name, rect, columnIds }]（由上而下）
   *   columns: [{ id, name, role: 'header'|'main'|'side'|'footer'|'section', sectionId, rect, width, releasable, stretchable, layout, els }]
   *   viewport: { width, height, items: [{ blockId, blockIds, rect, sticky }] }（固定與黏住的區塊在畫面上的位置；
   *     blockIds 為同一個黏住元素裡的所有區塊，blockId 為其中第一個）
   *   blocks:  [{ id, name, category: 'main'|'secondary'|'nav'|'ad', columnId, parentId, position, reason, rect, hidden, el }]
   */
  function analyze() {
    const t0 = performance.now();
    // 被本工具隱藏的區塊仍要出現在結果裡（標示已隱藏），分析時暫時停用隱藏樣式表
    const hideSheet = document.getElementById('dc-style');
    if (hideSheet && hideSheet.sheet) hideSheet.sheet.disabled = true;
    try {
      const main = narrowMain(readArticle());
      const { columns, sections } = detectColumns(main);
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

      const mainCol = columns.find((c) => c.role === 'main');
      const nc = mainCol ? columns.filter((c) => c.sectionId === mainCol.sectionId).length : 0;
      const layoutName = mainCol ? (['單欄', '雙欄', '三欄'][nc - 1] || `${nc} 欄`) + '文章頁' : `${sections.length} 段頁面`;
      const viewport = viewportOf(blocks, columns);
      const elements = document.body.getElementsByTagName('*').length;
      return { sections, columns, blocks, viewport, main, mainFound: !!main, layoutName, stats: { ms: Math.round(performance.now() - t0), elements } };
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

  /**
   * 框選加入的區塊命名（FR-03）：與分析相同的順序——標題文字、內容類型加數量、位置描述。
   * @param el 框選到的元素
   * @param result 最近一次 analyze() 的結果（可為 null，例如分析失敗或空白頁）
   * @returns {{ name, columnId, position }}，position 固定為「<欄位> · 框選加入」
   */
  function nameCustom(el, result) {
    const columns = result ? result.columns : [];
    const main = result ? result.main : null;
    const col = columns.find((c) => c.els.some((x) => x === el || x.contains(el))) || null;
    const colName = col ? col.name : '頁面';
    const named = nameOf(el, 'secondary', { main, columns, col: col || { role: 'overlay' } }, null);
    let name = named;
    if (!name) {
      // 位置描述：依它與正文的相對位置，或在欄位中的高度位置
      let detail = '';
      if (main && main !== el && main.contains(el)) {
        const n = [...main.querySelectorAll('p')].filter((p) => p.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING && !p.contains(el)).length;
        detail = n ? `文章第 ${n} 段後` : '文章開頭';
      } else if (main && col && col.role === 'main' && !el.contains(main)) {
        detail = main.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING ? '文章下方' : '文章上方';
      } else if (col) {
        const r = docRect(el), cy = r.y + r.height / 2;
        const top = col.rect.y, h = col.rect.height || 1;
        detail = cy < top + h / 3 ? '頂端' : cy > top + h * 2 / 3 ? '底部' : '中段';
      }
      name = `${colName}${detail}的區塊`;
    }
    return { name, columnId: col ? col.id : null, position: `${colName} · 框選加入` };
  }

  return { analyze, findMain, expandedWidth, nameCustom };
})();

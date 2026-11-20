// 共用的頁面操作函式：隱藏、拉伸、只保留、產生選擇器、套用規則。
// 同時被 apply.js（自動套用網站規則）與 content.js（主介面）使用。
window.DC = window.DC || (() => {
  const HIDE = 'data-dc-hidden';
  const STRETCH = 'data-dc-stretch';
  const FOCUS = 'data-dc-focus';
  const MEASURE = 'data-dc-measure';
  const NOMEASURE = 'data-dc-nomeasure'; // flex／grid 排列中的項目：不套用行寬上限，以免打亂原本的排列
  // 隱藏與閱讀行寬上限都以「屬性 + 樣式表」實作（ADR-003、ADR-008）；圖片、表格、程式碼不受行寬限制
  const STYLE_TEXT = `[${HIDE}]{display:none!important}`
    // 文字元素與「只含文字、不含連結與媒體」的區塊（例如作者列）共用同一個文字欄寬，標題與段落左緣對齊
    + `[${MEASURE}] :is(p,li,blockquote,h1,h2,h3,h4,h5,h6,dd,dt,figcaption,`
    + `div:not(:has(div,p,a,img,picture,svg,video,canvas,iframe,table,pre,figure,ul,ol,section,article,aside,form,input,button)))`
    + `:not([${NOMEASURE}])`
    + `{max-width:var(--dc-measure,45em)!important;margin-left:auto!important;margin-right:auto!important}`;
  const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'LINK', 'META', 'NOSCRIPT', 'TEMPLATE', 'BASE']);
  let ignoreEl = null; // 工具自己的介面，永遠不隱藏

  function setIgnore(el) { ignoreEl = el; }

  function ensureStyle() {
    const old = document.getElementById('dc-style');
    if (old) { if (old.textContent !== STYLE_TEXT) old.textContent = STYLE_TEXT; return; }
    const s = document.createElement('style');
    s.id = 'dc-style';
    s.textContent = STYLE_TEXT;
    (document.head || document.documentElement).appendChild(s);
  }

  // ---- 閱讀行寬上限（FR-14） ----
  // 行寬以內文字級計算成固定寬度（45 個內文字寬），存在 --dc-measure，標題不會因字級較大而變寬
  function setMeasure(el, on) {
    if (!el) return null;
    ensureStyle();
    const had = el.hasAttribute(MEASURE);
    const prevStyle = el.getAttribute('style');
    const marked = [];
    if (on) {
      const sample = el.querySelector('p') || el;
      el.style.setProperty('--dc-measure', Math.round(45 * parseFloat(getComputedStyle(sample).fontSize)) + 'px');
      // auto 外距在 flex／grid 項目上會改變排列（標籤列散開、格子縮小），所以先標記排除
      for (const x of el.querySelectorAll('p,li,blockquote,h1,h2,h3,h4,h5,h6,dd,dt,figcaption,div')) {
        if (x.hasAttribute(NOMEASURE) || !x.parentElement) continue;
        const d = getComputedStyle(x.parentElement).display;
        if (d.includes('flex') || d.includes('grid')) { x.setAttribute(NOMEASURE, ''); marked.push(x); }
      }
      el.setAttribute(MEASURE, '');
    } else el.removeAttribute(MEASURE);
    return {
      undo() {
        marked.forEach((x) => x.removeAttribute(NOMEASURE));
        if (had) el.setAttribute(MEASURE, ''); else el.removeAttribute(MEASURE);
        if (prevStyle == null) el.removeAttribute('style'); else el.setAttribute('style', prevStyle);
      },
    };
  }

  // ---- 隱藏 ----
  // 用屬性 + 樣式表隱藏，而不是移除節點：框架不會因此壞掉，也能隨時還原。
  function hide(el) {
    if (!el || el === ignoreEl || el.hasAttribute(HIDE)) return null;
    ensureStyle();
    el.setAttribute(HIDE, '');
    return { undo() { el.removeAttribute(HIDE); } };
  }

  function isShown(el) {
    if (el.hasAttribute(HIDE) || el === ignoreEl || SKIP_TAGS.has(el.tagName)) return false;
    if (!el.getClientRects().length) return false;
    const pos = getComputedStyle(el).position;
    return pos !== 'absolute' && pos !== 'fixed';
  }

  // ---- 拉伸 ----
  // 從目標元素一路往上解除寬度限制，直到遇到已經和視窗同寬的祖先。
  function stretch(el) {
    if (!el || el.hasAttribute(STRETCH)) return null;
    const changes = [];
    const vw = document.documentElement.clientWidth;
    let cur = el;
    while (cur && cur !== document.body && cur !== document.documentElement) {
      const parent = cur.parentElement;
      if (!parent) break;
      const cs = getComputedStyle(cur);
      const ps = getComputedStyle(parent);
      const prev = cur.getAttribute('style');
      const before = cur.style.cssText;
      const set = (k, v) => cur.style.setProperty(k, v, 'important');

      if (cs.position !== 'absolute' && cs.position !== 'fixed') {
        if (cs.maxWidth !== 'none') set('max-width', 'none');
        if (cs.float !== 'none') set('float', 'none');

        if (ps.display.includes('flex')) {
          // flex 子項：吃下兄弟元素隱藏後留出的空間
          set('flex', '1 1 auto');
          set('width', 'auto');
          set('min-width', '0');
        } else if (ps.display.includes('grid')) {
          // grid 子項：只有在兄弟都被隱藏時才橫跨整列，否則會擠亂其他欄位
          const others = [...parent.children].filter((s) => s !== cur && isShown(s));
          if (!others.length) { set('grid-column', '1 / -1'); set('width', 'auto'); }
        } else {
          if (cs.display === 'inline-block') set('display', 'block');
          if (cs.display.startsWith('table')) set('width', '100%');
          else set('width', 'auto');
          // 為側欄預留的單邊大外距（例如 margin-left: 260px）
          const ml = parseFloat(cs.marginLeft) || 0;
          const mr = parseFloat(cs.marginRight) || 0;
          if (Math.abs(ml - mr) > 32) {
            if (ml > 32) set('margin-left', '0');
            if (mr > 32) set('margin-right', '0');
          }
        }
      }

      if (cur.style.cssText !== before) changes.push({ el: cur, prev });
      if (parent.getBoundingClientRect().width >= vw - 4) break;
      cur = parent;
    }
    el.setAttribute(STRETCH, '');
    return {
      undo() {
        for (const c of changes.reverse()) {
          if (c.prev == null) c.el.removeAttribute('style');
          else c.el.setAttribute('style', c.prev);
        }
        el.removeAttribute(STRETCH);
      },
    };
  }

  // ---- 以欄位為單位的拉伸（FR-13、ADR-006） ----
  // 正文欄吃下隱藏欄位釋出的空間，只修改正文欄與它到版面容器之間的包裝層，
  // 不碰容器與容器以上的元素，所以寬度不會超過原本的版面容器。
  const hiddenEl = (el) => !!el.closest('[' + HIDE + ']');

  /** 暫時停用隱藏樣式表，量測未隱藏時的版面（同步執行，不會畫出中間狀態） */
  function measureUnhidden(fn) {
    const st = document.getElementById('dc-style');
    if (st && st.sheet) st.sheet.disabled = true;
    try { return fn(); } finally { if (st && st.sheet) st.sheet.disabled = false; }
  }

  /** 正文欄在容器中的那一層（容器的直接子元素） */
  function itemOf(mainEl, container) {
    let item = mainEl;
    while (item.parentElement && item.parentElement !== container) item = item.parentElement;
    return item;
  }

  /**
   * grid 版面的拉伸計畫：量測未隱藏時每一欄的位置，找出正文欄可以跨過的隱藏軌道。
   * 只處理「一欄一個軌道」的數字軌道；軌道數與欄位數不一致時回傳 null（無法擴展）。
   */
  function gridPlan(container, item) {
    const kids = measureUnhidden(() => [...container.children]
      .filter((k) => getComputedStyle(k).display !== 'none' && k.getClientRects().length)
      .map((k) => ({ el: k, left: k.getBoundingClientRect().left })))
      .sort((a, b) => a.left - b.left);
    const tracks = getComputedStyle(container).gridTemplateColumns.split(/\s+/).filter(Boolean).length;
    const idx = kids.findIndex((k) => k.el === item);
    if (kids.length !== tracks || idx < 0) return null;
    let from = idx, to = idx;
    while (from > 0 && hiddenEl(kids[from - 1].el)) from--;
    while (to < kids.length - 1 && hiddenEl(kids[to + 1].el)) to++;
    return { kids, from, to };
  }

  /** 正文欄能否在這個容器內擴展（供預覽事先判斷） */
  function canStretchColumn(mainEl, container) {
    if (!mainEl || !container || mainEl === container || !container.contains(mainEl)) return false;
    if (getComputedStyle(itemOf(mainEl, container)).position === 'absolute') return false;
    if (getComputedStyle(container).display.includes('grid')) return !!gridPlan(container, itemOf(mainEl, container));
    return true;
  }

  /** 拉伸正文欄；無法擴展時回傳 null，不改動頁面、不標示已拉伸 */
  function stretchColumn(mainEl, container) {
    if (!canStretchColumn(mainEl, container) || mainEl.hasAttribute(STRETCH)) return null;
    const item = itemOf(mainEl, container);
    const cs = getComputedStyle(container);
    const plan = cs.display.includes('grid') ? gridPlan(container, item) : null;
    const changes = [];
    const touch = (el, fn) => {
      const prev = el.getAttribute('style');
      const before = el.style.cssText;
      fn((k, v) => el.style.setProperty(k, v, 'important'));
      if (el.style.cssText !== before) changes.push({ el, prev });
    };

    // 包裝層：解除寬度限制
    for (let cur = mainEl; cur && cur !== item; cur = cur.parentElement) {
      touch(cur, (set) => {
        const c = getComputedStyle(cur);
        if (c.maxWidth !== 'none') set('max-width', 'none');
        if (c.float !== 'none') set('float', 'none');
        set('width', 'auto');
      });
    }

    if (cs.display.includes('flex')) {
      touch(item, (set) => { set('flex', '1 1 auto'); set('width', 'auto'); set('max-width', 'none'); set('min-width', '0'); });
    } else if (plan) {
      // 隱藏的格子會讓其他欄位自動遞補到錯的軌道，所以每個可見欄位都固定在原本的軌道
      plan.kids.forEach((k, i) => {
        if (k.el === item) touch(k.el, (set) => { set('grid-column', `${plan.from + 1} / ${plan.to + 2}`); set('width', 'auto'); set('max-width', 'none'); });
        else if (!hiddenEl(k.el)) touch(k.el, (set) => set('grid-column', `${i + 1} / ${i + 2}`));
      });
    } else {
      // 浮動或外距版面：清除浮動與固定寬度，並只清掉「朝隱藏側欄那一側」為側欄保留的大外距
      const sides = measureUnhidden(() => {
        const left = item.getBoundingClientRect().left;
        return [...container.children]
          .filter((k) => k !== item && hiddenEl(k) && k.getClientRects().length)
          .map((k) => (k.getBoundingClientRect().left < left ? 'left' : 'right'));
      });
      touch(item, (set) => {
        const c = getComputedStyle(item);
        if (c.float !== 'none') set('float', 'none');
        if (c.maxWidth !== 'none') set('max-width', 'none');
        set('width', 'auto');
        if (sides.includes('left') && (parseFloat(c.marginLeft) || 0) > 32) set('margin-left', '0');
        if (sides.includes('right') && (parseFloat(c.marginRight) || 0) > 32) set('margin-right', '0');
      });
    }

    mainEl.setAttribute(STRETCH, '');
    return {
      undo() {
        for (const c of changes.reverse()) {
          if (c.prev == null) c.el.removeAttribute('style');
          else c.el.setAttribute('style', c.prev);
        }
        mainEl.removeAttribute(STRETCH);
      },
    };
  }

  // ---- 只保留此區塊 ----
  // 隱藏目標元素每一層祖先的所有兄弟元素。
  function focus(el) {
    if (!el) return null;
    const undos = [];
    let cur = el;
    while (cur && cur !== document.body && cur !== document.documentElement) {
      const parent = cur.parentElement;
      if (!parent) break;
      for (const sib of parent.children) {
        if (sib === cur || SKIP_TAGS.has(sib.tagName)) continue;
        const u = hide(sib);
        if (u) undos.push(u);
      }
      cur = parent;
    }
    const hadFocus = el.hasAttribute(FOCUS);
    el.setAttribute(FOCUS, '');
    return {
      undo() {
        undos.forEach((u) => u.undo());
        if (!hadFocus) el.removeAttribute(FOCUS);
      },
    };
  }

  /**
   * 保留多個元素（例如由多個元素組成的頁首欄位）：
   * 這些元素與它們的祖先都保留，祖先底下其他的子元素全部隱藏。
   */
  function focusMany(els) {
    els = (els || []).filter(Boolean);
    if (!els.length) return null;
    if (els.length === 1) return focus(els[0]);
    const keep = new Set();
    for (const el of els) for (let x = el; x && x !== document.documentElement; x = x.parentElement) keep.add(x);
    const undos = [];
    for (const node of keep) {
      if (els.includes(node)) continue;
      for (const child of node.children) {
        if (keep.has(child) || SKIP_TAGS.has(child.tagName)) continue;
        const u = hide(child);
        if (u) undos.push(u);
      }
    }
    return { undo() { undos.forEach((u) => u.undo()); } };
  }

  // ---- 選擇器 ----
  function cssPath(el) {
    const parts = [];
    while (el && el.nodeType === 1 && el !== document.documentElement) {
      if (el === document.body) { parts.unshift('body'); break; }
      if (el.id && document.querySelectorAll('#' + CSS.escape(el.id)).length === 1) {
        parts.unshift('#' + CSS.escape(el.id));
        break;
      }
      let s = el.tagName.toLowerCase();
      const p = el.parentElement;
      if (p) {
        const same = [...p.children].filter((c) => c.tagName === el.tagName);
        if (same.length > 1) s += `:nth-of-type(${same.indexOf(el) + 1})`;
      }
      parts.unshift(s);
      el = p;
    }
    return parts.join(' > ');
  }

  // ---- 套用一條規則 ----
  function applyRule(rule) {
    let els;
    try { els = document.querySelectorAll(rule.sel); } catch { return 0; }
    let n = 0;
    for (const el of els) {
      if (rule.action === 'hide') { if (hide(el)) n++; }
      else if (rule.action === 'stretch') { if (stretch(el)) n++; }
      else if (rule.action === 'focus') { focus(el); n++; } // 重跑以處理動態新增的兄弟元素
    }
    return n;
  }

  const storageKey = () => 'dc:' + location.hostname;

  // ============ 網站規則 v2（FR-17、FR-18、ADR-007） ============
  // 儲存值：{ version: 2, paused, rules: [{ id, action, label, target, measure?, path, createdAt, lastAppliedAt }] }
  // target：{ kind: 'category', category } | { kind: 'column', role, side, section, name, width, sels }
  //       | { kind: 'block', name, sel, text }
  const CAT_LABEL = { main: '正文', secondary: '次要內容', nav: '導覽', ad: '廣告' };
  const ACTION_LABEL = { hide: '隱藏', stretch: '拉伸', focus: '只保留' };
  const emptyRules = () => ({ version: 2, paused: false, rules: [] });
  const newId = () => 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  /** 區塊的文字指紋：前 40 個非空白字元 */
  const fingerprint = (el) => (el.textContent || '').replace(/\s+/g, '').slice(0, 40);

  /** 規則顯示的名稱（不含動作），例如「所有廣告」「右側欄」 */
  function targetName(t) {
    if (!t) return '';
    if (t.kind === 'category') return '所有' + (CAT_LABEL[t.category] || t.category);
    return t.name || '';
  }

  /** 由 v0.1 的 { sel, action } 轉成依區塊規則 */
  function migrateV1(list) {
    const now = new Date().toISOString();
    return {
      version: 2, paused: false,
      rules: list.filter((r) => r && r.sel && ACTION_LABEL[r.action]).map((r, i) => {
        const name = `舊規則 ${i + 1}`;
        return { id: newId(), action: r.action, label: ACTION_LABEL[r.action] + name,
          target: { kind: 'block', name, sel: r.sel, text: '' }, path: null, createdAt: now, lastAppliedAt: null };
      }),
    };
  }

  /** 讀取這個網站的規則；v0.1 的陣列格式自動轉成 v2 並寫回 */
  async function loadRules() {
    const key = storageKey();
    const data = (await chrome.storage.local.get(key))[key];
    if (Array.isArray(data)) {
      const migrated = migrateV1(data);
      await chrome.storage.local.set({ [key]: migrated });
      return migrated;
    }
    if (!data || data.version !== 2 || !Array.isArray(data.rules)) return emptyRules();
    return { version: 2, paused: !!data.paused, rules: data.rules };
  }

  /** 寫入這個網站的規則；沒有規則且未暫停時移除整筆資料 */
  async function saveRules(data) {
    const key = storageKey();
    if (!data.rules.length && !data.paused) { await chrome.storage.local.remove(key); return; }
    await chrome.storage.local.set({ [key]: { version: 2, paused: !!data.paused, rules: data.rules } });
  }

  /** 同目標同動作視為同一條規則 */
  function ruleKey(r) {
    const t = r.target || {};
    if (t.kind === 'category') return `${r.action}|category|${t.category}`;
    if (t.kind === 'column') return `${r.action}|column|${t.role}|${t.side || ''}|${t.section ? `${t.section.index}.${t.section.col}/${t.section.cols}` : ''}`;
    return `${r.action}|block|${t.sel}`;
  }

  /** 規則是否適用於目前的路徑（path 為空表示全站） */
  const pathMatches = (r) => !r.path || location.pathname.startsWith(r.path);

  /** 依欄位規則需要的欄位描述：角色、側邊、段落位置 */
  function columnTarget(col, analysis) {
    const sec = analysis.sections.find((s) => s.id === col.sectionId);
    const main = analysis.columns.find((c) => c.role === 'main');
    const side = col.role === 'side' && main ? (col.rect.x < main.rect.x ? 'left' : 'right') : null;
    const section = col.role === 'section' && sec
      ? { index: sec.index, col: sec.columnIds.indexOf(col.id) + 1, cols: sec.columnIds.length } : null;
    return { kind: 'column', role: col.role, side, section, name: col.name, width: Math.round(col.width), sels: col.els.map(cssPath) };
  }

  const near = (a, b) => !a || !b || Math.abs(a - b) <= Math.max(a, b) * 0.1;

  /** 在分析結果中找依欄位規則的目標欄位；找不到回傳 null */
  function findColumn(t, analysis) {
    if (!analysis) return null;
    return analysis.columns.find((c) => {
      if (c.role !== t.role) return false;
      if (t.role === 'main' || t.role === 'header' || t.role === 'footer') return true;
      const ct = columnTarget(c, analysis);
      if (t.role === 'side') return ct.side === t.side && near(c.width, t.width);
      return !!ct.section && !!t.section && ct.section.index === t.section.index && ct.section.col === t.section.col
        && ct.section.cols === t.section.cols && near(c.width, t.width);
    }) || null;
  }

  function querySel(sel) {
    try { return [...document.querySelectorAll(sel)]; } catch { return []; }
  }

  /**
   * 規則在目前頁面上的目標元素；找不到回傳空陣列。
   * 依類別、依欄位需要分析結果（analysis 為 null 時視為找不到；主欄規則不退回選擇器）。
   */
  function resolveTarget(rule, analysis) {
    const t = rule.target || {};
    if (t.kind === 'block') {
      // 指紋為空（v0.1 遷移來的規則）時與舊版相同：所有符合選擇器的元素
      return querySel(t.sel).filter((el) => !t.text || fingerprint(el) === t.text);
    }
    if (t.kind === 'category') {
      if (!analysis) return [];
      return analysis.blocks.filter((b) => b.category === t.category).map((b) => b.el);
    }
    if (t.kind === 'column') {
      const col = findColumn(t, analysis);
      if (col) return [...col.els];
      // 頁面沒有主欄（找不到正文）時，主欄規則不以選擇器硬套
      if (t.role === 'main' || !analysis) return [];
      const els = (t.sels || []).map((s) => querySel(s)[0]).filter(Boolean);
      return els.length === (t.sels || []).length ? els : [];
    }
    return [];
  }

  /** 正文欄所在的版面容器：並排欄位的共同祖先；單欄時為正文欄的父元素 */
  function layoutContainer(analysis) {
    const main = analysis && analysis.columns.find((c) => c.role === 'main');
    if (!main) return null;
    const row = analysis.columns.filter((c) => c.role === 'main' || c.role === 'side').flatMap((c) => c.els);
    if (row.length < 2) return main.els[0].parentElement;
    const lca = (a, b) => { const s = new Set(); for (let x = a; x; x = x.parentElement) s.add(x); for (let y = b; y; y = y.parentElement) if (s.has(y)) return y; return null; };
    return row.reduce((a, el) => lca(a, el) || a);
  }

  return { HIDE, STRETCH, FOCUS, MEASURE, CAT_LABEL, ACTION_LABEL, setIgnore, setMeasure, hide, stretch, stretchColumn, canStretchColumn, focus, focusMany, cssPath, applyRule, storageKey, isShown,
    loadRules, saveRules, ruleKey, newId, fingerprint, targetName, pathMatches, columnTarget, findColumn, resolveTarget, layoutContainer };
})();

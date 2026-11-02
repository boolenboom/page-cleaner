// 共用的頁面操作函式：隱藏、拉伸、只保留、產生選擇器、套用規則。
// 同時被 apply.js（自動套用網站規則）與 content.js（主介面）使用。
window.DC = window.DC || (() => {
  const HIDE = 'data-dc-hidden';
  const STRETCH = 'data-dc-stretch';
  const FOCUS = 'data-dc-focus';
  const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'LINK', 'META', 'NOSCRIPT', 'TEMPLATE', 'BASE']);
  let ignoreEl = null; // 工具自己的介面，永遠不隱藏

  function setIgnore(el) { ignoreEl = el; }

  function ensureStyle() {
    if (document.getElementById('dc-style')) return;
    const s = document.createElement('style');
    s.id = 'dc-style';
    s.textContent = `[${HIDE}]{display:none!important}`;
    (document.head || document.documentElement).appendChild(s);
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

  return { HIDE, STRETCH, FOCUS, setIgnore, hide, stretch, focus, cssPath, applyRule, storageKey, isShown };
})();

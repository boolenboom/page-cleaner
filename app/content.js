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
    collapse: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 4l4 4-4 4"></path><path d="M13.5 2.5v11"></path><path d="M2.5 8H12"></path></svg>',
    expand: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 3L5 8l5 5"></path></svg>',
    side: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 5h11M10 2l3 3-3 3M14 11H3M6 8l-3 3 3 3"></path></svg>',
    eye: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8z"></path><circle cx="8" cy="8" r="2"></circle></svg>',
    arrow: '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 8h11M9 4l4 4-4 4"></path></svg>',
    // 縮圖與預覽（設計稿 09～11）
    pin: '<svg width="10" height="10" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none"><path d="M5.5 2h5M6.5 2v4.5L4 9.5h8L9.5 6.5V2M8 9.5V14"></path></svg>',
    up: '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none"><path d="M8 13V3M4 7l4-4 4 4"></path></svg>',
    swap: '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none"><path d="M2 5h10M10 3l2 2-2 2M14 11H4M6 9l-2 2 2 2"></path></svg>',
    info: '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none"><circle cx="8" cy="8" r="6"></circle><path d="M8 7.5v3.5M8 5h.01"></path></svg>',
    minus: '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M3.5 8h9"></path></svg>',
    screen: '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none"><rect x="2" y="3" width="12" height="8" rx="1"></rect><path d="M6 13.5h4"></path></svg>',
    check: '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none"><path d="M3 8.5l3 3 7-7"></path></svg>',
    eyeOffSm: '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none"><path d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8z"></path><path d="M2.5 2.5l11 11"></path></svg>',
    eyeOff: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8z"></path><path d="M2.5 2.5l11 11"></path></svg>',
  };
  // 類別：顏色與圖示依設計稿；每個類別另有線條圖示，不只靠顏色區分
  const CATS = [
    { key: 'main', label: '正文', icon: '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" style="stroke:var(--main-ic)" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="2" width="10" height="12" rx="1.5"></rect><path d="M5.5 5.5h5M5.5 8h5M5.5 10.5h3"></path></svg>' },
    { key: 'secondary', label: '次要內容', icon: '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" style="stroke:var(--secondary-ic)" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M8 2l6 3-6 3-6-3 6-3z"></path><path d="M2 8.5l6 3 6-3"></path><path d="M2 11.5l6 3 6-3"></path></svg>' },
    { key: 'nav', label: '導覽', icon: '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" style="stroke:var(--nav-ic)" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M2.5 4h11M2.5 8h11M2.5 12h11"></path></svg>' },
    { key: 'ad', label: '廣告', icon: '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" style="stroke:var(--ad-ic)" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 6.5h2.5l6-3v9l-6-3H2.5z"></path><path d="M5 9.5l1 3.5"></path></svg>' },
  ];

  // 分析中的骨架（UI-04；依設計稿 06-analyzing）
  const skRow = (w1, w2) => `<div class="bit"><div class="sk" style="width:${w1}%;height:11px"></div><div class="sk2" style="width:${w2}%;height:9px"></div></div>`;
  const skHead = (w) => `<div class="bgh"><div class="sk" style="width:14px;height:14px"></div><div class="sk" style="width:${w}px;height:10px"></div></div>`;
  const BUSY_HTML = `<section class="bl" aria-hidden="true">
      <div class="bsum"><span class="k">版面</span><div class="sk" style="width:72px;height:10px"></div><div class="sk2" style="margin-left:auto;width:96px;height:10px"></div></div>
      <div class="bth"><div class="sk2" style="height:14px"></div><div style="flex:1;display:flex;gap:4px"><div class="sk2" style="flex:62"></div><div class="sk2" style="flex:34"></div></div><div class="sk2" style="height:12px"></div></div>
    </section>
    <div class="bst" role="status" aria-live="polite"><svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="8" style="stroke:var(--spin)" stroke-width="2.5"></circle><path d="M10 2a8 8 0 0 1 8 8" style="stroke:var(--pri)" stroke-width="2.5" stroke-linecap="round"></path></svg>
      <div><b>分析中</b><span>這個頁面的內容較多，完成後會自動顯示分類</span></div></div>
    <div aria-hidden="true">${skHead(40)}${skRow(78, 36)}${skHead(56)}${skRow(52, 30)}${skRow(60, 40)}${skHead(40)}${skRow(56, 34)}${skRow(30, 28)}${skHead(40)}${skRow(48, 22)}</div>`;
  // 空狀態（UI-03；依設計稿 05-empty-state）
  // 網站規則分頁沒有規則時的插圖（設計稿 17）
  const RULES_ART = '<svg width="64" height="56" viewBox="0 0 64 56" fill="none" aria-hidden="true"><rect x="6" y="6" width="52" height="44" rx="5" style="stroke:var(--btnline)" stroke-width="1.5"></rect><path d="M16 20h32M16 28h24M16 36h18" style="stroke:var(--btnline)" stroke-width="1.5" stroke-linecap="round"></path></svg>';
  const EMPTY_ART = '<svg width="80" height="72" viewBox="0 0 80 72" fill="none" aria-hidden="true"><rect x="4" y="6" width="72" height="60" rx="5" style="stroke:var(--btnline)" stroke-width="1.5"></rect><path d="M4 17h72" style="stroke:var(--btnline)" stroke-width="1.5"></path><circle cx="11" cy="11.5" r="1.6" style="fill:var(--btnline)"></circle><circle cx="17" cy="11.5" r="1.6" style="fill:var(--btnline)"></circle><rect x="18" y="27" width="44" height="28" rx="2" style="stroke:var(--pri)" stroke-width="2" stroke-dasharray="4 3"></rect><path d="M58 51l9 9M58 51v7M58 51h7" style="stroke:var(--pri)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"></path></svg>';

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
/* 配色（NFR-10）：所有顏色集中在這裡，深色模式只覆寫變數（設計稿 19～22、README「深色色票」） */
:host{--bg:#FFFFFF;--fg:#1B1D21;--fg2:#464B55;--mut:#5E6470;--line:#E6E7EA;--frame:#D9DBDF;--btnline:#CDD0D5;--btnbg:#FFFFFF;--sub:#F7F7F8;
  --pri:#1F5FD6;--onpri:#FFFFFF;--prihover:#1A52BA;--prikbd:rgba(255,255,255,.55);
  --danger:#B42318;--dangerline:#E8B4AE;--ondanger:#FFFFFF;--dangerhover:#912018;
  --sel:#C2560C;--onsel:#FFFFFF;--selbg:#FFF7EF;--disbg:#F4F4F5;--disline:#E3E4E7;--disfg:#8A8F99;
  --infobg:#EEF3FC;--infofg:#163F8F;--okbg:#EFF8F2;--okfg:#155C34;--okline:#A9D6B8;--okhover:#E3F3E9;
  --tipbg:#1B1D21;--tipfg:#FFFFFF;--veil:rgba(27,29,33,.32);
  --hover:#ECEDEF;--rulebg:#E6EEFC;--rulefg:#163F8F;--pressline:#B9CDF2;--sessbg:#FFF1E3;--sessfg:#8A3A06;--strbg:#DDF3F1;--strfg:#0E5F59;
  --countzbg:#F0F1F3;--countzfg:#5E6470;--scrollthumb:#B9BDC4;--scrolltrack:#EEF0F2;--tcolline:#E3E4E7;--stretchline:#1D7A46;
  --offa:#DADCE0;--offb:#F1F2F4;--thumbbg:#FAFAFB;--badgebg:#FFFFFF;--pinline:#B7AAF0;--sk:#ECEDF0;--sk2:#F3F4F6;--spin:#E3E4E7;
  --graybg:#F2F4F7;--badbg:#FDF3F2;--badsub:#9A2A1E;--rowline:#EEEFF1;--rulehover:#EEF3FC;--brokenbg:#FDF3F2;--rxline:#DCE5F7;--sprbg:#F2F6FD;
  --switchoff:#B9BDC4;--gripbg:#FFFFFF;--kbdbg:#FFFFFF;--gripline:#B9BDC4;--gripdot:#5E6470;
  --shadow:rgba(20,24,32,.16);--fabshadow:rgba(20,24,32,.14);--dlgshadow:rgba(20,24,32,.24);
  --hlhoverbg:rgba(31,95,214,.06);--scopestripe:rgba(194,86,12,.10);--rulehl:rgba(194,86,12,.08);--shield:rgba(27,29,33,.10);--marq:rgba(31,95,214,.08);
  --main-bg:#E3F3E9;--main-st:#C9E6D3;--main-fg:#155C34;--main-ic:#1D7A46;--main-line:#A9D6B8;
  --secondary-bg:#FBF0D9;--secondary-st:#F1DDB0;--secondary-fg:#7A4A05;--secondary-ic:#B26B0A;--secondary-line:#E3C88F;
  --nav-bg:#ECE8FB;--nav-st:#D9D2F5;--nav-fg:#4B33A8;--nav-ic:#4B33A8;--nav-line:#B7AAF0;
  --ad-bg:#FCE7E6;--ad-st:#F3D5D2;--ad-fg:#9A2A1E;--ad-ic:#9A2A1E;--ad-line:#F0B7B1;}
/* 深色模式（NFR-10；設計稿 19～22）。標「未畫」的值設計稿沒有，暫用最接近的現有樣式，待使用者補設計 */
@media (prefers-color-scheme: dark){
:host{--bg:#1C1E22;--fg:#ECEDEF;--fg2:#C3C7CE;--mut:#A2A7B0;--line:#2E3238;--frame:#3A3E45;--btnline:#4A4F57;--btnbg:#24272C;--sub:#24272C;
  --pri:#8AB4F8;--onpri:#0E1B33;--prikbd:rgba(14,27,51,.45);
  --danger:#F28B82;--dangerline:#6E3B37;--ondanger:#1C1E22;
  --sel:#F0954A;--onsel:#1B1D21;--selbg:#33261B;--disbg:#2A2D33;--disline:#33363C;--disfg:#6B707A;
  --infobg:#1E2A40;--infofg:#A8C7FF;--okbg:#18382A;--okfg:#8FDCAB;
  --tipbg:#ECEDEF;--tipfg:#1B1D21;--veil:rgba(0,0,0,.55);
  --hover:#33363C;--rulebg:#1E3054;--rulefg:#A8C7FF;--pressline:#8AB4F8;--sessbg:#45290F;--sessfg:#FFC28A;--strbg:#123A3A;--strfg:#80DCD2;
  --countzbg:#33363C;--countzfg:#A2A7B0;--tcolline:#2E3238;
  --thumbbg:#202226;--badgebg:#2A2D33;--pinline:#7F72C8;--sk:#2E3238;--sk2:#282B30;--spin:#2E3238;
  --graybg:#2A2D33;--badbg:#3F2220;--badsub:#F28B82;--rowline:#2A2D33;--rulehover:#202B3D;--brokenbg:#33201F;--rxline:#3A3E45;
  --gripbg:#2A2D33;--kbdbg:#2A2D33;--gripline:#5A5F68;--gripdot:#A2A7B0;
  --shadow:rgba(0,0,0,.55);--dlgshadow:rgba(0,0,0,.6);
  /* 滑鼠所指無填色（設計稿 19）；規則標示同作用範圍樣式（README 第 18 節） */
  --hlhoverbg:transparent;--scopestripe:rgba(240,149,74,.16);--shield:rgba(6,7,9,.45);--marq:rgba(138,180,248,.14);
  --rulehl:repeating-linear-gradient(135deg,var(--scopestripe) 0 6px,transparent 6px 12px);
  /* 類別：底、字、圖示依色票；斜線色（-st）除廣告外為使用者確認的推算值；畫面縮圖格框線導覽、次要內容依設計稿 20、22 */
  --main-bg:#18382A;--main-st:#1E4634;--main-fg:#8FDCAB;--main-ic:#8FDCAB;
  --secondary-bg:#3B2E14;--secondary-st:#4A3A19;--secondary-fg:#F0C878;--secondary-ic:#F0C878;--secondary-line:#F0C87855;
  --nav-bg:#2C2752;--nav-st:#383269;--nav-fg:#C5B9FF;--nav-ic:#C5B9FF;--nav-line:#7F72C8;
  --ad-bg:#45221F;--ad-st:#5A2A26;--ad-fg:#F5A89E;--ad-ic:#F5A89E;
  /* 未畫：主要／危險按鈕滑鼠移入維持原色；「顯示」按鈕框線與移入；捲軸；已拉伸虛線；收合欄斜線；儲存提示底；開關關閉；邊緣按鈕陰影；正文、廣告縮圖格框線 */
  --prihover:#8AB4F8;--dangerhover:#F28B82;--okline:#8FDCAB55;--okhover:#1E4634;
  --scrollthumb:#4A4F57;--scrolltrack:#2A2D33;--stretchline:#8FDCAB;--offa:#33363C;--offb:#24272C;--sprbg:#1E2A40;
  --switchoff:#5A5F68;--fabshadow:rgba(0,0,0,.55);--main-line:#8FDCAB55;--ad-line:#F5A89E55;}
}
*{box-sizing:border-box;font-family:"Noto Sans TC","Noto Sans CJK TC","PingFang TC","Microsoft JhengHei",system-ui,sans-serif;}
[hidden]{display:none!important;}
button{font-family:inherit;}
/* 頁面反白（UI-07）：顏色與線型同時區分 */
.hl{position:fixed;pointer-events:none;display:none;border-radius:3px;}
.hl-hover{border:2px dashed var(--pri);background:var(--hlhoverbg);}
.hl-sel{border:3px solid var(--sel);}
.hl-scope{border:2px dashed var(--sel);background:repeating-linear-gradient(135deg,var(--scopestripe) 0 6px,transparent 6px 12px);}
.hl-label{position:fixed;pointer-events:none;display:none;font-size:12px;font-weight:500;line-height:24px;padding:0 8px;border-radius:4px;background:var(--sel);color:var(--onsel);white-space:nowrap;}
/* 框選模式（FR-03、UI-06；設計稿 14）：十字游標、淡色遮罩、藍色虛線矩形 */
.shield{position:fixed;inset:0;cursor:crosshair;background:var(--shield);}
.marquee{position:fixed;border:2px dashed var(--pri);background:var(--marq);border-radius:2px;pointer-events:none;}
.btn[aria-pressed="true"]{background:var(--rulebg);border-color:var(--pressline);color:var(--rulefg);}
/* 面板 */
.panel{position:fixed;top:12px;right:12px;bottom:12px;width:var(--pw,400px);max-width:calc(100vw - 24px);background:var(--bg);color:var(--fg);
  border:1px solid var(--frame);border-radius:12px;box-shadow:0 10px 32px var(--shadow);display:flex;flex-direction:column;overflow:hidden;font-size:13px;line-height:1.45;}
.panel.left{right:auto;left:12px;}
/* 調整寬度（UI-10；設計稿 13）：面板內側邊緣 16px 寬的拖曳區，滑鼠移入才出現握把；面板在左側時在右緣（設計稿未畫，左右鏡像） */
.rz{position:fixed;top:12px;bottom:12px;right:calc(12px + min(var(--pw,400px), 100vw - 24px) - 8px);width:16px;cursor:ew-resize;z-index:2;touch-action:none;}
.rz.left{right:auto;left:calc(12px + min(var(--pw,400px), 100vw - 24px) - 8px);}
.rz::before{content:"";position:absolute;left:7px;top:0;bottom:0;width:2px;background:var(--pri);opacity:.5;display:none;}
.grip{position:absolute;left:4px;top:50%;margin-top:-24px;width:8px;height:48px;border-radius:4px;background:var(--gripbg);border:1px solid var(--gripline);display:none;flex-direction:column;align-items:center;justify-content:center;gap:3px;}
.grip i{width:2px;height:2px;border-radius:1px;background:var(--gripdot);}
.rz:hover .grip,.rz.drag .grip{display:flex;}
.grip:hover,.rz.drag .grip{background:var(--pri);border-color:var(--pri);}
.grip:hover i,.rz.drag .grip i{background:var(--onpri);}
.rz.drag::before,.rz:has(.grip:hover)::before{display:block;}
.wtip{position:absolute;top:calc(50% - 14px);right:calc(100% + 6px);font-size:12px;line-height:1.5;color:var(--tipfg);background:var(--tipbg);border-radius:6px;padding:6px 10px;white-space:nowrap;pointer-events:none;}
.rz.left .wtip{right:auto;left:calc(100% + 6px);}
/* 窄視窗收合（UI-10；設計稿 07、08）：收合按鈕只在視窗寬小於 900px 時出現；收合後只留貼齊視窗邊緣的直立按鈕。面板在左側時左右鏡像（設計稿未畫） */
.panel.left [data-a="collapse"] svg{transform:scaleX(-1);}
.fab{position:fixed;right:0;top:50%;transform:translateY(-50%);width:40px;height:156px;border:1px solid var(--frame);border-right:0;border-radius:10px 0 0 10px;background:var(--bg);box-shadow:0 6px 20px var(--fabshadow);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;cursor:pointer;color:var(--fg);padding:0;}
.fab.left{right:auto;left:0;border-right:1px solid var(--frame);border-left:0;border-radius:0 10px 10px 0;}
.fab.left svg{transform:scaleX(-1);}
.fab .vt{writing-mode:vertical-rl;font-size:13px;font-weight:500;letter-spacing:2px;}
.fab .n{min-width:20px;height:20px;padding:0 5px;border-radius:10px;background:var(--rulebg);color:var(--rulefg);font-size:11px;font-weight:700;display:flex;align-items:center;justify-content:center;}
.fab:focus-visible{outline:2px solid var(--pri);outline-offset:2px;}
.head{display:flex;align-items:center;gap:8px;padding:10px 12px 10px 16px;border-bottom:1px solid var(--line);}
.head .ttl{flex:1;min-width:0;}
.head .ttl b{display:block;font-size:15px;font-weight:700;}
.head .ttl span{display:block;font-size:12px;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.btn{font-size:13px;height:32px;padding:0 12px;border:1px solid var(--btnline);border-radius:6px;background:var(--btnbg);color:var(--fg);display:inline-flex;align-items:center;gap:6px;cursor:pointer;flex:none;}
.btn:hover:not(:disabled){background:var(--sub);}
.btn-pri{background:var(--pri);border-color:var(--pri);color:var(--onpri);}
.btn-pri:hover:not(:disabled){background:var(--prihover);}
/* 「顯示」按鈕（UI-15）：設計稿沒畫，使用者指定與「隱藏」不同的綠色系（沿用寬度預覽的綠色） */
.btn-show{background:var(--okbg);border-color:var(--okline);color:var(--okfg);}
.btn-show:hover:not(:disabled){background:var(--okhover);}
.btn-danger{color:var(--danger);}
.btn-icon{width:32px;padding:0;justify-content:center;}
.btn:disabled{background:var(--disbg);border-color:var(--disline);color:var(--disfg);cursor:default;}
.ghost{width:32px;height:32px;border:0;border-radius:6px;background:transparent;color:var(--fg2);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;flex:none;}
.ghost:hover{background:var(--hover);}
.chip{font-size:11px;line-height:18px;padding:0 6px;border-radius:4px;flex:none;}
.chip-rule{background:var(--rulebg);color:var(--rulefg);} .chip-session{background:var(--sessbg);color:var(--sessfg);} .chip-stretch{background:var(--strbg);color:var(--strfg);}
.tabs{display:flex;padding:0 16px;gap:20px;border-bottom:1px solid var(--line);}
.tab{font-size:13px;height:40px;border:0;background:transparent;padding:0;color:var(--fg2);display:inline-flex;align-items:center;gap:6px;cursor:pointer;}
.tab[aria-selected="true"]{color:var(--fg);font-weight:500;box-shadow:inset 0 -2px 0 var(--pri);}
.tab .count{font-size:11px;line-height:18px;min-width:18px;padding:0 4px;text-align:center;border-radius:9px;background:var(--rulebg);color:var(--rulefg);font-weight:400;}
.tab .count.zero{background:var(--countzbg);color:var(--countzfg);}
.view{flex:1;min-height:0;display:flex;flex-direction:column;}
/* 版面縮圖（FR-24） */
.layout{padding:12px 16px;border-bottom:1px solid var(--line);display:flex;flex-direction:column;gap:8px;}
.layout .sum{display:flex;align-items:baseline;gap:8px;}
.layout .sum .k{font-size:12px;color:var(--mut);}
.layout .sum .v{font-size:13px;font-weight:500;}
.layout .sum .n{margin-left:auto;font-size:12px;color:var(--mut);}
.thumb{display:flex;flex-direction:column;gap:4px;}
/* 整頁縮圖與畫面縮圖（FR-24；依設計稿 09～11） */
.thumbs{display:flex;gap:8px;}
.tpage{flex:1;min-width:0;display:flex;flex-direction:column;}
.tcaprow{display:flex;align-items:center;justify-content:space-between;gap:6px;}
.tcap{font-size:11px;line-height:20px;color:var(--mut);}
.mini{width:20px;height:20px;border:0;border-radius:4px;background:transparent;color:var(--fg2);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;padding:0;}
.mini:hover{background:var(--hover);}
.vpbtn{height:20px;padding:0 6px;font-size:11px;gap:4px;border-radius:4px;}
.twrap{position:relative;}
.tscroll{max-height:160px;overflow-y:auto;padding:3px 8px 3px 3px;box-sizing:border-box;scrollbar-width:thin;scrollbar-color:var(--scrollthumb) var(--scrolltrack);}
.tscroll::-webkit-scrollbar{width:4px;} .tscroll::-webkit-scrollbar-track{background:var(--scrolltrack);border-radius:2px;} .tscroll::-webkit-scrollbar-thumb{background:var(--scrollthumb);border-radius:2px;}
.tfade{position:absolute;left:0;right:8px;bottom:0;height:18px;background:linear-gradient(transparent,var(--bg));pointer-events:none;display:none;}
.twrap.more .tfade{display:block;}
.tsecs{display:flex;flex-direction:column;gap:3px;}
.tsec{display:flex;gap:4px;min-height:14px;flex:none;}
.tsec>.tb{flex:1;}
.tcol{min-width:0;display:flex;flex-direction:column;gap:3px;padding:2px;border-radius:3px;border:1px solid var(--tcolline);box-sizing:border-box;overflow:hidden;}
.tcol.scope{border:2px dashed var(--sel);background:var(--selbg);}
.tcol.stretched{border:2px dotted var(--stretchline);}
.tcol.off{flex:none!important;width:14px;padding:0;border:0;background:repeating-linear-gradient(135deg,var(--offa) 0 3px,var(--offb) 3px 6px);}
.tb{min-height:10px;border-radius:2px;font-size:10px;line-height:12px;padding:1px 6px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;cursor:pointer;flex-basis:0;box-sizing:border-box;display:flex;align-items:flex-start;gap:3px;min-width:0;}
.tb .tl{overflow:hidden;text-overflow:ellipsis;}
.tb.scope{outline:2px dashed var(--sel);outline-offset:1px;}
.tb.stretched{outline:2px dotted var(--stretchline);outline-offset:-2px;}
.tb.sel{box-shadow:inset 0 0 0 2px var(--sel);}
/* 縮圖格子的鍵盤焦點（FR-24）：設計稿沒畫，沿用其他元件的 2px 藍色外框；欄位框內的格子外框畫在內側，避免被欄位框裁掉 */
.tb:focus-visible{outline:2px solid var(--pri);outline-offset:1px;}
.tcol .tb:focus-visible{outline-offset:-2px;}
.tscreen{width:72px;flex:none;display:flex;flex-direction:column;}
.vbox{position:relative;box-sizing:border-box;border:1px solid var(--btnline);border-radius:3px;background:var(--thumbbg);}
.vb{position:absolute;min-height:6px;padding:0;border-radius:2px;font-size:0;}
.vb.c-nav{box-shadow:inset 0 0 0 1px var(--nav-line);} .vb.c-secondary{box-shadow:inset 0 0 0 1px var(--secondary-line);}
.vb.c-main{box-shadow:inset 0 0 0 1px var(--main-line);} .vb.c-ad{box-shadow:inset 0 0 0 1px var(--ad-line);}
.vb.sel{box-shadow:inset 0 0 0 2px var(--sel);}
.badge{position:absolute;width:12px;height:12px;box-sizing:border-box;border-radius:6px;background:var(--badgebg);border:1px solid var(--pinline);color:var(--nav-fg);display:flex;align-items:center;justify-content:center;pointer-events:none;}
.badge svg{width:8px;height:8px;}
.tlegend{display:flex;align-items:center;gap:4px;font-size:11px;line-height:16px;color:var(--mut);}
.item .ps svg{vertical-align:-1px;margin-right:3px;}
.tb.off{text-decoration:line-through;}
.c-main{--cbg:var(--main-bg);--cst:var(--main-st);background:var(--cbg);color:var(--main-fg);} .c-secondary{--cbg:var(--secondary-bg);--cst:var(--secondary-st);background:var(--cbg);color:var(--secondary-fg);}
.c-nav{--cbg:var(--nav-bg);--cst:var(--nav-st);background:var(--cbg);color:var(--nav-fg);} .c-ad{--cbg:var(--ad-bg);--cst:var(--ad-st);background:var(--cbg);color:var(--ad-fg);}
.tb.off{background:repeating-linear-gradient(135deg,var(--cst) 0 3px,var(--cbg) 3px 6px);}
/* 合併格部分隱藏（設計稿 18）：上方維持底色，下方依隱藏比例畫斜線 */
.vb.part{background:linear-gradient(to bottom,var(--cbg) 0 var(--keep),transparent var(--keep)),repeating-linear-gradient(135deg,var(--cst) 0 3px,var(--cbg) 3px 6px);}
/* 縮圖提示框（設計稿 18）：取代瀏覽器原生提示 */
.tip{position:fixed;z-index:6;pointer-events:none;font-size:12px;line-height:1.5;color:var(--tipfg);background:var(--tipbg);border-radius:6px;padding:6px 10px;white-space:nowrap;}
/* 分類列表（FR-08） */
.list{flex:1;min-height:0;overflow:auto;}
.ghead{display:flex;align-items:center;gap:8px;height:28px;padding:0 16px;background:var(--sub);font-size:12px;color:var(--fg2);position:sticky;top:0;z-index:1;}
.ghead .gl{font-weight:500;}
.g-main .gl{color:var(--main-fg);} .g-secondary .gl{color:var(--secondary-fg);} .g-nav .gl{color:var(--nav-fg);} .g-ad .gl{color:var(--ad-fg);}
.gempty{padding:8px 16px;font-size:12px;color:var(--mut);}
.pbody{flex:1;min-height:0;display:flex;flex-direction:column;position:relative;}
/* 空狀態（UI-03；依設計稿 05-empty-state） */
.list.is-empty{display:flex;flex-direction:column;}
.empty{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:32px 36px 72px;text-align:center;box-sizing:border-box;}
.empty .et{font-size:15px;font-weight:700;}
.empty p{margin:0;font-size:13px;line-height:1.7;color:var(--fg2);}
.empty .eacts{display:flex;align-items:center;gap:8px;margin-top:6px;}
.empty .btn-pri{height:36px;padding:0 16px;}
.empty .link{font-size:13px;padding:0 4px;height:32px;}
/* 分析中（UI-04；依設計稿 06-analyzing）：放進畫面後先透明，300ms 後才顯示。
   透明度與旋轉動畫由合成執行緒執行，分析佔住主執行緒時仍會照時間出現；300ms 內完成的分析會在出現前被結果取代 */
/* 不能寫成 0s 長度加 300ms 延遲：長度為 0 的動畫 Chrome 不交給合成執行緒（compositeFailed 8），分析期間就不會出現 */
@keyframes dc-reveal{0%,99.9%{opacity:0;}100%{opacity:1;}}
@keyframes dc-spin{to{transform:rotate(360deg);}}
.busy{position:absolute;inset:0;z-index:3;background:var(--bg);display:flex;flex-direction:column;overflow:hidden;opacity:0;will-change:opacity;animation:dc-reveal 300ms linear forwards;}
.busy .bl{padding:12px 16px;border-bottom:1px solid var(--line);display:flex;flex-direction:column;gap:8px;}
.busy .bsum{display:flex;align-items:center;gap:8px;height:19px;}
.busy .bsum .k{font-size:12px;color:var(--mut);}
.busy .bth{height:98px;display:flex;flex-direction:column;gap:4px;}
.busy .bst{display:flex;align-items:center;gap:10px;padding:14px 16px 12px;}
.busy .bst svg{will-change:transform;animation:dc-spin 1s linear infinite;flex:none;}
.busy .bst b{display:block;font-size:13px;font-weight:500;}
.busy .bst span{display:block;font-size:12px;color:var(--mut);}
.busy .bgh{display:flex;align-items:center;gap:8px;height:28px;padding:0 16px;background:var(--sub);}
.busy .bit{display:flex;flex-direction:column;gap:6px;padding:10px 16px;}
.sk{background:var(--sk);border-radius:3px;} .sk2{background:var(--sk2);border-radius:3px;}
.item{cursor:pointer;}
.item:hover{background:var(--thumbbg);}
.item.open{background:var(--selbg);box-shadow:inset 0 0 0 1.5px var(--sel);}
.item .r{display:flex;align-items:center;gap:10px;padding:6px 8px 6px 16px;border-radius:8px;}
/* 鍵盤焦點（UI-09；設計稿 12）：列表列為 2px 藍色內框、四周內縮 2px，畫在選取的橘框內；其他元件為 2px 藍色外框。只在鍵盤操作時出現 */
.item .r:focus-visible{outline:2px solid var(--pri);outline-offset:-4px;}
.btn:focus-visible,.ghost:focus-visible,.tab:focus-visible,.seg button:focus-visible,.mini:focus-visible,.glink:focus-visible,.link:focus-visible,.switch:focus-visible{outline:2px solid var(--pri);outline-offset:2px;}
.item .tx{flex:1;min-width:0;}
.item .nm{font-size:13px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.item .ps{font-size:12px;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.item.off .tx{opacity:.6;}
.item.off .nm{text-decoration:line-through;}
.item .more{padding:2px 16px 14px;display:flex;flex-direction:column;gap:10px;cursor:default;}
.item .ops{display:flex;gap:6px;flex-wrap:wrap;}
/* 操作按鈕內的快捷鍵鍵帽（UI-09；設計稿 12）：以 CSS 產生，按鈕文字與可讀名稱不含鍵帽（快捷鍵由 aria-keyshortcuts 提供） */
.ops .btn[data-key]::after{content:attr(data-key) / "";font-family:ui-monospace,"SFMono-Regular",Menlo,monospace;font-size:11px;line-height:16px;min-width:16px;text-align:center;padding:0 4px;border-radius:3px;border:1px solid var(--btnline);background:var(--kbdbg);color:var(--fg2);box-sizing:border-box;}
.ops .btn-pri[data-key]::after{background:transparent;border-color:var(--prikbd);color:var(--onpri);}
/* 「顯示」與停用按鈕上的鍵帽：設計稿沒畫，沿用各自按鈕的框色與字色 */
.ops .btn-show[data-key]::after{background:transparent;border-color:var(--okline);color:var(--okfg);}
.ops .btn[data-key]:disabled::after{background:transparent;border-color:var(--disline);color:var(--disfg);}
/* 作用範圍切換與預覽（FR-22、FR-23；依設計稿 01-select-scope） */
.scope-row{display:flex;align-items:center;gap:10px;}
.scope-row .k{font-size:12px;color:var(--mut);flex:none;}
.seg{flex:1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));border:1px solid var(--btnline);border-radius:6px;background:var(--btnbg);}
.seg button{font-size:12px;height:30px;border:0;background:var(--btnbg);color:var(--fg2);cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 6px;}
/* 不用 overflow:hidden 裁圓角，焦點外框才不會被切掉（設計稿 12） */
.seg button:first-child{border-radius:5px 0 0 5px;} .seg button:last-child{border-radius:0 5px 5px 0;}
.seg button[aria-checked="true"]{background:var(--fg);color:var(--bg);font-weight:500;}
.info{font-size:12px;line-height:1.6;color:var(--fg2);}
.pv{display:flex;align-items:center;gap:6px;font-size:12px;line-height:1.5;padding:6px 10px;border-radius:6px;background:var(--okbg);color:var(--okfg);}
.pv.warn{background:var(--graybg);color:var(--fg2);} /* 不承諾寬度的預覽：灰色（設計稿 11） */
/* 行寬上限開關：設計稿未畫，暫用說明文字樣式 */
.mtog{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--fg2);cursor:pointer;}
/* 組標題批次操作（FR-25）：「全部顯示」依設計稿，「全部隱藏」沿用同樣式 */
.ghead.has-btn{padding-right:8px;}
.glink{margin-left:auto;font-size:12px;height:24px;border:0;background:transparent;color:var(--pri);cursor:pointer;padding:0 8px;}
/* 狀態列與復原列 */
.status{padding:6px 16px;font-size:12px;color:var(--mut);border-top:1px solid var(--line);min-height:30px;}
/* 狀態列語氣（設計稿 14、15）：資訊列與成功列 */
.status.info,.status.ok{display:flex;align-items:center;gap:6px;padding:8px 12px;line-height:18px;}
.status.info{background:var(--infobg);color:var(--infofg);}
.status.ok{background:var(--okbg);color:var(--okfg);}
/* 鍵帽（設計稿 14、16） */
.kbd{font-family:ui-monospace,"SFMono-Regular",Menlo,monospace;font-size:11px;line-height:16px;min-width:16px;text-align:center;padding:0 4px;border-radius:3px;border:1px solid var(--btnline);background:var(--kbdbg);color:var(--fg2);box-sizing:border-box;display:inline-block;margin:0 2px;}
.bar{display:flex;align-items:center;gap:6px;padding:10px 12px;border-top:1px solid var(--line);background:var(--sub);}
/* 快捷鍵提示列（UI-09；設計稿 12）：鍵盤焦點在分類列表時出現在復原列上方 */
.kbhint{display:flex;flex-wrap:wrap;align-items:center;gap:4px 6px;padding:8px 12px;border-top:1px solid var(--line);background:var(--infobg);color:var(--infofg);font-size:12px;line-height:18px;}
.kbhint>span{white-space:nowrap;}
.kbhint .kbd{margin:0;}
/* 儲存提示（FR-26；依設計稿 02-after-hide） */
.sprompt{margin:0 12px 12px;padding:12px;border-radius:8px;border:1px solid var(--pressline);background:var(--sprbg);display:flex;flex-direction:column;gap:8px;}
.sprompt .q{font-size:13px;font-weight:500;}
.sprompt .d{font-size:12px;line-height:1.7;color:var(--fg2);}
.sprompt .acts{display:flex;gap:6px;}
/* 網站規則分頁（FR-19、UI-12；依設計稿 03-site-rules） */
.rtop{padding:14px 16px;border-bottom:1px solid var(--line);display:flex;flex-direction:column;gap:10px;}
.rtop .hostrow{display:flex;align-items:center;gap:10px;}
.rtop .hn{flex:1;min-width:0;}
.rtop .hn b{display:block;font-size:14px;font-weight:500;}
.rtop .hn span{display:block;font-size:12px;color:var(--mut);}
.switch{display:inline-flex;align-items:center;gap:8px;border:0;background:transparent;padding:0;cursor:pointer;font-size:13px;color:var(--fg);height:32px;}
.switch .tr{width:32px;height:18px;border-radius:9px;background:var(--switchoff);position:relative;display:inline-block;}
.switch .tr i{position:absolute;top:2px;left:2px;width:14px;height:14px;border-radius:7px;background:var(--bg);}
.switch[aria-checked="true"] .tr{background:var(--pri);} .switch[aria-checked="true"] .tr i{left:16px;}
.stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;}
.stat{border-radius:6px;padding:8px 10px;}
.stat b{display:block;font-size:18px;font-weight:700;}
.stat span{font-size:12px;}
.stat.ok{background:var(--okbg);} .stat.ok b,.stat.ok span{color:var(--okfg);}
.stat.bad{background:var(--badbg);} .stat.bad b{color:var(--danger);} .stat.bad span{color:var(--badsub);}
.rlist{flex:1;min-height:0;overflow:auto;}
.rule{display:flex;gap:10px;padding:12px 8px 12px 16px;border-bottom:1px solid var(--rowline);}
.rule:hover,.rule:focus-within{background:var(--rulehover);}
.rule.broken{background:var(--brokenbg);}
.rule .rb{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px;}
.rule .rn{display:flex;align-items:center;gap:6px;}
.rule .rn b{font-size:13px;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.chip-act{background:var(--hover);color:var(--fg2);}
.rule .rd{font-size:12px;color:var(--mut);}
.rule .rs{display:flex;align-items:center;gap:4px;font-size:12px;color:var(--okfg);}
.rule .rs.bad{color:var(--danger);font-weight:500;} .rule .rs.off{color:var(--mut);}
.rule .rx{display:none;margin-top:6px;padding:10px;border-radius:6px;background:var(--bg);border:1px solid var(--rxline);flex-direction:column;gap:6px;font-size:12px;color:var(--fg2);}
.rule:hover .rx,.rule:focus-within .rx{display:flex;}
.rule .rx .kv{display:flex;gap:8px;align-items:baseline;}
.rule .rx .kv>span:first-child{width:56px;flex:none;color:var(--mut);}
.rule .rx .kv>span:nth-child(2){flex:1;min-width:0;}
.rule .tech{font-family:ui-monospace,monospace;font-size:11px;word-break:break-all;color:var(--fg2);}
.link{font-size:12px;border:0;background:transparent;color:var(--pri);padding:0;cursor:pointer;}
.link.mut{color:var(--mut);align-self:flex-start;}
.btn-sm{height:28px;font-size:12px;}
.rbar{display:flex;align-items:center;gap:6px;padding:10px 12px;border-top:1px solid var(--line);background:var(--sub);flex-wrap:wrap;}
.rbar .hint{margin-left:auto;font-size:12px;color:var(--mut);}
.btn-danger{border-color:var(--dangerline);}
.btn-danger-fill{background:var(--danger);border-color:var(--danger);color:var(--ondanger);}
.btn-danger-fill:hover:not(:disabled){background:var(--dangerhover);}
.rule .rs .mk{display:none;}
.rule:hover .rs .mk,.rule:focus-within .rs .mk{display:inline;}
/* 清除確認視窗（UI-11；設計稿 17）：蓋住整個面板的遮罩加置中視窗 */
.dlg{position:absolute;inset:0;z-index:5;background:var(--veil);border-radius:12px;}
.dlg-box{position:absolute;left:32px;right:32px;top:50%;transform:translateY(-50%);box-sizing:border-box;padding:20px;border-radius:12px;background:var(--bg);border:1px solid var(--frame);box-shadow:0 12px 32px var(--dlgshadow);display:flex;flex-direction:column;gap:10px;}
.dlg-t{font-size:15px;font-weight:700;}
.dlg-box p{margin:0;font-size:13px;line-height:1.7;color:var(--fg2);}
.dlg-box .acts{display:flex;justify-content:flex-end;gap:8px;margin-top:6px;}
/* 網站規則分頁的訊息在底列右側（設計稿 03、16、17） */
.rbar .rstatus{margin-left:auto;font-size:12px;color:var(--mut);}
.rbar .rstatus.ok{color:var(--okfg);}
.rbar .rstatus:empty{display:none;}
/* 沒有規則（設計稿 17） */
.rempty{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:24px 36px 96px;text-align:center;}
.rempty .et{font-size:15px;font-weight:700;}
.rempty p{margin:0;font-size:13px;line-height:1.7;color:var(--fg2);}
.rempty .btn{margin-top:4px;}
/* 重新指定中的規則（設計稿 16） */
.rule.reassigning,.rule.reassigning:hover{background:var(--infobg);box-shadow:inset 0 0 0 1.5px var(--pri);}
.rule .rs.re{color:var(--infofg);font-weight:500;}
/* 目標已隱藏的說明（設計稿 18）：只在滑鼠所指或焦點在規則上時出現 */
.rule .rh{display:none;align-items:center;gap:4px;font-size:12px;color:var(--mut);}
.rule:hover .rh,.rule:focus-within .rh{display:flex;}
.hl-rule{position:fixed;pointer-events:none;border:2px dashed var(--sel);background:var(--rulehl);border-radius:3px;}
</style>
<div class="hl hl-scope"></div><div class="hl hl-sel"></div><div class="hl hl-hover"></div><div class="hl-label"></div><div class="hl-rules"></div>
<div class="shield" hidden></div><div class="marquee" hidden></div><div class="tip" role="tooltip" hidden></div>
<button class="fab" type="button" data-a="expand" aria-expanded="false" hidden>${ICON.expand}<span class="vt">頁面整理</span><span class="n" aria-hidden="true">0</span></button>
<div class="rz" aria-hidden="true"><div class="grip"><i></i><i></i><i></i></div><div class="wtip" hidden></div></div>
<div class="panel" role="dialog" aria-label="頁面整理">
  <div class="head">
    <div class="ttl"><b>頁面整理</b><span class="host"></span></div>
    <button class="btn" type="button" data-a="pick">${ICON.pick}框選</button>
    <button class="btn btn-icon" type="button" data-a="side" aria-label="面板移到另一側" title="面板移到另一側">${ICON.side}</button>
    <button class="btn btn-icon" type="button" data-a="collapse" aria-label="收合到右側邊緣" data-tip="收合到右側邊緣" hidden>${ICON.collapse}</button>
    <button class="btn btn-icon" type="button" data-a="close" aria-label="關閉面板" title="關閉（Alt+Shift+D）">${ICON.close}</button>
  </div>
  <div class="tabs" role="tablist" aria-label="面板分頁">
    <button class="tab" role="tab" type="button" data-tab="page" aria-selected="true">這個頁面</button>
    <button class="tab" role="tab" type="button" data-tab="rules" aria-selected="false">網站規則 <span class="count">0</span></button>
  </div>
  <div class="view" data-view="page">
    <div class="pbody">
    <section class="layout">
      <div class="sum"><span class="k">版面</span><span class="v"></span><span class="n"></span></div>
      <div class="thumb"></div>
    </section>
    <div class="list"></div>
    <div class="busy" hidden>${BUSY_HTML}</div>
    </div>
    <div class="status" role="status" aria-live="polite"></div>
    <div class="sprompt" role="region" aria-label="儲存提示" hidden>
      <div class="q"></div>
      <div class="d"></div>
      <div class="acts"><button class="btn btn-pri" type="button" data-a="prompt-save">儲存為網站規則</button><button class="btn" type="button" data-a="prompt-dismiss">只用這次</button></div>
    </div>
    <div class="kbhint" role="status" hidden><span><span class="kbd">↑↓</span> 移動</span> <span><span class="kbd">Enter</span> 選取</span> <span><span class="kbd">H</span> 隱藏</span> <span><span class="kbd">S</span> 拉伸</span> <span><span class="kbd">F</span> 只保留</span> <span><span class="kbd">Ctrl+Z</span> 復原</span></div>
    <div class="bar">
      <button class="btn" type="button" data-a="undo">復原</button>
      <button class="btn" type="button" data-a="reset">全部還原</button>
      <button class="btn" type="button" data-a="save" style="margin-left:auto">儲存為網站規則</button>
    </div>
  </div>
  <div class="view" data-view="rules" hidden>
    <section class="rtop">
      <div class="hostrow">
        <div class="hn"><b class="rhost"></b><span>套用到這個網域的所有頁面</span></div>
        <button class="switch" type="button" role="switch" aria-checked="true" data-a="pause">自動套用<span class="tr" aria-hidden="true"><i></i></span></button>
      </div>
      <div class="stats">
        <div class="stat ok"><b class="n-ok">0</b><span>在本頁生效</span></div>
        <div class="stat bad"><b class="n-bad">0</b><span>本頁找不到目標</span></div>
      </div>
    </section>
    <div class="rlist" role="list" aria-label="網站規則"></div>
    <div class="rempty" hidden>${RULES_ART}
      <div class="et">這個網域還沒有規則</div>
      <p>在「這個頁面」隱藏或拉伸區塊後，選「儲存為網站規則」，下次造訪就會自動套用。</p>
      <button class="btn" type="button" data-a="rules-back">回到這個頁面</button>
    </div>
    <div class="rbar">
      <button class="btn btn-danger" type="button" data-a="clear">清除全部規則</button>
      <span class="hint">滑鼠移到規則上可在頁面標出</span>
      <span class="rstatus" role="status" aria-live="polite"></span>
    </div>
  </div>
  <div class="dlg" hidden>
    <div class="dlg-box" role="dialog" aria-modal="true" aria-labelledby="dc-dlg-title" aria-describedby="dc-dlg-desc">
      <div class="dlg-t" id="dc-dlg-title"></div>
      <p id="dc-dlg-desc">刪除後，下次造訪不會再自動套用，這個頁面也會恢復原狀。這個動作無法復原。</p>
      <div class="acts"><button class="btn" type="button" data-a="clear-cancel">取消</button><button class="btn btn-danger-fill" type="button" data-a="clear-confirm"></button></div>
    </div>
  </div>
</div>`;

  const $ = (s) => root.querySelector(s);
  const panel = $('.panel'), listEl = $('.list'), thumbEl = $('.thumb'), statusEl = $('.status');
  const shield = $('.shield'), marquee = $('.marquee'), kbHint = $('.kbhint');
  const hl = { hover: $('.hl-hover'), sel: $('.hl-sel'), scope: $('.hl-scope'), label: $('.hl-label') };
  $('.host').textContent = location.hostname || location.protocol.replace(':', '');

  // ============ 狀態 ============
  let analysis = null;        // 最近一次分析結果
  let customBlocks = [];      // 框選加入的區塊
  let selectedEl = null;      // 已選取（展開）的區塊元素；以元素記錄，重新分析後仍能對應
  let hoverEl = null;         // 滑鼠所指
  let scope = null;           // 作用範圍 { kind: 'block'|'column', el, els, label, column }（FR-22）
  let rulesData = { version: 2, paused: false, rules: [] }; // 這個網站已儲存的規則（DC.loadRules）
  let ruleCount = 0;
  let running = true;
  let screenMin = false;      // 畫面縮圖是否最小化；只在面板開著期間保留（FR-24）
  let promptDismissed = false; // 按過「只用這次」：本次開啟期間不再出現儲存提示（FR-26）
  let confirmingClear = false; // 清除全部規則的確認視窗是否開著（UI-11）
  let reassigning = null;     // 正在重新指定目標的規則 id（FR-21）
  let ruleHoverEls = [];      // 滑鼠所指的規則在頁面上的目標
  const focusByCat = {};      // 分類列表每個分組中可用 Tab 進入的那一列（UI-09；每組同一時間只有一列在 Tab 順序中）
  // 復原紀錄：{ undo, rules: [規則草稿], label }；一個操作可對應多條規則
  // 規則草稿 { action, label, target, measure? } 在操作當下由作用範圍產生（依類別／依欄位／依區塊）
  const undoStack = [];
  const sessionHidden = new Set(); // 本次開啟面板後由使用者隱藏的元素（區分「本次」與「規則」）

  /**
   * 狀態列（UI-05）。tone：'info' 淺藍資訊列（設計稿 14）、'ok' 綠色成功列（設計稿 15），省略為一般灰字。
   * 資訊列中的「Esc」以鍵帽呈現；文字內容（textContent）維持原句。
   */
  function status(t, tone) {
    statusEl.className = 'status' + (tone ? ' ' + tone : '');
    if (!tone) { statusEl.textContent = t; return; }
    const icon = tone === 'ok' ? ICON.check : ICON.pick;
    const body = tone === 'info' ? esc(t).replace(/\bEsc\b/g, '<span class="kbd">Esc</span>') : esc(t);
    statusEl.innerHTML = icon + '<span>' + body + '</span>';
  }
  const allBlocks = () => (analysis ? [...analysis.blocks, ...customBlocks] : customBlocks);
  const blockByEl = (el) => allBlocks().find((b) => b.el === el) || null;
  const blockById = (id) => allBlocks().find((b) => b.id === id) || null;
  const colOf = (b) => (analysis && b && analysis.columns.find((c) => c.id === b.columnId)) || null;
  const mainColumn = () => (analysis && analysis.columns.find((c) => c.role === 'main')) || null;
  const isHidden = (el) => !!el.closest('[' + DC.HIDE + ']');
  /** 固定或黏住區塊在畫面上的位置（FR-24） */
  // 一個黏住元素可能含多個區塊（blockIds），每個區塊都算黏住
  const screenItem = (b) => (analysis && b && analysis.viewport.items.find((i) => (i.blockIds || [i.blockId]).includes(b.id))) || null;
  const isSticky = (b) => { const i = screenItem(b); return !!i && i.sticky; };

  // ---- 作用範圍（FR-22、ADR-006） ----
  const blockScope = (b) => ({ kind: 'block', el: b.el, els: [b.el], label: b.name, column: colOf(b) });
  const columnScope = (c) => ({ kind: 'column', el: c.els[0], els: c.els, label: c.name, column: c });
  /** 欄位含正文時預設只有此區塊，否則預設整個欄位；不屬於欄位的區塊只有區塊範圍 */
  function defaultScope(b) {
    const c = colOf(b);
    return c && c.role !== 'main' ? columnScope(c) : blockScope(b);
  }
  /** 正文欄所在的版面容器：並排欄位的共同祖先；單欄時為正文欄的父元素 */
  const layoutContainer = () => DC.layoutContainer(analysis);

  /** 區塊目前的狀態（UI-08） */
  function stateOf(b) {
    const hiddenBy = b.el.closest('[' + DC.HIDE + ']');
    // 「已拉伸」標在被拉伸的區塊、包含被拉伸元素的區塊，以及位在拉伸欄位內的正文（依設計稿 02-after-hide）
    const stretched = b.el.hasAttribute(DC.STRETCH) || !!b.el.querySelector('[' + DC.STRETCH + ']')
      || (b.category === 'main' && !!b.el.closest('[' + DC.STRETCH + ']'));
    return {
      hidden: !!hiddenBy,
      viaParent: !!hiddenBy && hiddenBy !== b.el,
      source: hiddenBy ? (sessionHidden.has(hiddenBy) ? 'session' : 'rule') : null,
      stretched,
    };
  }

  // ============ 分析（FR-04） ============
  let analyzedHref = '';
  // 分析中狀態（UI-04）：分析是同步執行、會佔住主執行緒，無法事先知道要多久。
  // 做法：先放上「分析中」層（透明，300ms 後由 CSS 動畫顯示），等一個畫面讓它進到合成執行緒，再執行分析；
  // 300ms 內完成就在顯示前換成結果，超過 300ms 則動畫照時間顯示。
  let analysisPending = false;
  const lastRun = { ms: 0, busyShown: false }; // 最近一次分析的時間，以及「分析中」是否會出現（測試用）
  const busyEl = $('.busy'), pickBtn = $('[data-a="pick"]');
  function runAnalysis() {
    if (analysisPending) return;
    analysisPending = true;
    busyEl.hidden = false; // 從隱藏變成顯示時 CSS 動畫重新開始，300ms 由此起算
    lastRun.startedAt = performance.now();
    let done = false;
    const go = () => { if (done) return; done = true; analyzeNow(); };
    requestAnimationFrame(() => setTimeout(go, 0));
    setTimeout(go, 100); // 分頁在背景時 requestAnimationFrame 不會執行
  }

  function analyzeNow() {
    const t0 = performance.now();
    try {
      analysis = window.DCAnalyze.analyze();
    } catch (err) {
      analysis = null;
      finishAnalysis(t0);
      status('分析失敗：' + err.message);
      render();
      return;
    }
    finishAnalysis(t0);
    analyzedHref = location.href;
    customBlocks = customBlocks.filter((b) => b.el.isConnected && !analysis.blocks.some((x) => x.el === b.el));
    if (selectedEl && !blockByEl(selectedEl)) selectedEl = null;
    if (selectedEl) {
      const b = blockByEl(selectedEl), c = colOf(b);
      scope = scope && scope.kind === 'column' && c ? columnScope(c) : blockScope(b);
    } else scope = null;
    status(analysis.blocks.length
      ? `已分析整頁，找到 ${analysis.blocks.length} 個區塊` + (analysis.mainFound ? '' : '，未找到明確正文')
      : '已分析整頁，沒有找到區塊');
    render();
  }

  function finishAnalysis(t0) {
    const now = performance.now();
    lastRun.ms = Math.round(now - t0);
    lastRun.busyShown = now - lastRun.startedAt > 300; // 從放上「分析中」層起算
    analysisPending = false;
    busyEl.hidden = true;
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
    renderRules();
  }

  const shortName = (b) => (b.category === 'main' ? '文章' : b.category === 'ad' ? '廣告' : b.name.split('（')[0]);
  const colHidden = (c) => c.els.every((el) => el.closest('[' + DC.HIDE + ']'));

  function renderLayout() {
    $('.tip').hidden = true; // 格子重畫後原本指著的格子已不存在
    const prevScroll = thumbEl.querySelector('.tscroll') ? thumbEl.querySelector('.tscroll').scrollTop : 0;
    const active = root.activeElement;
    const keep = active && thumbEl.contains(active) && active.dataset.block ? { id: active.dataset.block, vb: active.classList.contains('vb') } : null;
    try { renderThumbs(); } finally { const sc = thumbEl.querySelector('.tscroll'); if (sc) sc.scrollTop = prevScroll; }
    // 重畫前焦點在縮圖格子上時放回同一格（FR-24），鍵盤使用者可以繼續操作
    if (keep) {
      const back = thumbEl.querySelector(`${keep.vb ? '.vb' : '.tb:not(.vb)'}[data-block="${CSS.escape(keep.id)}"][tabindex]`);
      if (back) back.focus({ preventScroll: true });
    }
  }

  function renderThumbs() {
    const vEl = $('.layout .v'), nEl = $('.layout .n');
    const blocks = allBlocks();
    if (!analysis || !analysis.columns.length) {
      // 分析失敗或沒有任何欄位：依設計稿 05 寫「未偵測到欄位」，不畫縮圖
      vEl.textContent = '未偵測到欄位'; nEl.textContent = `${blocks.length} 個區塊`; thumbEl.textContent = '';
      return;
    }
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

    const pin = (b) => (isSticky(b) ? ICON.pin : '');
    const chip = (b, label, extra = '', style = '') => {
      const st = stateOf(b);
      const cls = ['tb', 'c-' + b.category, st.hidden ? 'off' : '', b.el === selectedEl ? 'sel' : '', extra].filter(Boolean).join(' ');
      const text = label + (b.category === 'main' && st.stretched ? '（已拉伸）' : '');
      const grow = Math.max(1, Math.round(b.rect.height));
      return `<div class="${cls}" data-block="${esc(b.id)}" style="${style || `flex-grow:${grow}`}" role="button" tabindex="0" data-tip="${esc(b.name)}" aria-label="${esc(b.name)}"><span class="tl">${esc(text)}</span>${pin(b)}</div>`;
    };
    const topLevel = (c) => blocks.filter((b) => b.columnId === c.id && !b.parentId).sort((a, b) => a.rect.y - b.rect.y);
    const inScope = (c) => scope && scope.kind === 'column' && c.els.includes(scope.el);
    const stretchedCol = (c) => c.role === 'main' && c.els.some((el) => el.hasAttribute(DC.STRETCH) || el.querySelector('[' + DC.STRETCH + ']'));

    // 整頁縮圖：每段一列，列高為段落實際高度 × 0.1（最少 14px）；段內欄位依實際寬度左右排，欄內區塊上下堆疊
    const colHtml = (c, single) => {
      const bs = topLevel(c);
      if (!single && colHidden(c)) return `<div class="tcol off" role="img" data-tip="${esc(c.name)}（已隱藏）" aria-label="${esc(c.name)}（已隱藏）"></div>`;
      const flex = `flex:${Math.max(1, c.width)} 1 0`;
      const mark = [inScope(c) ? 'scope' : '', stretchedCol(c) ? 'stretched' : ''].filter(Boolean).join(' ');
      if (bs.length <= 1) {
        if (!bs.length) return `<div class="tcol" style="${flex}" role="img" data-tip="${esc(c.name)}" aria-label="${esc(c.name)}"></div>`;
        // 欄位只有一個區塊時直接畫晶片，以欄位名稱標示；作用範圍虛線畫在晶片外（設計稿 11）
        return chip(bs[0], c.name, mark, flex);
      }
      return `<div class="tcol${mark ? ' ' + mark : ''}" style="${flex}">${bs.map((b) => chip(b, shortName(b))).join('')}</div>`;
    };
    const rows = (analysis.sections || []).map((sec) => {
      const cols = sec.columnIds.map((id) => analysis.columns.find((c) => c.id === id));
      const h = Math.max(14, Math.round(sec.rect.height * 0.1));
      return `<div class="tsec" style="height:${h}px">${cols.map((c) => colHtml(c, cols.length === 1)).join('')}</div>`;
    }).join('');

    // 畫面縮圖：固定與黏住的區塊依視窗位置畫出；沒有就不顯示（FR-24）
    const vp = analysis.viewport;
    const items = vp.items.map((i) => ({ ...i, b: blockById(i.blockId) })).filter((i) => i.b);
    const hasSticky = items.some((i) => i.sticky);
    const vpBtn = items.length && screenMin
      ? `<button class="btn vpbtn" type="button" data-a="vp-max" aria-expanded="false" aria-label="展開畫面縮圖（${items.length} 個固定或黏住的項目）">${ICON.screen}畫面 ${items.length}</button>` : '';
    let screen = '';
    if (items.length && !screenMin) {
      const W = 72, k = (W - 2) / vp.width, H = Math.round(W * vp.height / vp.width);
      screen = `<div class="tscreen"><div class="tcaprow"><span class="tcap">畫面</span><button class="mini" type="button" data-a="vp-min" aria-expanded="true" aria-label="最小化畫面縮圖">${ICON.minus}</button></div>
        <div class="vbox" role="group" aria-label="畫面縮圖" style="height:${H}px">${[...items].sort((p, q) => q.rect.width * q.rect.height - p.rect.width * p.rect.height).map((i) => {
          // 大的先畫，小的（例如右下角按鈕）疊在上面，縮小後重疊時仍點得到
          const x = Math.max(0, Math.round(i.rect.x * k)), y = Math.max(0, Math.round(i.rect.y * k));
          const w = Math.max(4, Math.min(W - 2 - x, Math.round(i.rect.width * k))), h = Math.max(6, Math.round(i.rect.height * k));
          const top = Math.min(y, H - 2 - h);
          // 一個黏住元素含多個區塊時只畫一格，提示寫欄位名稱與區塊數（設計稿 18）
          const ids = i.blockIds || [i.blockId];
          const members = ids.map(blockById).filter(Boolean);
          // 全部隱藏畫成已隱藏；部分隱藏時下方依隱藏比例畫斜線，不加刪除線（設計稿 18）
          const nHidden = members.filter((m) => stateOf(m).hidden).length;
          const allHidden = members.length > 0 && nHidden === members.length;
          const part = nHidden > 0 && !allHidden;
          const sel = members.some((m) => m.el === selectedEl);
          const col = colOf(i.b);
          const extra = allHidden ? '，已全部隱藏' : part ? `，${nHidden} 個已隱藏` : '';
          const tip = ids.length > 1 && col ? `${col.name}（${ids.length} 個區塊${extra}）` : i.b.name;
          const keep = part ? `--keep:${Math.round((1 - nHidden / members.length) * 100)}%;` : '';
          const cls = ['tb', 'vb', 'c-' + i.b.category, allHidden ? 'off' : '', part ? 'part' : '', sel ? 'sel' : ''].filter(Boolean).join(' ');
          const badge = i.sticky ? `<span class="badge" style="left:${Math.min(W - 10, x + w - 6)}px;top:${Math.max(-4, top - 4)}px">${ICON.pin}</span>` : '';
          return `<div class="${cls}" data-block="${esc(i.b.id)}" role="button" tabindex="0" data-tip="${esc(tip)}" aria-label="${esc(tip)}" style="${keep}left:${x}px;top:${top}px;width:${w}px;height:${h}px"></div>${badge}`;
        }).join('')}</div></div>`;
    }

    thumbEl.innerHTML = `<div class="thumbs"><div class="tpage"><div class="tcaprow"><span class="tcap">整頁</span>${vpBtn}</div>
      <div class="twrap"><div class="tscroll"><div class="tsecs" role="group" aria-label="整頁縮圖：${analysis.sections.length} 段">${rows}</div></div><div class="tfade"></div></div></div>${screen}</div>`
      + (hasSticky ? `<div class="tlegend">${ICON.pin}捲動後黏住的區塊，兩個縮圖都會畫出</div>` : '');
    const sc = thumbEl.querySelector('.tscroll');
    const fade = () => sc.parentElement.classList.toggle('more', sc.scrollHeight - sc.scrollTop - sc.clientHeight > 1);
    sc.addEventListener('scroll', fade);
    fade();
  }

  function renderList() {
    const blocks = allBlocks();
    listEl.classList.toggle('is-empty', !blocks.length);
    if (!blocks.length) {
      // 空狀態（UI-03）：說明原因並引導框選；分析失敗時同樣適用，失敗原因寫在狀態列
      listEl.innerHTML = `<div class="empty" role="status">${EMPTY_ART}
        <div class="et">這個頁面沒有找到可整理的區塊</div>
        <p>頁面可能還在載入、內容大多是圖片或嵌入的播放器，或版面沒有能分開的區域。</p>
        <p>在頁面上框出一塊區域，它會加入列表，<br>之後就能隱藏或拉伸。</p>
        <div class="eacts"><button class="btn btn-pri" type="button" data-a="pick">${ICON.pick}框選一塊區域</button><button class="link" type="button" data-a="reanalyze">重新分析</button></div></div>`;
      return;
    }
    let html = '';
    for (const cat of CATS) {
      const items = blocks.filter((b) => b.category === cat.key);
      if (!items.length) continue; // 沒有區塊的分組不顯示；未找到正文由狀態列告知（FR-08，設計稿 09）
      const allHidden = items.every((b) => stateOf(b).hidden);
      const batchBtn = `<button class="glink" type="button" data-a="batch" data-cat="${cat.key}">${allHidden ? '全部顯示' : '全部隱藏'}</button>`;
      html += `<div class="ghead g-${cat.key}${batchBtn ? ' has-btn' : ''}"><span role="heading" aria-level="3" style="display:contents">${cat.icon}<span class="gl">${cat.label}</span><span class="gn">${items.length}${allHidden ? ' · 已全部隱藏' : ''}</span></span>${batchBtn}</div>`;
      for (const b of items) html += itemHtml(b);
    }
    // 重畫前焦點在列表內時記下位置，重畫後放回（UI-09），否則焦點掉到面板外，之後的按鍵不再經過面板
    const active = root.activeElement;
    const keep = active && listEl.contains(active) && active.closest('.item')
      ? { id: active.closest('.item').dataset.block, a: active.classList.contains('r') ? null : active.dataset.a } : null;
    const keepCat = active && listEl.contains(active) && active.matches('.glink') ? active.dataset.cat : null; // 分組的「全部隱藏／全部顯示」
    listEl.innerHTML = html;
    syncRowTabs();
    if (keepCat) {
      const g = listEl.querySelector(`.glink[data-cat="${CSS.escape(keepCat)}"]`);
      if (g) g.focus({ preventScroll: true });
    } else if (keep) {
      const item = listEl.querySelector(`.item[data-block="${CSS.escape(keep.id)}"]`);
      const back = item && ((keep.a && item.querySelector(`[data-a="${CSS.escape(keep.a)}"]:not(:disabled)`)) || item.querySelector('.r'));
      if (back) { focusByCat[item.dataset.cat] = keep.id; syncRowTabs(); back.focus({ preventScroll: true }); }
    }
  }

  // ---- 列表的鍵盤焦點（UI-09）：roving tabindex，只有一列是 tabindex=0 ----
  const rows = () => [...listEl.querySelectorAll('.item > .r')];
  // 每個分組各有一列在 Tab 順序中：從分組的「全部隱藏／全部顯示」按 Tab 會進到該組的列
  const catOf = (r) => r.parentElement.dataset.cat;
  function syncRowTabs() {
    const all = rows();
    for (const cat of new Set(all.map(catOf))) {
      const g = all.filter((r) => catOf(r) === cat);
      const cur = g.find((r) => r.parentElement.dataset.block === focusByCat[cat])
        || g.find((r) => r.parentElement.classList.contains('open')) || g[0];
      g.forEach((r) => { r.tabIndex = r === cur ? 0 : -1; });
    }
  }
  function focusRow(r) {
    if (!r) return;
    focusByCat[catOf(r)] = r.parentElement.dataset.block;
    syncRowTabs();
    r.focus();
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
    let html = `<div class="item${st.hidden ? ' off' : ''}${open ? ' open' : ''}" data-block="${esc(b.id)}" data-cat="${b.category}">
      <div class="r" data-a="select" tabindex="-1">
        <div class="tx"><div class="nm">${esc(b.name)}</div><div class="ps">${isSticky(b) ? ICON.pin : ''}${esc(pos)}</div></div>
        ${chips}
        <button class="ghost" type="button" data-a="eye" tabindex="-1" aria-label="${esc(eyeLabel)}" title="${esc(eyeLabel)}">${st.hidden ? ICON.eyeOff : ICON.eye}</button>
      </div>`;
    if (open) html += moreHtml(b);
    return html + '</div>';
  }

  /** 原地展開的內容（UI-15）：作用範圍切換、欄位說明、操作按鈕、空間變化預覽 */
  function moreHtml(b) {
    const col = colOf(b);
    const sc = scope && (scope.kind === 'column' || scope.el === b.el) ? scope : blockScope(b);
    const isCol = sc.kind === 'column' && !!col;
    const targetHidden = sc.els.every(isHidden);
    const main = mainColumn();
    const mainEl = main && main.els[0];
    // 無法擴展的版面也保持可按，按下後在狀態列說明原因（FR-13）
    const inMainSection = !!col && (col.role === 'main' || col.role === 'side');
    const canStretch = inMainSection && !!mainEl && !mainEl.hasAttribute(DC.STRETCH) && !isHidden(mainEl);
    let h = '<div class="more">';
    if (col) {
      h += `<div class="scope-row"><span class="k">作用範圍</span><div class="seg" role="radiogroup" aria-label="作用範圍">
        <button type="button" role="radio" data-a="scope-block" aria-checked="${!isCol}">只有此區塊</button>
        <button type="button" role="radio" data-a="scope-column" aria-checked="${isCol}">整個${esc(col.name)}</button>
      </div></div>`;
      h += `<div class="info">${esc(columnInfo(col, b))}</div>`;
    }
    h += `<div class="ops">
        ${targetHidden
    ? `<button class="btn btn-show" type="button" data-a="show" data-key="H" aria-keyshortcuts="H">${isCol ? '顯示' + esc(col.name) : '顯示'}</button>`
    : `<button class="btn btn-pri" type="button" data-a="hide" data-key="H" aria-keyshortcuts="H">${isCol ? '隱藏' + esc(col.name) : '隱藏'}</button>`}
        <button class="btn" type="button" data-a="stretch" data-key="S" aria-keyshortcuts="S"${canStretch ? '' : ' disabled'}>拉伸</button>
        <button class="btn" type="button" data-a="focus" data-key="F" aria-keyshortcuts="F"${targetHidden ? ' disabled' : ''}>只保留</button>
      </div>`;
    const pv = isCol ? previewOf(col) : null;
    if (pv) h += `<div class="pv${pv.warn ? ' warn' : ''}">${ICON[pv.icon || 'arrow']}${esc(pv.text)}</div>`;
    if (col && col.role === 'main' && mainEl && mainEl.hasAttribute(DC.STRETCH)) {
      h += `<label class="mtog"><input type="checkbox" data-a="measure"${mainEl.hasAttribute(DC.MEASURE) ? ' checked' : ''}>限制文字行寬（45em）</label>`;
    }
    return h + '</div>';
  }

  /** 例：「右側欄寬 300px，同一欄還有：側欄廣告 300×250（已由規則隱藏）」 */
  function columnInfo(col, b) {
    // 用目前的寬度（拉伸後會改變）；欄位整個被隱藏時用分析時的寬度
    const live = col.els.every(isHidden) ? col.width : Math.round(col.els[0].getBoundingClientRect().width);
    const si = screenItem(b);
    const sticky = si && si.sticky;
    const w = sticky ? `${col.name}寬 ${live}px，捲動後黏在畫面${si.rect.y < analysis.viewport.height / 2 ? '頂端' : '底部'}`
      : col.fullWidth ? `${col.name}為全寬` : `${col.name}寬 ${live}px`;
    const sep = sticky ? '；' : '，';
    const others = allBlocks().filter((x) => x.columnId === col.id && x !== b && !x.el.contains(b.el) && !b.el.contains(x.el));
    if (!others.length) return `${w}${sep}同一欄沒有其他區塊`;
    return `${w}${sep}同一欄還有：` + others.map((x) => {
      const st = stateOf(x);
      return x.name + (st.hidden ? (st.source === 'rule' ? '（已由規則隱藏）' : '（已隱藏）') : '');
    }).join('、');
  }

  /** 隱藏整個欄位前的空間變化預覽（FR-23） */
  function previewOf(col) {
    if (col.role === 'header' || col.role === 'footer') return { text: '隱藏後下方內容上移', warn: true, icon: 'up' };
    if (col.role === 'section') {
      const n = analysis.columns.filter((c) => c.sectionId === col.sectionId).length;
      return n > 1 ? { text: '隱藏後同一段的其他欄位可能重新排列', warn: true, icon: 'swap' } : { text: '隱藏後下方內容上移', warn: true, icon: 'up' };
    }
    if (col.role !== 'side') return null;
    const main = mainColumn();
    // 正文欄由其他方式拉伸（不是本次、也不是 v2 網站規則拉伸的）時無法重新計算，不承諾擴展
    const foreign = main && main.els[0].hasAttribute(DC.STRETCH) && !(stretchState && stretchState.el === main.els[0])
      && ruleStretchedMain() !== main.els[0];
    if (!main || foreign || col.layout === 'absolute' || !col.releasable || main.layout === 'absolute'
      || !DC.canStretchColumn(main.els[0], layoutContainer())) {
      return { text: '這個版面無法自動擴展，只會隱藏', warn: true, icon: 'info' };
    }
    const hiddenSides = analysis.columns.filter((c) => c.role === 'side' && c !== col && c.els.every(isHidden)).map((c) => c.id);
    const from = window.DCAnalyze.expandedWidth(analysis, hiddenSides);
    const to = window.DCAnalyze.expandedWidth(analysis, [...hiddenSides, col.id]);
    return { text: `隱藏後正文欄可從 ${from}px 擴展到 ${to}px` };
  }

  function renderButtons() {
    $('[data-a="undo"]').disabled = !undoStack.length;
    $('[data-a="reset"]').disabled = !undoStack.length;
    $('[data-a="save"]').disabled = !undoStack.some((u) => u.rules.length);
    $('.tab .count').textContent = String(ruleCount); // 「清除全部規則」的狀態由 renderRules 處理
    $('.tab .count').classList.toggle('zero', !ruleCount); // 沒有規則時為灰色（設計稿 05）
    renderPrompt();
  }

  // ---- 儲存提示（FR-26） ----
  /** 本次的規則草稿（依操作順序），去掉同目標同動作的重複 */
  function sessionDrafts() {
    const seen = new Set();
    return undoStack.flatMap((u) => u.rules).filter((d) => {
      const k = DC.ruleKey(d);
      if (seen.has(k)) return false;
      seen.add(k);
      return draftInEffect(d);
    });
  }
  /**
   * 草稿的效果是否仍在頁面上：隱藏後又按「顯示」的目標、已取消的拉伸，不再提示存成規則（FR-26）。
   * 只保留的效果在兄弟元素上，維持以復原堆疊為準。
   */
  function draftInEffect(d) {
    if (d.action === 'focus') return true;
    let els = [];
    try { els = DC.resolveTarget(d, analysis); } catch { return true; }
    if (d.action === 'stretch') return els.some((el) => el.hasAttribute(DC.STRETCH));
    return els.some(isHidden);
  }
  /** 還沒存成規則的草稿 */
  const unsavedDrafts = () => {
    const saved = new Set(rulesData.rules.map(DC.ruleKey));
    return sessionDrafts().filter((d) => !saved.has(DC.ruleKey(d)));
  };

  function renderPrompt() {
    const box = $('.sprompt');
    const drafts = promptDismissed ? [] : unsavedDrafts();
    box.hidden = !drafts.length;
    if (!drafts.length) return;
    box.querySelector('.q').textContent = `下次造訪 ${location.hostname || '這個網站'} 也自動套用？`;
    box.querySelector('.d').textContent = `本次有 ${drafts.length} 項變更：${drafts.map((d) => d.label).join('、')}`;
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
    scope = selectedEl ? defaultScope(b) : null;
    render();
    if (selectedEl) {
      const row = listEl.querySelector(`.item[data-block="${CSS.escape(b.id)}"]`);
      if (row) row.scrollIntoView({ block: 'nearest' });
    }
  }

  // ============ 操作 ============
  const hiddenNow = () => new Set(document.querySelectorAll('[' + DC.HIDE + ']'));

  /** 執行 fn 並找出它新隱藏的元素，記為本次隱藏；回傳 { result, forget() } */
  function trackHides(fn) {
    const before = hiddenNow();
    const result = fn();
    const added = [...hiddenNow()].filter((x) => !before.has(x));
    added.forEach((x) => sessionHidden.add(x));
    return { result, forget() { added.forEach((x) => sessionHidden.delete(x)); } };
  }
  // ---- 規則草稿（FR-17）：依作用範圍決定目標種類 ----
  const blockDraft = (el, action, name) => {
    const b = blockByEl(el);
    const nm = name || (b ? b.name : '自訂區塊');
    return { action, label: DC.ACTION_LABEL[action] + nm, target: { kind: 'block', name: nm, sel: DC.cssPath(el), text: DC.fingerprint(el) } };
  };
  const columnDraft = (col, action) => {
    const target = DC.columnTarget(col, analysis);
    if (col.role === 'main') target.name = '正文欄';
    const d = { action, label: DC.ACTION_LABEL[action] + target.name, target };
    if (action === 'stretch') d.measure = true; // 儲存時依正文欄目前是否有行寬上限更新
    return d;
  };
  const categoryDraft = (catKey) => ({ action: 'hide', label: `隱藏所有${DC.CAT_LABEL[catKey]}`, target: { kind: 'category', category: catKey } });
  /** 範圍的草稿：欄位範圍為一條依欄位規則，區塊範圍為依區塊規則 */
  const scopeDrafts = (sc, action) => {
    if (sc.kind === 'column' && sc.column) return [columnDraft(sc.column, action)];
    if (sc.kind === 'block') return [blockDraft(sc.el, action)];
    // 沒有對應欄位的多元素範圍（只出現在測試的 setScope）：隱藏各自存成依區塊，只保留無法以單一規則表示
    return action === 'hide' ? sc.els.map((el) => blockDraft(el, action)) : sc.els.length === 1 ? [blockDraft(sc.el, action)] : [];
  };
  const mainDraft = () => { const m = mainColumn(); return m ? columnDraft(m, 'stretch') : null; };
  const widthOf = (el) => Math.round(el.getBoundingClientRect().width);

  // 本次在面板中拉伸正文欄的狀態；同一時間只有一份，隱藏另一側欄時依新的隱藏狀態重新拉伸
  let stretchState = null; // { el, undo }

  /** 拉伸正文欄並套用行寬上限（FR-13、FR-14）；失敗回傳 { error } */
  function stretchMain({ measure = true } = {}) {
    const main = mainColumn();
    if (!main) return { error: '這個頁面沒有找到正文欄，無法拉伸' };
    if (main.layout === 'absolute') return { error: '這個版面是絕對定位，無法拉伸' };
    const el = main.els[0];
    if (el.hasAttribute(DC.STRETCH)) return { error: '正文欄已經拉伸過了' };
    const container = layoutContainer();
    if (!DC.canStretchColumn(el, container)) return { error: '這個版面無法自動擴展，正文欄維持原本寬度' };
    const s = DC.stretchColumn(el, container);
    if (!s) return { error: '正文欄無法拉伸' };
    const m = measure ? DC.setMeasure(el, true) : null;
    stretchState = { el, undo() { if (m) m.undo(); s.undo(); } };
    return stretchState;
  }

  /** 取消本次的拉伸；回傳原本的行寬上限是否開啟（供重新拉伸時沿用） */
  function unstretch() {
    if (!stretchState) adoptRuleStretch();
    if (!stretchState) return null;
    const measure = stretchState.el.hasAttribute(DC.MEASURE);
    stretchState.undo();
    stretchState = null;
    return { measure };
  }

  /** 正文欄是否由網站規則拉伸（apply.js 回報；面板可以接手重新計算） */
  const ruleStretchedMain = () => {
    try { return window.__dcApply ? window.__dcApply.status().stretchedMain : null; } catch { return null; }
  };
  /** 接手由網站規則拉伸的正文欄，之後由面板撤除與重新拉伸 */
  function adoptRuleStretch() {
    const main = mainColumn();
    const el = main && main.els[0];
    if (!el || ruleStretchedMain() !== el) return;
    const u = window.__dcApply.takeStretch(el);
    if (u) stretchState = { el, undo: u };
  }

  /** 依目前的隱藏狀態重新拉伸（沿用原本的行寬上限設定） */
  function restretch(prev) {
    if (!prev) return null;
    const r = stretchMain({ measure: prev.measure });
    return r.error ? null : r;
  }

  /** 隱藏範圍；可釋出空間的側欄同一步驟拉伸正文欄（一筆復原、兩條規則） */
  function hideScope(sc) {
    const t = trackHides(() => sc.els.map((el) => DC.hide(el)).filter(Boolean));
    const undos = t.result;
    if (!undos.length) { status(`${sc.label}已經是隱藏狀態`); return false; }
    const rules = scopeDrafts(sc, 'hide');
    let stretched = null, prev = null;
    const col = sc.kind === 'column' ? sc.column : null;
    if (col && col.role === 'side' && col.releasable > 0) {
      // 正文欄已經拉伸過（例如先隱藏了另一側的側欄）：取消原本的拉伸，依新的隱藏狀態重新拉伸
      prev = unstretch();
      const r = prev ? stretchMain({ measure: prev.measure }) : stretchMain();
      // 隱藏側欄與連帶的拉伸正文欄是兩條依欄位規則（design：隱藏側欄與拉伸正文欄存成兩條依欄位規則）
      if (!r.error) { stretched = r; if (!prev) { const d = mainDraft(); if (d) rules.push(d); } }
      else if (prev) restretch(prev);
    }
    undoStack.push({
      label: `隱藏${sc.label}`, rules,
      undo() {
        if (stretched) unstretch();
        [...undos].reverse().forEach((u) => u.undo());
        t.forget();
        restretch(prev);
      },
    });
    status(stretched ? `已隱藏${sc.label}，正文欄擴展到 ${widthOf(stretched.el)}px` : `已隱藏${sc.label}`);
    return true;
  }

  /**
   * 顯示整個欄位（FR-12）：移除欄位元素的隱藏屬性（本次或規則加上的皆可），
   * 正文欄依仍隱藏的側欄調整：沒有側欄隱藏就取消拉伸，否則依剩下的側欄重新拉伸。一筆復原。
   */
  function showScope(sc) {
    const els = sc.els.filter((el) => el.hasAttribute(DC.HIDE));
    if (!els.length) { status(`${sc.label}是隨上層一起隱藏的，請按復原`); return false; }
    const side = !!sc.column && sc.column.role === 'side';
    const prev = side ? unstretch() : null;
    const was = els.map((el) => ({ el, session: sessionHidden.has(el) }));
    for (const el of els) { el.removeAttribute(DC.HIDE); sessionHidden.delete(el); }
    const sideStillHidden = () => !!analysis && analysis.columns.some((c) => c.role === 'side' && c.els.every(isHidden));
    if (prev && sideStillHidden()) restretch(prev);
    undoStack.push({
      label: `顯示${sc.label}`, rules: [],
      undo() {
        if (prev) unstretch();
        for (const { el, session } of was) { el.setAttribute(DC.HIDE, ''); if (session) sessionHidden.add(el); }
        if (prev) restretch(prev);
      },
    });
    status(`已顯示${sc.label}`);
    return true;
  }

  /** 執行一個操作並記錄到復原堆疊；回傳是否成功 */
  function perform(kind, b) {
    if (kind === 'show') {
      const sc = scope && selectedEl === b.el ? scope : blockScope(b);
      if (sc.kind === 'column') return showScope(sc);
      kind = 'eye-show';
    }
    if (kind === 'eye-show') {
      const el = b.el;
      // 顯示：移除隱藏屬性（本次或規則加上的皆可），可再復原
      if (!el.hasAttribute(DC.HIDE)) {
        status(`${b.name}是隨所在欄位一起隱藏的，請顯示該欄位或按復原`);
        return false;
      }
      const wasSession = sessionHidden.has(el);
      el.removeAttribute(DC.HIDE);
      sessionHidden.delete(el);
      undoStack.push({
        label: `顯示${b.name}`, rules: [],
        undo() { el.setAttribute(DC.HIDE, ''); if (wasSession) sessionHidden.add(el); },
      });
      status(`已顯示${b.name}`);
      return true;
    }
    if (kind === 'eye-hide') return hideScope(blockScope(b));
    const sc = scope && selectedEl === b.el ? scope : blockScope(b);
    if (kind === 'hide') return hideScope(sc);
    if (kind === 'stretch') {
      const r = stretchMain();
      if (r.error) { status(r.error); return false; }
      undoStack.push({ label: '拉伸正文欄', rules: [mainDraft()].filter(Boolean), undo() { unstretch(); } });
      status(`已拉伸正文欄到 ${widthOf(r.el)}px，文字行寬維持 45em`);
      return true;
    }
    if (kind === 'focus') {
      // 欄位由多個元素組成時（例如頁首）全部保留
      const t = trackHides(() => DC.focusMany(sc.els));
      if (!t.result) { status(`無法只保留${sc.label}：找不到它在頁面上的位置`); return false; }
      // 欄位範圍存成依欄位規則，sels 含欄位的所有元素，下次套用時全部保留
      const rules = scopeDrafts(sc, 'focus');
      undoStack.push({ label: `只保留${sc.label}`, rules, undo() { t.result.undo(); t.forget(); } });
      status(`已只保留${sc.label}，其他區塊都已隱藏`);
      return true;
    }
    if (kind === 'measure') {
      const main = mainColumn();
      const el = main && main.els[0];
      if (!el) return false;
      const on = !el.hasAttribute(DC.MEASURE);
      const m = DC.setMeasure(el, on);
      undoStack.push({ label: on ? '開啟行寬上限' : '關閉行寬上限', rules: [], undo: m.undo });
      status(on ? '已限制文字行寬為 45em' : '已取消文字行寬限制');
      return true;
    }
    return false;
  }

  /** 組標題的全部隱藏／全部顯示（FR-25），各為一筆復原紀錄 */
  function batch(catKey) {
    const cat = CATS.find((c) => c.key === catKey);
    const items = allBlocks().filter((b) => b.category === catKey);
    if (!cat || !items.length) return false;
    if (items.every((b) => stateOf(b).hidden)) {
      const els = items.map((b) => b.el).filter((el) => el.hasAttribute(DC.HIDE));
      if (!els.length) { status(`${cat.label}是隨所在欄位一起隱藏的，請顯示該欄位或按復原`); return false; }
      const wasSession = els.filter((el) => sessionHidden.has(el));
      els.forEach((el) => { el.removeAttribute(DC.HIDE); sessionHidden.delete(el); });
      undoStack.push({
        label: `全部顯示${cat.label}`, rules: [],
        undo() { els.forEach((el) => el.setAttribute(DC.HIDE, '')); wasSession.forEach((el) => sessionHidden.add(el)); },
      });
      status(`已顯示全部${cat.label}（${els.length} 個）`);
      return true;
    }
    const targets = items.filter((b) => !stateOf(b).hidden).map((b) => b.el);
    const t = trackHides(() => targets.map((el) => DC.hide(el)).filter(Boolean));
    undoStack.push({
      label: `全部隱藏${cat.label}`, rules: [categoryDraft(catKey)],
      undo() { [...t.result].reverse().forEach((u) => u.undo()); t.forget(); },
    });
    status(`已隱藏全部${cat.label}（${t.result.length} 個）`);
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

  // ============ 網站規則（FR-17～FR-21、FR-26、ADR-007） ============
  /** 網站規則分頁的訊息：顯示在底列右側，取代提示文字；tone 'ok' 為綠色 */
  function rstatus(t, tone) {
    const el = $('.rstatus');
    el.textContent = t;
    el.className = 'rstatus' + (tone ? ' ' + tone : '');
    $('.rbar .hint').hidden = !!t;
  }
  /** 讓 apply.js 依最新的規則重新套用（擴充功能模式才有；inject 測試可另外注入 apply.js） */
  const reapplyRules = () => (window.__dcApply ? window.__dcApply.reapply() : Promise.resolve());

  async function loadRules() {
    try { rulesData = await DC.loadRules(); } catch (err) { rulesData = { version: 2, paused: false, rules: [] }; status('讀取網站規則失敗：' + err.message); }
    ruleCount = rulesData.rules.length;
    renderButtons();
    renderRules();
  }

  /**
   * 規則改變後重新套用。面板拉伸的正文欄是依當時的隱藏狀態計算的（可能包含規則隱藏的側欄），
   * 所以先撤除面板的拉伸，等規則重新套用後，若仍有側欄隱藏再依新的隱藏狀態重新拉伸。
   */
  async function reapplyWithStretch(apply) {
    const prev = stretchState ? unstretch() : null;
    await apply();
    const sideHidden = analysis && analysis.columns.some((c) => c.role === 'side' && c.els.every(isHidden));
    if (prev && sideHidden) restretch(prev);
  }

  /**
   * 修改規則：先讀儲存區最新的資料（其他分頁可能剛存了規則），套用修改後寫回並重新套用。
   * 讀取或寫入失敗時拋出錯誤，不改變儲存區與頁面。
   */
  async function commitRules(mutate, msg) {
    const fresh = await DC.loadRules();
    mutate(fresh);
    await DC.saveRules(fresh);
    rulesData = fresh;
    ruleCount = fresh.rules.length;
    await reapplyWithStretch(reapplyRules);
    if (msg) rstatus(msg);
    render();
  }

  async function saveRules() {
    const fresh = await DC.loadRules(); // 以儲存區最新的資料為準（apply.js 可能剛寫入最後生效時間）
    const keys = new Set(fresh.rules.map(DC.ruleKey));
    const main = mainColumn();
    const measureOn = !!(main && main.els[0].hasAttribute(DC.MEASURE));
    const now = new Date().toISOString();
    let added = 0;
    for (const d of sessionDrafts()) {
      const k = DC.ruleKey(d);
      if (keys.has(k)) continue;
      keys.add(k);
      const rule = { id: DC.newId(), ...structuredClone(d), path: null, createdAt: now, lastAppliedAt: null };
      if (rule.action === 'stretch') rule.measure = measureOn;
      fresh.rules.push(rule);
      added++;
    }
    await DC.saveRules(fresh);
    rulesData = fresh;
    ruleCount = fresh.rules.length;
    await reapplyWithStretch(reapplyRules);
    status(`已儲存，這個網站共有 ${ruleCount} 條規則，下次開啟會自動套用` + (added ? '' : '（沒有新增）'));
    render();
  }

  // ---- 網站規則分頁（FR-19、UI-12） ----
  const isoDate = (s) => {
    if (!s) return '';
    const d = new Date(s);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  /** 「改為只限」用的路徑前綴：目前路徑的第一段，例如 /news/2026/bus → /news/ */
  function pathPrefix() {
    const seg = location.pathname.split('/')[1];
    if (!seg) return null;
    const p = '/' + seg;
    return location.pathname.length > p.length ? p + '/' : p;
  }
  const blockShort = (b) => b.name.split('（')[0].replace(/\s*\d+×\d+$/, '');

  /** 規則在本頁的狀態：{ els, state: 'ok'|'broken'|'paused'|'other-path' } */
  function ruleState(r) {
    if (rulesData.paused) return { els: [], state: 'paused' };
    if (!DC.pathMatches(r)) return { els: [], state: 'other-path' };
    let els = DC.resolveTarget(r, analysis);
    if (r.action === 'stretch' && r.target.kind === 'column') {
      const el = els[0];
      const ok = el && (el.hasAttribute(DC.STRETCH) || DC.canStretchColumn(el, layoutContainer()));
      if (!ok) els = [];
    }
    return { els, state: els.length ? 'ok' : 'broken' };
  }

  function ruleDesc(r, st) {
    const t = r.target;
    if (t.kind === 'category') return st.state === 'ok' ? `依類別 · 本頁符合 ${st.els.length} 個區塊` : '依類別';
    if (t.kind === 'column') {
      if (r.action === 'stretch') return '版面欄位 · ' + (r.measure ? '文字行寬維持 45em' : '不限制文字行寬');
      if (st.state === 'ok' && analysis) {
        const col = DC.findColumn(t, analysis) || analysis.columns.find((c) => c.els.includes(st.els[0]));
        const names = col ? analysis.blocks.filter((b) => b.columnId === col.id && !b.parentId).map(blockShort) : [];
        if (names.length) return '版面欄位 · 含' + names.slice(0, 3).join('、') + (names.length > 3 ? ' 等' : '');
      }
      return '版面欄位';
    }
    return r.lastAppliedAt ? `區塊 · 最後一次生效：${isoDate(r.lastAppliedAt)}` : '區塊';
  }

  function techText(r) {
    const t = r.target;
    if (t.kind === 'category') return `類別：${t.category}`;
    if (t.kind === 'column') {
      const pos = t.section ? `第 ${t.section.index} 段第 ${t.section.col}/${t.section.cols} 欄` : (t.side || '');
      return `欄位：${t.role}${pos ? ' · ' + pos : ''} · 寬 ${t.width}px\n選擇器：${(t.sels || []).join('、')}`;
    }
    return `選擇器：${t.sel}` + (t.text ? `\n文字指紋：${t.text}` : '');
  }

  const ICON_OK = '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8.5l3 3 7-7"></path></svg>';
  const ICON_BAD = '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="8" cy="8" r="6"></circle><path d="M8 5v3.5M8 11h0"></path></svg>';
  const ICON_DEL = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5"></path></svg>';

  function renderRules() {
    const view = $('[data-view="rules"]');
    if (!view) return;
    $('.rhost').textContent = location.hostname || '這個網站';
    const sw = $('[data-a="pause"]');
    sw.setAttribute('aria-checked', String(!rulesData.paused));
    const states = rulesData.rules.map((r) => ({ r, st: ruleState(r) }));
    $('.n-ok').textContent = String(states.filter((x) => x.st.state === 'ok').length);
    $('.n-bad').textContent = String(states.filter((x) => x.st.state === 'broken').length);
    // 沒有規則：隱藏生效統計與清單，顯示空狀態（設計稿 17）
    const empty = !rulesData.rules.length;
    $('.stats').hidden = empty;
    $('.rlist').hidden = empty;
    $('.rempty').hidden = !empty;
    const prefix = pathPrefix();
    $('.rlist').innerHTML = states.map(({ r, st }) => {
      const act = DC.ACTION_LABEL[r.action] || r.action;
      const name = DC.targetName(r.target);
      const actChip = r.action === 'stretch' ? 'chip-stretch' : 'chip-act';
      let state;
      // 目標在頁面上看得到時，滑鼠所指會標出它（已隱藏的目標沒有位置可標）
      const markable = st.els.some((el) => el.getClientRects().length);
      if (reassigning === r.id) {
        // 重新指定中（設計稿 16）
        state = `<div class="rs re">${ICON.pick}在頁面上框出這條規則的新目標</div>`
          + '<div style="display:flex;gap:6px;margin-top:4px"><button class="btn btn-sm" type="button" data-a="reassign-cancel">取消<span class="kbd">Esc</span></button></div>';
      } else if (st.state === 'ok') {
        state = `<div class="rs">${ICON_OK}生效中${markable ? '<span class="mk">&nbsp;·&nbsp;已在頁面上標出</span>' : ''}</div>`
          + (markable ? '' : `<div class="rh">${ICON.eyeOffSm}目標已隱藏，頁面上沒有位置可以標出</div>`); // 設計稿 18
      } else if (st.state === 'broken') state = `<div class="rs bad">${ICON_BAD}本頁找不到，網站可能改版</div>`
        + '<div style="display:flex;gap:6px;margin-top:4px"><button class="btn btn-sm" type="button" data-a="reassign">重新指定</button></div>';
      else if (st.state === 'paused') state = '<div class="rs off">已暫停自動套用</div>';
      else state = `<div class="rs off">不適用於本頁（只限 ${esc(r.path)}）</div>`;
      const pathRow = r.path
        ? `<span>只限 ${esc(r.path)}</span><button class="link" type="button" data-a="path-all">改為全站</button>`
        : `<span>全站</span>${prefix ? `<button class="link" type="button" data-a="path-limit" data-path="${esc(prefix)}">改為只限 ${esc(prefix)}</button>` : ''}`;
      return `<div class="rule${reassigning === r.id ? ' reassigning' : st.state === 'broken' ? ' broken' : ''}" role="listitem" data-rule="${esc(r.id)}" tabindex="0">
        <div class="rb">
          <div class="rn"><span class="chip ${actChip}">${esc(act)}</span><b>${esc(name)}</b></div>
          <div class="rd">${esc(ruleDesc(r, st))}</div>
          ${state}
          <div class="rx">
            <div class="kv"><span>適用頁面</span>${pathRow}</div>
            <div class="kv"><span>建立時間</span><span>${esc(isoDate(r.createdAt))}</span></div>
            <button class="link mut" type="button" data-a="tech" aria-expanded="false">技術細節 ▸</button>
            <div class="tech" hidden>${esc(techText(r)).replace(/\n/g, '<br>')}</div>
          </div>
        </div>
        <button class="ghost" type="button" data-a="rule-del" aria-label="${esc('刪除規則：' + r.label)}" title="${esc('刪除規則：' + r.label)}">${ICON_DEL}</button>
      </div>`;
    }).join('');
    $('[data-a="clear"]').disabled = !ruleCount;
  }

  // ---- 清除全部規則的確認視窗（UI-11；設計稿 17） ----
  function openClear() {
    if (!ruleCount) return;
    confirmingClear = true;
    $('.dlg-t').textContent = `刪除 ${location.hostname || '這個網站'} 的 ${ruleCount} 條規則？`;
    $('[data-a="clear-confirm"]').textContent = `刪除 ${ruleCount} 條規則`;
    $('.dlg').hidden = false;
    $('[data-a="clear-cancel"]').focus();
  }
  /** 關閉確認視窗；refocus 為關閉後要取得焦點的按鈕 */
  function closeClear(refocus) {
    if (!confirmingClear) return;
    confirmingClear = false;
    $('.dlg').hidden = true;
    if (refocus) refocus.focus();
  }
  // 視窗開著時：Tab 只在兩個按鈕間循環，Esc 等同取消（只處理焦點在面板內的按鍵）
  root.addEventListener('keydown', (e) => {
    if (!confirmingClear) return;
    if (e.key === 'Escape') {
      e.preventDefault(); e.stopPropagation();
      closeClear($('[data-a="clear"]'));
      rstatus('已取消清除');
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const btns = [$('[data-a="clear-cancel"]'), $('[data-a="clear-confirm"]')];
      const i = btns.indexOf(root.activeElement);
      btns[(i + (e.shiftKey ? btns.length - 1 : 1)) % btns.length].focus();
    }
  });

  // ---- 分類列表的鍵盤操作（UI-09；設計稿 12） ----
  // 綁在 shadow root：焦點在頁面上時事件不經過這裡，頁面的按鍵完全不受影響
  root.addEventListener('focusin', (e) => {
    const r = e.target.matches && e.target.matches('.item > .r') ? e.target : null;
    if (r && r.parentElement.dataset.block !== focusByCat[catOf(r)]) { focusByCat[catOf(r)] = r.parentElement.dataset.block; syncRowTabs(); }
    // 快捷鍵提示列：只在鍵盤焦點（:focus-visible）位於分類列表時顯示，滑鼠點列表不顯示
    kbHint.hidden = !(listEl.contains(e.target) && e.target.matches(':focus-visible'));
  });
  root.addEventListener('focusout', (e) => { if (!e.relatedTarget || !listEl.contains(e.relatedTarget)) kbHint.hidden = true; });
  const KEY_OPS = { h: '.ops [data-a="hide"], .ops [data-a="show"]', s: '.ops [data-a="stretch"]', f: '.ops [data-a="focus"]' };
  root.addEventListener('keydown', (e) => {
    const active = root.activeElement;
    if (confirmingClear || !shield.hidden || !active || !listEl.contains(active)) return;
    const done = () => { e.preventDefault(); e.stopPropagation(); };
    const row = active.closest('.item') && active.closest('.item').querySelector(':scope > .r');
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    const plain = !e.ctrlKey && !e.altKey && !e.metaKey;
    if ((key === 'ArrowDown' || key === 'ArrowUp') && plain && row && !active.closest('.seg')) {
      // 上下鍵只移動焦點，不選取；到第一列或最後一列時停住
      const all = rows(), i = all.indexOf(row);
      focusRow(all[key === 'ArrowDown' ? Math.min(all.length - 1, i + 1) : Math.max(0, i - 1)]);
      done();
    } else if ((key === 'ArrowDown' || key === 'ArrowUp') && plain && active.matches('.glink')) {
      // 分組按鈕上：下鍵到該組第一列，上鍵到上一組最後一列（第一組時不動）
      const all = rows(), first = all.findIndex((r) => catOf(r) === active.dataset.cat);
      const to = key === 'ArrowDown' ? all[first] : all[first - 1];
      if (to) { focusRow(to); done(); }
    } else if ((key === 'Enter' || key === ' ') && plain && active === row) {
      select(blockById(row.parentElement.dataset.block), { toggle: false });
      done();
    } else if (KEY_OPS[key] && plain && !e.repeat) {
      // 等同按下展開項目的按鈕：作用範圍、停用狀態都與滑鼠操作相同；沒有展開項目或按鈕停用時不做事
      const open = listEl.querySelector('.item.open');
      const btn = open && open.querySelector(KEY_OPS[key]);
      if (btn && !btn.disabled) { act(btn.dataset.a, blockById(open.dataset.block)); done(); }
    } else if (key === 'z' && (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey) {
      if (undoStack.length) { undo(); done(); }
    }
  });

  const ruleById = (id) => rulesData.rules.find((r) => r.id === id) || null;

  async function deleteRule(id) {
    const r = ruleById(id);
    if (!r) return;
    ruleHoverEls = [];
    await commitRules((d) => { d.rules = d.rules.filter((x) => x.id !== id); }, `已刪除規則：${r.label}`);
  }

  async function setRulePath(id, path) {
    const r = ruleById(id);
    if (!r) return;
    await commitRules((d) => { const x = d.rules.find((y) => y.id === id); if (x) x.path = path; },
      path ? `「${r.label}」只套用在 ${path} 開頭的頁面` : `「${r.label}」套用到全站`);
  }

  async function togglePause() {
    const paused = !rulesData.paused;
    await commitRules((d) => { d.paused = paused; }, paused ? '已暫停自動套用，規則仍保留' : '已恢復自動套用');
  }

  async function clearRules() {
    if (!ruleCount) return;
    await DC.saveRules({ version: 2, paused: false, rules: [] });
    await reapplyWithStretch(async () => { if (window.__dcApply) window.__dcApply.clearEffects(); });
    const n = ruleCount;
    rulesData = { version: 2, paused: false, rules: [] };
    ruleCount = 0;
    ruleHoverEls = [];
    render();
    closeClear($('[data-a="rules-back"]'));
    rstatus(`已刪除 ${n} 條規則`, 'ok');
  }

  // ---- 重新指定（FR-21）：以框選在頁面上選新的目標 ----
  // 停在網站規則分頁（設計稿 16）：規則列顯示提示與「取消」，底列提示 Esc
  function startReassign(id) {
    reassigning = id;
    startPick({ quiet: true });
    renderRules();
    rstatus('按 Esc 取消重新指定');
  }
  function cancelReassign(msg) {
    endPick();
    reassigning = null;
    renderRules();
    rstatus(msg);
  }

  /** 框選到的元素對應的區塊：包含它的最小區塊，或它裡面唯一的區塊 */
  function blockAround(el) {
    const blocks = allBlocks();
    const outer = blocks.filter((b) => b.el === el || b.el.contains(el)).sort((a, b) => a.el.contains(b.el) ? 1 : -1);
    if (outer.length) return outer[0];
    const inner = blocks.filter((b) => el.contains(b.el) && !b.parentId);
    return inner.length === 1 ? inner[0] : null;
  }

  async function finishReassign(el) {
    const r = ruleById(reassigning);
    reassigning = null;
    if (!r || !el) { renderRules(); return; }
    const col = analysis && analysis.columns.find((c) => c.els.includes(el));
    let target;
    if (r.target.kind === 'column' && col) {
      target = DC.columnTarget(col, analysis);
      target.name = r.target.name; // 保留規則名稱
    } else {
      const b = blockAround(el);
      const tel = b ? b.el : el;
      target = { kind: 'block', name: DC.targetName(r.target), sel: DC.cssPath(tel), text: DC.fingerprint(tel) };
    }
    await commitRules((d) => { const x = d.rules.find((y) => y.id === r.id); if (x) x.target = target; }, `已重新指定「${r.label}」的目標`);
    const st = ruleState(ruleById(r.id));
    rstatus(st.state === 'ok' ? `已重新指定「${r.label}」的目標，規則生效中` : `已重新指定「${r.label}」，但本頁仍找不到目標`);
  }

  // ============ 框選 ============
  let drag = null;
  // 框選模式（UI-06）：十字游標、淡色遮罩、拖曳時即時矩形、狀態列提示 Esc；標題列的「框選」維持按下狀態
  function startPick({ quiet = false } = {}) {
    shield.hidden = false;
    pickBtn.setAttribute('aria-pressed', 'true');
    if (!quiet) status('在頁面上拖曳框出要加入的區域，按 Esc 取消', 'info');
  }
  function endPick() { shield.hidden = true; marquee.hidden = true; drag = null; pickBtn.removeAttribute('aria-pressed'); }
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
    if (reassigning) {
      if (el) finishReassign(el).catch((err) => { reassigning = null; renderRules(); rstatus('儲存失敗：' + err.message); });
      else cancelReassign('框選範圍內沒有找到內容');
      return;
    }
    if (el) addCustomBlock(el); else status('框選範圍內沒有找到內容');
  }, true);
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !shield.hidden) {
      endPick();
      if (reassigning) cancelReassign('已取消重新指定'); else status('已取消框選');
    }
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

  // 框選結果加入「次要內容」（FR-03）：命名與分析相同（標題文字 → 內容類型加數量 → 位置描述）
  let customN = 0;
  function addCustomBlock(el) {
    const existing = blockByEl(el);
    if (existing) { select(existing, { toggle: false }); status(`已選取${existing.name}`); return; }
    const { name, columnId, position } = window.DCAnalyze.nameCustom(el, analysis);
    const r = el.getBoundingClientRect();
    const b = {
      id: 'u' + (++customN), name, category: 'secondary',
      columnId, parentId: null, position, reason: '使用者框選',
      rect: { x: Math.round(r.left + scrollX), y: Math.round(r.top + scrollY), width: Math.round(r.width), height: Math.round(r.height) },
      hidden: false, el, custom: true,
    };
    customBlocks.push(b);
    selectedEl = el;
    scope = defaultScope(b);
    render();
    status(`已加入「${b.name}」到次要內容`, 'ok');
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
    // 收合時頁面上不留任何反白（UI-13）
    if (collapsed) {
      [hl.hover, hl.sel, hl.scope, hl.label, ...$('.hl-rules').children].forEach((x) => { x.style.display = 'none'; });
      requestAnimationFrame(loop);
      return;
    }
    place(hl.hover, hoverEl, 2);
    place(hl.sel, selectedEl, 4);
    const sr = place(hl.scope, scope && scope.kind === 'column' ? scope.el : null, 6);
    if (sr) {
      hl.label.textContent = `作用範圍：${scope.label}`;
      Object.assign(hl.label.style, { display: 'block', left: sr.left + 4 + 'px', top: Math.max(4, sr.bottom - 34) + 'px' });
    } else hl.label.style.display = 'none';
    // 滑鼠所指的規則：在頁面上標出它的所有目標（FR-19）
    const box = $('.hl-rules');
    while (box.children.length < ruleHoverEls.length) box.appendChild(document.createElement('div')).className = 'hl-rule';
    [...box.children].forEach((d, i) => {
      const el = ruleHoverEls[i];
      if (!el || !el.isConnected) { d.style.display = 'none'; return; }
      // 已隱藏的目標沒有位置可標（設計稿沒畫隱藏目標的標示，待補設計）
      const r = el.getBoundingClientRect();
      if (!r.width && !r.height) { d.style.display = 'none'; return; }
      Object.assign(d.style, { display: 'block', left: r.left - 3 + 'px', top: r.top - 3 + 'px', width: r.width + 6 + 'px', height: r.height + 6 + 'px' });
    });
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
    else if (a === 'eye') act(stateOf(b).hidden ? 'eye-show' : 'eye-hide', b);
    else if (a === 'hide' || a === 'show' || a === 'stretch' || a === 'focus' || a === 'measure') act(a, b);
    else if (a === 'scope-block' && b) { scope = blockScope(b); render(); }
    else if (a === 'scope-column' && b && colOf(b)) { scope = columnScope(colOf(b)); render(); }
    else if (a === 'batch') { if (batch(t.dataset.cat)) render(); }
    else if (a === 'vp-min' || a === 'vp-max') { screenMin = a === 'vp-min'; renderLayout(); }
    else if (a === 'pick') startPick();
    else if (a === 'reanalyze') runAnalysis(); // 空狀態的「重新分析」（UI-03）
    else if (a === 'close') toggle();
    else if (a === 'side') { panel.classList.toggle('left'); syncSide(); }
    else if (a === 'collapse') collapse();
    else if (a === 'expand') expand();
    else if (a === 'undo') undo();
    else if (a === 'reset') reset();
    else if (a === 'save' || a === 'prompt-save') saveRules().catch((err) => status('儲存失敗：' + err.message));
    else if (a === 'prompt-dismiss') { promptDismissed = true; renderPrompt(); status('這次的變更只用在這一次，不會存成規則'); }
    else if (a === 'clear') openClear();
    else if (a === 'clear-cancel') { closeClear($('[data-a="clear"]')); rstatus('已取消清除'); }
    else if (a === 'clear-confirm') clearRules().catch((err) => { closeClear($('[data-a="clear"]')); rstatus('清除失敗：' + err.message); });
    else if (a === 'rules-back') setTab('page');
    else if (a === 'reassign-cancel') cancelReassign('已取消重新指定');
    else if (a === 'pause') togglePause().catch((err) => rstatus('儲存失敗：' + err.message));
    else if (a === 'tech') {
      const open = t.getAttribute('aria-expanded') !== 'true';
      t.setAttribute('aria-expanded', String(open));
      t.textContent = open ? '技術細節 ▾' : '技術細節 ▸';
      t.nextElementSibling.hidden = !open;
    } else {
      const ruleEl = t.closest('[data-rule]');
      const id = ruleEl && ruleEl.dataset.rule;
      if (!id) return;
      const fail = (err) => rstatus('儲存失敗：' + err.message);
      if (a === 'rule-del') deleteRule(id).catch(fail);
      else if (a === 'path-limit') setRulePath(id, t.dataset.path).catch(fail);
      else if (a === 'path-all') setRulePath(id, null).catch(fail);
      else if (a === 'reassign') startReassign(id);
    }
  });

  // 滑鼠移到列表列或縮圖上：頁面出現「滑鼠所指」反白（AC-10）；移到規則上：標出規則的目標（FR-19）
  root.addEventListener('mouseover', (e) => {
    const t = e.target.closest('[data-block]');
    const b = t ? blockById(t.dataset.block) : null;
    hoverEl = b ? b.el : null;
    const ruleEl = e.target.closest('[data-rule]');
    const r = ruleEl ? ruleById(ruleEl.dataset.rule) : null;
    ruleHoverEls = r ? ruleState(r).els : [];
  });
  panel.addEventListener('mouseleave', () => { hoverEl = null; ruleHoverEls = []; });

  // ---- 縮圖提示框（FR-24；設計稿 18） ----
  const tipEl = $('.tip');
  function showTip(target) {
    tipEl.textContent = target.dataset.tip;
    tipEl.hidden = false;
    const r = target.getBoundingClientRect(), tw = tipEl.offsetWidth, th = tipEl.offsetHeight;
    const left = Math.max(4, Math.min(innerWidth - tw - 4, r.left + r.width / 2 - tw / 2));
    const top = r.top - th - 6 >= 4 ? r.top - th - 6 : r.bottom + 6;
    Object.assign(tipEl.style, { left: left + 'px', top: top + 'px' });
  }
  const hideTip = () => { tipEl.hidden = true; };
  root.addEventListener('mouseover', (e) => {
    const t = e.target.closest('[data-tip]');
    if (t) showTip(t); else hideTip();
  });
  panel.addEventListener('mouseleave', hideTip);
  // 縮圖格子的鍵盤操作（FR-24）：聚焦時顯示同一個提示框，Enter／空白鍵等同點擊
  root.addEventListener('focusin', (e) => { if (e.target.matches && e.target.matches('.tb[data-tip]')) showTip(e.target); });
  root.addEventListener('focusout', (e) => { if (e.target.matches && e.target.matches('.tb[data-tip]')) hideTip(); });
  root.addEventListener('keydown', (e) => {
    const c = root.activeElement;
    if (!c || !c.matches('.tb[data-block][role="button"]') || (e.key !== 'Enter' && e.key !== ' ') || e.ctrlKey || e.altKey || e.metaKey) return;
    e.preventDefault(); e.stopPropagation();
    select(blockById(c.dataset.block), { toggle: false });
  });

  // ---- 調整面板寬度（UI-10；設計稿 13）：320–600px，且不超過視窗寬減 24px；只保留到面板關閉 ----
  const PANEL_W = 400, MIN_W = 320, MAX_W = 600;
  const rz = $('.rz'), wtip = $('.wtip');
  const setPanelWidth = (w) => host.style.setProperty('--pw', w + 'px');
  const panelWidth = () => Math.round(panel.getBoundingClientRect().width);
  let resizing = null;
  rz.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    rz.setPointerCapture(e.pointerId);
    resizing = { x: e.clientX, w: panelWidth(), left: panel.classList.contains('left') };
    rz.classList.add('drag');
    resizeTo(resizing.w);
  });
  rz.addEventListener('pointermove', (e) => {
    if (!resizing) return;
    const dx = e.clientX - resizing.x;
    resizeTo(resizing.w + (resizing.left ? dx : -dx));
  });
  const endDrag = () => { if (!resizing) return; resizing = null; rz.classList.remove('drag'); wtip.hidden = true; };
  rz.addEventListener('pointerup', endDrag);
  rz.addEventListener('pointercancel', endDrag);
  function resizeTo(want) {
    const max = Math.min(MAX_W, innerWidth - 24);
    const w = Math.round(Math.max(Math.min(MIN_W, max), Math.min(max, want)));
    setPanelWidth(w);
    wtip.textContent = `寬 ${w}px` + (w <= MIN_W ? ' · 已到最小寬度' : w >= MAX_W ? ' · 已到最大寬度' : '');
    wtip.hidden = false;
  }

  // ---- 窄視窗收合（UI-10；設計稿 07、08） ----
  const NARROW_W = 900;
  const fab = $('.fab'), collapseBtn = $('[data-a="collapse"]');
  let collapsed = false;
  /** 面板在左側或右側時，握把、收合按鈕與直立按鈕跟著換邊 */
  function syncSide() {
    const left = panel.classList.contains('left');
    rz.classList.toggle('left', left);
    fab.classList.toggle('left', left);
    const label = left ? '收合到左側邊緣' : '收合到右側邊緣';
    collapseBtn.setAttribute('aria-label', label);
    collapseBtn.dataset.tip = label;
  }
  const syncNarrow = () => { collapseBtn.hidden = innerWidth >= NARROW_W; };
  window.addEventListener('resize', syncNarrow);
  syncNarrow();
  function collapse() {
    if (collapsed) return;
    // 框選中收合等同取消框選，狀態列不留下「按 Esc 取消」的提示
    if (reassigning) cancelReassign('已取消重新指定');
    else if (!shield.hidden) { endPick(); status('已取消框選'); }
    endDrag(); hideTip(); hoverEl = null; ruleHoverEls = [];
    collapsed = true;
    const n = allBlocks().filter((b) => stateOf(b).hidden).length;
    fab.querySelector('.n').textContent = String(n);
    fab.setAttribute('aria-label', `展開頁面整理面板，本頁已隱藏 ${n} 個區塊`);
    panel.hidden = true; rz.hidden = true; fab.hidden = false;
    fab.focus();
  }
  /** 恢復面板：寬度、選取與復原紀錄都還在；視窗變寬後仍維持收合，直到按下直立按鈕 */
  function expand() {
    if (!collapsed) return;
    collapsed = false;
    fab.hidden = true; panel.hidden = false; rz.hidden = false;
    (collapseBtn.hidden ? $('[data-a="close"]') : collapseBtn).focus();
  }

  function toggle() {
    const showing = host.style.display !== 'none';
    if (showing) {
      // 關閉後頁面上不留任何反白或遮罩（UI-13）
      host.style.display = 'none'; running = false; endPick(); hoverEl = null; ruleHoverEls = [];
      screenMin = false; // 畫面縮圖的最小化只保留到面板關閉（FR-24）
      reassigning = null; closeClear(null);
      rstatus(''); // 網站規則分頁的訊息（例如「按 Esc 取消重新指定」）不帶到下次開啟
      endDrag(); setPanelWidth(PANEL_W); // 調整後的寬度不保存，下次開啟回到 400px（UI-10）
      if (collapsed) expand(); // 收合中關閉，下次開啟回到展開的面板
    } else {
      host.style.display = ''; running = true; requestAnimationFrame(loop); runAnalysis(); loadRules();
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
      // el 可為陣列：模擬由多個元素組成的欄位
      setScope: (el, label) => {
        const els = Array.isArray(el) ? el : el ? [el] : [];
        scope = els.length ? { kind: 'column', el: els[0], els, label, column: null } : null;
        render();
      },
      getScope: () => (scope ? { kind: scope.kind, label: scope.label, el: scope.el } : null),
      undoStack,
      drafts: () => structuredClone(sessionDrafts()), // 本次的規則草稿（FR-17）
      getRules: () => structuredClone(rulesData),
      busy: () => analysisPending, // 分析尚未完成（UI-04）
      reanalyze: () => runAnalysis(),
      lastRun: () => ({ ms: lastRun.ms, busyShown: lastRun.busyShown }),
      panelWidth, // 目前面板寬度（UI-10）
      collapsed: () => collapsed, // 是否收合（UI-10）
    },
  };

  runAnalysis();
  loadRules();
})();

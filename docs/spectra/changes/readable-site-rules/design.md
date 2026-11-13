## Context

目前的網站規則（`site-rules` 規格）是 `chrome.storage.local` 中 `dc:<hostname>` 下的陣列 `[{ sel, action }]`，由 `apply.js` 以 `DC.applyRule` 套用，面板只能整批儲存與清除。ADR-007 決定改成三種目標（依類別、依欄位、依區塊）並以人類可讀方式呈現。

本變更依賴 `column-scoped-actions`（階段 3）先完成並 archive：儲存時的目標種類取決於該變更加入的作用範圍與組標題批次操作，依欄位的拉伸也使用該變更的 `DC.stretchColumn`。

`apply.js` 與經由 `chrome.scripting.executeScript` 注入的 `content.js` 執行在同一個 isolated world，可以透過共用的全域物件溝通，不需要訊息傳遞。

## Design Source

- 來源：claude.ai 設計稿「v2 分類列表」分頁，2026-11-10 匯出到 `docs/design/`（`03-site-rules.html`、`02-after-hide.html` 與同名 PNG）。
- 快取：`.spectra/design-cache/readable-site-rules/`（已加入 .gitignore，不 commit）。

| 項目 | 值（取自設計稿） |
| --- | --- |
| 分頁頂端 | 網域名稱、「套用到這個網域的所有頁面」、「自動套用」開關 |
| 生效統計 | 「3 在本頁生效」「1 本頁找不到目標」 |
| 規則列 | 動作標籤（「隱藏」「拉伸」）、名稱（「所有廣告」「右側欄」「正文欄」）、說明（「依類別 · 本頁符合 2 個區塊」「版面欄位 · 含熱門新聞、側欄廣告」「區塊 · 最後一次生效：2026-11-08」）、狀態（「生效中」「生效中 · 已在頁面上標出」） |
| 展開的規則 | 「適用頁面」全站／「改為只限 /news/」、「建立時間」、收合的「技術細節 ▸」 |
| 失效規則 | 紅底、「本頁找不到，網站可能改版」、「重新指定」 |
| 底部 | 「清除全部規則」（危險按鈕 `#B42318`）、「滑鼠移到規則上可在頁面標出」 |
| 儲存提示 | 「本次有 2 項變更：隱藏右側欄、拉伸正文欄」，按鈕「儲存為網站規則」「只用這次」 |

設計稿沒畫到、需要補設計的（先用最接近的現有樣式）：重新指定時的頁面選取流程、清除全部規則的 v2 確認視窗、沒有規則時的空狀態。

## Goals / Non-Goals

**Goals:**

- 三種目標的規則格式與 v0.1 規則遷移。
- 依目標種類的自動套用，符合 NFR-02 的時間目標。
- 依設計稿的網站規則分頁、失效標示與重新指定、儲存提示、面板內的清除確認。

**Non-Goals:**

- 規則跨裝置同步（`chrome.storage.sync`）與「使用者授權的網站才自動套用」：規格待決議題未勾選，維持現狀。
- 匯入／匯出規則、跨網域共用規則。
- 手動修改區塊類別（規格列為不包含）。

## Decisions

### 儲存格式 v2 與 v0.1 規則遷移

儲存值改為 `{ version: 2, paused: false, rules: [...] }`，規則形狀：

```js
{ id, action: 'hide'|'stretch'|'focus', label: '隱藏右側欄',
  target: { kind: 'category', category: 'ad' }
        | { kind: 'column', role: 'side', side: 'right', name: '右側欄', width: 300, sel }
        | { kind: 'block', name: '熱門新聞（3 則連結）', sel, text },
  path: null | '/news/', createdAt, lastAppliedAt }
```

讀到陣列（v0.1）時轉為依區塊規則（`name` 取「舊規則」加序號、`text` 留空）並寫回。遷移在 `lib.js` 的單一函式 `DC.loadRules()` 完成，`apply.js` 與面板都經由它讀取，避免兩處各自解析。

替代方案：保留舊格式並另開新鍵——兩份規則來源會讓「清除全部規則」與生效統計變複雜。

### 依欄位規則以角色、側邊與寬度辨識，選擇器為備援

套用依欄位規則時先分析頁面，找 `role` 與左右側相同、寬度差 10% 以內的欄位；找不到才用 `sel`。這讓網站小改版（class 名稱變動）時規則仍有效（ADR-007）。依欄位的「隱藏」同時拉伸正文欄，與階段 3 的操作一致。

### 依區塊規則以選擇器加文字指紋辨識

`text` 為區塊前 40 個非空白字元。選擇器找到元素且文字指紋相符（或指紋為空）才算生效；選擇器找不到或指紋不符則該規則在本頁「找不到目標」。

### 依類別規則在 content script 先分析再套用

manifest 的 content scripts 加入 `Readability.js`、`analyze.js`，只有當網站有依類別或依欄位規則時才在 `apply.js` 呼叫 `DCAnalyze.analyze()`，沒有規則的網站不增加任何成本。依欄位、依區塊規則先套用（目標 100ms），依類別規則在分析後套用（目標 300ms）。

替代方案：開面板時才套用依類別規則——不符合「下次造訪自動乾淨」的目標。

### 路徑限定以前綴比對

`path` 為空表示全站；否則 `location.pathname.startsWith(path)` 才套用。分頁上「改為只限 <目前路徑的第一段>」把 `path` 設為例如 `/news/`。

### 規則效果可完整撤除

`apply.js` 保存每條規則套用時取得的 `{ undo() }`，以 `window.__dcApply` 對面板提供 `{ reapply(), clearEffects(), status() }`。清除全部規則或暫停時呼叫 `clearEffects()`，頁面不需重新整理即恢復（AC-25 仍以重新整理驗證）。

### 儲存提示放在復原列上方

第一個可儲存的操作後出現，列出本次所有可儲存操作的名稱；按「只用這次」後本次開啟期間不再出現；儲存後消失。

## Implementation Contract

**行為**

- 儲存時依操作範圍產生三種規則；同目標同動作不重複；舊規則自動遷移。
- 未開面板時：依欄位、依區塊規則在 `load` 後 100ms 內生效，依類別規則 300ms 內生效；頁面變動後 400ms 重新套用；暫停時不套用。
- 網站規則分頁依設計稿呈現；滑鼠移到規則上在頁面以作用範圍反白標出目標；選擇器只在「技術細節」。
- 失效規則可「重新指定」：進入框選模式，選到的區塊或欄位取代原目標。
- 清除全部規則在面板內確認，確認文字寫明規則數。

**介面與資料**

- `DC.loadRules() → Promise<{ version: 2, paused, rules }>`、`DC.saveRules(data)`
- `DC.resolveTarget(rule, analysis) → Element[]`（找不到回傳空陣列）
- `window.__dcApply = { reapply(), clearEffects(), status() → [{ id, found, count }] }`

**失敗模式**

- 儲存區讀寫失敗：狀態列顯示「儲存失敗：<原因>」，不改變頁面。
- 分析失敗：依類別與依欄位規則當作找不到目標，依區塊規則照常套用。

**驗收**

- Playwright：AC-21、22、23、24、25、26、33、34，暫停自動套用、v0.1 規則遷移、取消清除。
- NFR-02：在 extension 模式量測 `load` 事件到規則生效的時間。
- `npm test` 全部通過；`/spectra-verify readable-site-rules` 無 Critical。

**範圍**

- 包含：`app/lib.js`、`app/apply.js`、`app/manifest.json`、`app/content.js`、`tests/`。
- 不包含：`app/analyze.js` 的偵測邏輯、跨裝置同步、權限模型。

## Risks / Trade-offs

- [依類別規則讓每個有規則的網站在載入時多做一次分析] → 只有網站有依類別或依欄位規則時才分析；以 T3 量測確認不超過 NFR-02 的 300ms，超過時改為 `requestIdleCallback` 並記錄。
- [依欄位規則的寬度比對在響應式版面（視窗寬度改變）會失準] → 寬度只作輔助條件，`role` 與側邊優先；比對失敗退回選擇器。
- [manifest 增加 content scripts 會在每個頁面載入 Readability（約 90KB）] → 腳本只定義函式，不執行分析；記錄在實作說明。
- [舊規則遷移後無法以舊版擴充功能讀取] → v1 不支援降版，於變更說明中標示 **BREAKING**。

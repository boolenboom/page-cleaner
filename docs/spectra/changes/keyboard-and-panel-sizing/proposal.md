## Why

規格要求只用鍵盤就能完成「選熱門新聞、隱藏右側欄、復原」，並要求面板寬度可調整、在窄視窗可收合，避免面板遮住內容。目前面板只能用滑鼠操作，寬度固定 400px。

## What Changes

- 焦點在列表時：上下鍵移動、`Enter` 選取並展開、`H` 隱藏、`S` 拉伸、`F` 只保留、`Ctrl/⌘+Z` 復原；焦點不在面板時不攔截頁面按鍵（UI-09）。
- 面板預設寬 400px，可拖曳左緣調整為 320–600px；視窗寬小於 900px 時面板可收合成邊緣小按鈕（UI-10）。

設計稿：v2 尚未有鍵盤焦點狀態與窄視窗收合的畫面（`docs/design/設計工作交接.md` 待設計第 1、6 項）。實作前需要使用者補設計稿；在那之前焦點樣式沿用瀏覽器預設外框，收合版面沿用 v1 樹狀圖分頁的「Collapsed」畫板。

## Non-Goals

- 自訂快捷鍵。
- 記住使用者調整後的面板寬度（跨頁面保存）。
- 觸控裝置的手勢操作。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `panel-shell`：新增鍵盤操作、面板寬度調整與窄視窗收合。

## Impact

- `app/content.js`：列表的焦點管理與按鍵處理、左緣拖曳調整寬度、收合按鈕。
- `tests/inject/panel.spec.js`：UI-09、UI-10 的測試。
- 依賴：需在 `column-scoped-actions` 之後實作（`H`、`S` 依作用範圍執行），並避免與 `marquee-and-panel-states` 同時修改面板。

## Why

規格要求面板支援淺色與深色模式，且文字與按鈕對比度符合 WCAG AA（NFR-10）。v0.1 面板有簡單的深色模式，但階段 2 依 v2 設計稿重寫後只剩淺色，深色模式的使用者會在深色網頁上看到刺眼的白色面板。

## What Changes

- 面板依系統的 `prefers-color-scheme` 切換淺色與深色配色，包含類別色、狀態標籤、按鈕、版面縮圖與頁面反白（NFR-10）。
- 兩種配色的文字與按鈕對比度符合 WCAG AA。

設計稿：v2 尚未有深色版（`docs/design/設計工作交接.md` 待設計第 5 項）。本變更依 CLAUDE.md 不自行設計配色，**實作前必須先由使用者在 claude.ai 補深色設計稿並匯出到 `docs/design/`**。

## Non-Goals

- 面板內手動切換深淺色的開關。
- 改變頁面本身的配色。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `panel-shell`：新增淺色與深色模式及對比度要求。

## Impact

- `app/content.js`：面板樣式改用顏色變數，並加入深色配色。
- `tests/inject/panel.spec.js`：以 `colorScheme: 'dark'` 模擬深色模式，檢查配色與對比度。

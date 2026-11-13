## 1. 準備

- [ ] 1.1 取得深色設計稿：請使用者在 claude.ai 補 v2 深色版畫面並匯出到 `docs/design/`，不得自行設計配色。驗收：`docs/design/` 中存在深色版畫面與色票。

## 2. 實作

- [ ] 2.1 實作 Light and dark mode (NFR-10)：面板樣式全部改用顏色變數，依 `prefers-color-scheme` 切換淺色與深色配色，涵蓋類別色、狀態標籤、按鈕、版面縮圖與頁面反白。驗收：Playwright 測試「NFR-10 深色模式下面板使用深色配色」「NFR-10 淺色模式維持設計稿配色」。[after: 1.1]
- [ ] 2.2 檢查兩種配色的對比度：計算面板內每段文字與按鈕文字對背景的對比度，皆 ≥ 4.5:1。驗收：Playwright 測試「NFR-10 兩種配色的文字對比度符合 WCAG AA」。[after: 2.1]

## 3. 收尾

- [ ] 3.1 跑 `npm test` 全部通過，並跑 `spectra validate dark-mode`。驗收：兩個指令都成功。[after: 2.2]

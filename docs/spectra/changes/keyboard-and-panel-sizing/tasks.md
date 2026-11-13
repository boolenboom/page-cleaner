## 1. 準備

- [ ] 1.1 確認 `docs/design/` 已有 v2 版的鍵盤焦點狀態與窄視窗收合設計稿；沒有的話請使用者補，或同意先沿用瀏覽器預設焦點外框與 v1「Collapsed」畫板。驗收：設計稿存在或使用者確認。

## 2. 鍵盤

- [ ] 2.1 實作 Keyboard operation (UI-09)：列表項目可聚焦，上下鍵移動、`Enter` 選取展開、`H`／`S`／`F` 依作用範圍執行、`Ctrl/⌘+Z` 復原；焦點不在面板時不攔截按鍵。驗收：Playwright 測試「UI-09 只用鍵盤選熱門新聞、隱藏右側欄、復原」「UI-09 焦點在頁面輸入框時不攔截按鍵」。[after: 1.1]

## 3. 尺寸與收合

- [ ] 3.1 實作 Panel size and collapse (UI-10)：拖曳內側邊緣調整寬度並限制在 320–600px；視窗寬小於 900px 時可收合成邊緣小按鈕並可還原。驗收：Playwright 測試「UI-10 拖曳到極限值被限制在 320 與 600px」「UI-10 視窗 800px 時收合與還原」。[after: 1.1]

## 4. 收尾

- [ ] 4.1 跑 `npm test` 全部通過，並跑 `spectra validate keyboard-and-panel-sizing`。驗收：兩個指令都成功。[after: 2.1, 3.1]

## 1. 準備

- [ ] 1.1 確認 `docs/design/` 已有 v2 版的空狀態、分析中與框選流程設計稿；沒有的話停下來請使用者從 claude.ai 補設計稿並匯出。驗收：`docs/design/` 中存在對應畫面，或使用者同意先沿用 v1 樹狀圖分頁的版面。

## 2. 框選

- [ ] 2.1 `app/analyze.js` 對外提供單一元素的命名函式，Marquee adds a custom block (FR-03) 的框選結果與自動分析使用相同命名順序。驗收：Playwright 測試「AC-04 框住作者列後次要內容多一個區塊，名稱取自標題或位置描述」。[after: 1.1]
- [ ] 2.2 框選模式呈現十字游標、淡色遮罩、拖曳時即時矩形與狀態列的 `Esc` 提示，`Esc` 離開並顯示「已取消框選」。驗收：Playwright 測試「AC-05 框選模式中按 Esc 遮罩消失、列表不變」，並手動確認四項呈現（UI-06）。[after: 1.1]

## 3. 列表狀態

- [ ] 3.1 實作 Empty state (UI-03)：分析找不到區塊時列表區說明原因並提供進入框選的按鈕。驗收：Playwright 測試「UI-03 空白頁面顯示空狀態並可進入框選」。[after: 1.1]
- [ ] 3.2 實作 Analysing state (UI-04)：分析超過 300ms 才顯示「分析中」，完成後自動替換。驗收：Playwright 測試「UI-04 T3 顯示分析中後出現列表」「UI-04 T1 不顯示分析中」。[after: 1.1]

## 4. 收尾

- [ ] 4.1 跑 `npm test` 全部通過，並跑 `spectra validate marquee-and-panel-states`。驗收：兩個指令都成功。[after: 2.1, 2.2, 3.1, 3.2]

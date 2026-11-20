## 1. 測試頁

- [x] 1.1 新增 T11 測試頁 `tests/pages/t11-stats.html`（仿 iconoir，不連外網）：黏住的頁首、主視覺、正文段落從主視覺延續到四張數字卡片、黏住的搜尋列、圖示格線左欄與黏住的右側欄（含多個區塊）、頁尾。驗收：修正前以 `window.DCAnalyze.analyze()` 確認重現問題 1（沒有 role 為 main 的欄位）與問題 3（右側欄每個區塊各一個畫面項目）。
- [x] 1.2 新增 T12 測試頁 `tests/pages/t12-cards.html`：沒有正文，四張並排數字卡片，每張為 52px 數字加 14px 說明、沒有標題元素。驗收：修正前確認每張卡片被切成兩個「…的區塊」（問題 2）。

## 2. 分析修正

- [x] 2.1 [after: 1.1] Main content narrowed to one section (FR-05, FR-09)：實作「正文跨多個段落時收斂到文字最多的段」與「正文元素內的並排容器不切欄位」，T11 有「主欄」、正文組 1 個區塊、版面名稱「單欄文章頁」，主視覺仍為 1 個區塊。驗收：Playwright `AC-40 T11 正文跨主視覺與數字卡片時仍有主欄`。
- [x] 2.2 [after: 1.2] Large text opening a card names the block (FR-06)：實作「視覺標題：大字開頭的元素視同以標題開頭」，T12 每張卡片 1 個區塊，名稱為卡片大字。驗收：Playwright `AC-41 T12 大字數字卡片各為 1 個區塊並以大字命名`。
- [x] 2.3 [after: 2.1] One screen entry per sticky element (FR-24)：實作「畫面位置以最外層黏住元素為單位」，`viewport.items[]` 新增 `blockIds`；T11 共 3 個畫面項目，右側欄項目含該欄全部區塊。驗收：Playwright `AC-42 T11 黏住的右側欄在畫面位置只算 1 項`；T1 的 `FR-24 T1 頁首選單為黏住元素且仍屬頁首欄位` 補上 `blockIds` 後通過。

## 3. 面板

- [x] 3.1 [after: 2.3] Sticky elements counted once in the screen thumbnail (FR-24)：實作「面板依 blockIds 判斷黏住」，畫面縮圖每個黏住元素一格、多區塊時提示「<欄位名稱>（N 個區塊）」，黏住元素裡每個區塊在列表都有圖釘。驗收：Playwright `AC-42 T11 畫面縮圖中黏住的右側欄只有一格`。

## 4. 文件與收尾

- [x] 4.1 [after: 3.1] 規格文件 `docs/頁面整理工具 v1 規格文件.md`：AC 表新增 AC-40～42、測試頁清單新增 T11、T12、W11 備註更新為本變更；`CLAUDE.md` 與 `docs/spectra/config.yaml` 的測試頁說明加上 T11、T12。驗收：內容檢查，AC-40～42 的「需求」欄註明 `iconoir-analysis-fixes`，功能表 FR-05、FR-06、FR-09、FR-24 的「規格／變更」欄列出本變更。
- [x] 4.2 [after: 4.1] 在 iconoir.com 重跑重現腳本（Playwright 注入分析腳本，1440×900）。驗收：手動確認有「主欄」、數字卡片以大字命名、右側欄只有 1 個畫面項目，結果記入本變更 `design.md` 的實作說明。
- [x] 4.3 [after: 4.2] 執行 `npm test` 全部通過，`spectra validate iconoir-analysis-fixes` 通過。

## 5. verify 後續

- [x] 5.1 Main content narrowed to one section (FR-05, FR-09) 的例外：收斂失敗時視為沒有明確正文，新增 T13 測試頁 `tests/pages/t13-link-paras.html`。驗收：Playwright `FR-09 T13 正文段落都是連結時無法收斂，視為沒有明確正文`、`FR-09 T13 正文無法收斂時狀態列寫出未找到明確正文`。
- [x] 5.2 Large text opening a card names the block (FR-06)：規格補上實作的三個條件（後面還有子元素、不含標題元素、不是圖片等單一元素），並在 T12 加 30 字大字的通知框測截斷。驗收：Playwright `FR-06 T12 超過 24 字的大字開頭以前 24 字加「…」命名`。
- [x] 5.3 Sticky elements counted once in the screen thumbnail (FR-24)：T11 面板測試選取「授權」確認欄位說明含「捲動後黏在畫面頂端」。驗收：Playwright `AC-42 T11 畫面縮圖中黏住的右側欄只有一格`。
- [x] 5.4 [after: 5.1, 5.2, 5.3] 執行 `npm test` 全部通過，`spectra validate iconoir-analysis-fixes` 通過。

## 6. review 後續

- [x] 6.1 Sticky elements counted once in the screen thumbnail (FR-24)：多區塊合成的一格只有在全部區塊都隱藏時才畫成已隱藏。驗收：Playwright `FR-24 T11 黏住欄位的格子在欄內區塊全部隱藏時才畫成已隱藏`（修正前失敗、修正後通過）。
- [x] 6.2 [after: 6.1] `narrowMain` 的重複掃描記入 `design.md` 的「之後的效能工作」，本變更不處理。驗收：內容檢查。
- [x] 6.3 [after: 6.2] Main content narrowed to one section (FR-05, FR-09)：匯出的 `findMain` 改為回傳收斂後的正文元素，與 `analyze().main` 相同。驗收：Playwright `FR-09 findMain 回傳收斂後的正文元素，與分析結果一致`。
- [x] 6.4 [after: 6.3] 執行 `npm test` 全部通過，`spectra validate iconoir-analysis-fixes` 通過。

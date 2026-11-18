## Why

目前的分析假設整頁只有一組並排欄位：在整頁找面積最大的左右並排區域當成主欄與側欄，其他內容全部歸入頁首或頁尾，縮圖再把頁首、頁尾的區塊一律左右排開。落地頁（例如 iconoir.com）由多段全寬區塊上下堆疊，結果被判成「雙欄文章頁」，導覽列、主視覺、數字卡片都擠進頁首橫條；主視覺本身也被拆成好幾個區塊；固定在畫面上的元素則完全不出現在縮圖。v1 要能整理非文章頁，網站規則（`readable-site-rules`）也要依欄位辨識目標，所以要先把版面模型改對。

## What Changes

- 版面改為「由上而下的多段」：每段有一個或多個並排欄位；只有含正文的那一段分主欄與側欄，其他段的欄位以「第 N 段 · 左欄／中欄／右欄」命名（超過三欄為「第 N 段 · 第 K 欄」），單欄的段為「第 N 段」。頁首、頁尾是第一段與最後一段，由地標判斷，不再收容並排區域以外的所有內容（FR-05）。
- T1、T2 等文章頁的欄位名稱、寬度、數量與區塊數維持現有驗收條件（AC-06～09）。
- 主視覺（頁面上方含大標題加說明或按鈕的區塊）整塊視為一個區塊，以標題命名，位置描述為「第 N 段 · 主視覺」，主視覺內的並排內容不切成欄位（FR-06）。
- 整頁縮圖改為多段由上而下排列，每段內的區塊依實際位置排：同一欄上下堆疊、並排的欄位左右排（FR-24）。
- 新增「畫面縮圖」：依瀏覽器視窗比例畫出固定在畫面上的元素；捲動後才黏住的元素（sticky）兩個縮圖都畫並加圖釘，縮圖下方一行圖例；畫面縮圖可最小化成「畫面 N」按鈕；沒有固定或黏住的元素時不顯示（FR-24）。
- 列表中黏住的區塊在位置描述前加圖釘；固定元素的位置描述為「畫面右下角 · 固定」這類寫法（暫定）（FR-08、FR-24）。
- **BREAKING**（使用者看得到）：沒有區塊的分組不再顯示，包括沒有正文時的「正文」組；未找到正文改由狀態列告知。AC-12 改寫（FR-08）。
- **BREAKING**（使用者看得到）：「拉伸」只在選取正文段（主欄、側欄）的區塊時可按；頁首、頁尾與編號段的區塊停用（FR-13）。
- 作用範圍與影響預覽支援非正文段的欄位：「隱藏第 N 段 · 左欄」；單欄的段預覽「隱藏後下方內容上移」，多欄的段預覽「隱藏後同一段的其他欄位可能重新排列」，不承諾寬度；黏住區塊的欄位說明加「捲動後黏在畫面頂端」（FR-22、FR-23）。
- 新增 T10 落地頁測試頁（結構與內容同設計稿 09「範例圖示」、不連外網）與驗收條件 AC-35～AC-39。
- 新增 ADR-009（提議中）：版面以分段為單位，修改 ADR-006「整頁一組欄位」的前提。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `page-analysis`: Layout column detection (FR-05) 改為分段與每段欄位；Block segmentation and naming (FR-06) 加入主視覺不拆開；新增固定與黏住元素的畫面位置輸出與位置描述。
- `page-overview`: Layout thumbnail (FR-24) 改為多段整頁縮圖並新增畫面縮圖；Category list (FR-08) 不顯示空組、黏住區塊加圖釘。
- `page-actions`: Stretch (FR-13) 限定正文段可按；Operation scope (FR-22) 與 Impact preview (FR-23) 支援非正文段的欄位與黏住區塊。

## Impact

- 規格編號：FR-05、FR-06、FR-08、FR-13、FR-22、FR-23、FR-24；修改 AC-12；新增 AC-35～AC-39；相關 ADR：ADR-005、ADR-006（前提修改）、新增 ADR-009。
- 程式：app/analyze.js（分段、主視覺、畫面位置、位置描述）、app/content.js（縮圖、列表分組、作用範圍名稱、預覽、拉伸按鈕狀態）。app/lib.js 的拉伸邏輯不變。
- 測試：tests/pages/t10-landing.html（新增）、tests/inject/analysis.spec.js、tests/inject/panel.spec.js；既有 T1～T9 測試除 AC-12 與縮圖排法外照常通過。
- 文件：docs/adr/0009-page-sections.md（新增）、docs/adr/README.md、docs/頁面整理工具 v1 規格文件.md（AC 表、測試清單、需求索引）。
- 與其他變更：`readable-site-rules` 的依欄位規則要再加上「第幾段」辨識，應排在本變更之後；本變更完成後以 `/spectra-ingest readable-site-rules` 更新該變更的 design。
- 設計稿：docs/design/09-landing-scope.png（落地頁、非正文段欄位）、docs/design/10-sticky-select.png（選取黏住的頁首）、docs/design/11-thumbnail-spec.png（縮圖元件規格），以及更新後的 docs/design/01-select-scope.png、docs/design/02-after-hide.png；說明見 docs/design/README.md 第 1、2、9～11 節。固定元素的位置描述寫法在設計稿中標為暫定。

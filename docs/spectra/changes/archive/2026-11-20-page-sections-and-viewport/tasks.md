## 1. 測試頁與架構決策

- [x] 1.1 新增 `tests/pages/t10-landing.html`（T10 落地頁，不連外網），結構、文字與尺寸照設計稿 `docs/design/html/09-landing-scope.html` 的「範例圖示」頁，但以真實的 flex／grid 排版取代設計稿的絕對定位：黏住的頁首（「範例圖示」加 5 個連結）；主視覺（格線裝飾背景在前，`h1`「一千多個免費圖示，任你使用」、說明、三個按鈕，右側 12 格圖示）；三張 373px 寬、間距 40px 的數字卡片（「100% 免費」「1,500+ 個圖示」「每週更新」）；單欄說明段「在任何專案中使用」；左側 48 個圖示格線加右側「最近更新」6 則連結的並排段；頁尾；右下角固定的「線上客服」按鈕（160×64）與底部固定的「Cookie 通知」橫幅。正文文字不足以讓 Readability 判定正文。驗收：`npm run serve` 開啟 `/t10-landing.html`，與 `docs/design/09-landing-scope.png` 的頁面部分目視一致，固定元素停在畫面上。
- [x] 1.2 新增 `docs/adr/0009-page-sections.md`（狀態「提議中」，由 `docs/adr/template.md` 複製）記錄「版面以分段為單位，欄位掛在段落底下」與它對 ADR-006 前提的修改，並更新 `docs/adr/README.md` 索引。驗收：內容審閱，索引表有 ADR-009 一列且連結可開啟。

## 2. 分析：分段、主視覺與畫面位置（app/analyze.js）

- [x] 2.1 依 design「段落的找法：先找堆疊容器，再有條件地展開」與「版面以分段為單位，欄位掛在段落底下」改寫欄位偵測，輸出 `sections` 與每個欄位的 `sectionId`，`columns` 維持由上而下、同段由左而右的扁平順序，滿足 Layout column detection (FR-05)。驗收：Playwright 測試「AC-35 T10 分成 6 段 9 欄 11 個區塊，沒有主欄與側欄，版面為 6 段頁面」，以及既有的「AC-07」「AC-08」與 T1 欄位角色、寬度、釋出寬度的測試照常通過（T1 為 3 段）。[after: 1.1]
- [x] 2.2 依 design「正文段沿用現有欄位名稱，其他段以位置命名」實作欄位名稱、角色（main／side／header／footer／section）與 `layoutName`（無正文時「N 段頁面」），不再產生「上方區域」「下方區域」與 band 種類。驗收：Playwright 測試「FR-05 T10 欄位名稱依段落位置」（比對 page-analysis 規格的 T10 段落範例表），「FR-06 區塊名稱依設計稿」的 T1 位置描述照常通過。[after: 2.1]
- [x] 2.3 依 design「主視覺以內容特徵判定為不可再切的單位」在區塊切分加入主視覺判定，主視覺段不切成欄位，位置描述「第 N 段 · 主視覺」，滿足 Block segmentation and naming (FR-06)。驗收：Playwright 測試「AC-36 T10 主視覺為 1 個區塊，名稱為一千多個免費圖示，任你使用」「FR-06 T10 區塊名稱、類別與位置描述」（比對 page-analysis 規格的 T10 區塊範例表），以及「AC-09」T1 區塊名稱與 T3 的「2500 個項目」照常通過。[after: 2.2]
- [x] 2.4 依 design「黏住元素同時屬於頁面與畫面」輸出 `viewport`（視窗大小與固定、黏住區塊的畫面位置）與固定區塊的位置描述「畫面<區域> · 固定」，滿足 Screen positions of fixed and sticky elements (FR-24)。驗收：Playwright 測試「FR-24 T10 畫面位置：黏住的頁首在 y 0、線上客服在畫面右下角、Cookie 通知在畫面底部」「FR-24 T1 頁首選單為黏住元素且仍屬頁首欄位」。[after: 2.1]

## 3. 面板：縮圖、列表與操作（app/content.js）

- [x] 3.1 依 design「縮圖以段落為列、區塊依實際位置排」改寫整頁縮圖：標題「整頁」、每段一列（列高 × 0.1、最少 14px、總高超過 160px 時捲動並加底部漸層），段內欄位左右排、欄內區塊上下堆疊，頁首頁尾同規則，固定區塊不畫，黏住區塊名稱後加圖釘，已拉伸主欄加點線框，數值依 design 的 Design Source 表，滿足 Layout thumbnail (FR-24)。`tests/inject/panel.spec.js` 中以 `.band.top`、`.band.bottom`、`.trow` 斷言縮圖的測試改為依段落斷言。驗收：Playwright 測試「AC-37 T10 整頁縮圖由上而下 6 段，第 3 段三欄並排且可捲動」「FR-24 T1 縮圖」（首段「頁首」加圖釘、末段「頁尾」）與「AC-31」照常通過；以 `docs/design/11-thumbnail-spec.png` 目視對照。[after: 2.2]
- [x] 3.2 新增畫面縮圖：有固定或黏住區塊時，在整頁縮圖右側以 72px 寬、視窗比例畫出各區塊，黏住區塊加圖釘徽章並兩個縮圖都畫，點任一邊選取同一列且兩邊都框出；「−」最小化成「畫面 N」按鈕、面板開著期間保留；有黏住區塊時顯示圖例；沒有時兩者都不顯示，依 design「畫面縮圖可最小化，狀態只保留到面板關閉」，滿足 Layout thumbnail (FR-24)。驗收：Playwright 測試「AC-38 T10 畫面縮圖顯示黏住頁首、線上客服與 Cookie 通知，點任一邊選取同一列」「FR-24 最小化畫面縮圖後保持最小化並可還原」「FR-24 T2 沒有固定元素時不顯示畫面縮圖與圖例」；以 `docs/design/10-sticky-select.png` 目視對照。[after: 2.4, 3.1]
- [x] 3.3 依 design「列表只顯示有區塊的分組」修改 Category list (FR-08)：略過沒有區塊的分組，黏住區塊的位置描述前加圖釘、固定區塊不加。驗收：Playwright 測試「AC-12 T5 不顯示正文組，狀態列寫出未找到明確正文」（改寫 `tests/inject/panel.spec.js` 現有的 AC-12 測試）「FR-08 T10 只顯示次要內容 9 與導覽 2，頁首選單有圖釘」，T1 分組數量照常通過。[after: 2.4]
- [x] 3.4 依 design「拉伸只在正文段可按」修改 Stretch (FR-13) 的按鈕狀態，並讓非正文段欄位成為作用範圍：「整個第 N 段 · 位置」、主要按鈕「隱藏<欄位名稱>」、隱藏時不拉伸；欄位說明為黏住區塊加「捲動後黏在畫面頂端」；預覽依段落欄數顯示「隱藏後下方內容上移」或「隱藏後同一段的其他欄位可能重新排列」並用灰色樣式，滿足 Operation scope (FR-22) 與 Impact preview (FR-23)。驗收：Playwright 測試「AC-39 T10 選取 100% 免費預設整個第 3 段 · 左欄，拉伸停用，隱藏後不拉伸」「FR-13 T1 選頁首選單與頁尾時拉伸停用」「FR-23 T10 編號段的預覽不承諾寬度」「FR-23 T10 黏住頁首的欄位說明與預覽」，既有「AC-29」「AC-30」與 T9 拉伸說明的測試照常通過。[after: 2.3]

## 4. 文件與收尾

- [x] 4.1 規格文件 `docs/頁面整理工具 v1 規格文件.md`：驗收條件表新增 AC-35～AC-39、改寫 AC-12（不顯示正文組、狀態列告知），自動測試頁表新增 T10，真實網站手動測試加入 iconoir.com（確認不再是「雙欄文章頁」、主視覺為 1 個區塊、頁首在畫面縮圖頂端），需求索引 FR-05、FR-06、FR-08、FR-13、FR-22～FR-24 的「規格／變更」欄加上本變更；CLAUDE.md 與 `docs/spectra/config.yaml` 的測試頁說明加上 T10。驗收：內容審閱。
- [x] 4.2 在本變更的 design.md 補「實作說明」：實際採用的門檻常數、與設計稿 09～11 的目視對照結果與差異。驗收：內容審閱。[after: 3.1, 3.2, 3.3, 3.4]
- [x] 4.3 手動在 iconoir.com 開啟面板，確認版面不是「雙欄文章頁」、主視覺為 1 個區塊、黏住的導覽列出現在畫面縮圖頂端；結果記入 design.md 實作說明。驗收：手動檢查結果記錄。[after: 3.2, 2.3]
- [x] 4.4 跑 `npm test` 全部通過，並跑 `spectra validate page-sections-and-viewport`。驗收：兩個指令都成功。[after: 4.1, 4.2, 4.3]

## 5. 驗證後修正（/spectra-verify 2026-11-20）

- [x] 5.1 補測試斷言：AC-08 檢查 T2 三欄在同一段，T1 分組測試檢查「頁首選單（4 個連結）」的圖釘與位置描述；`viewport.items` 的說明補上 `blockIds`。驗收：Playwright 測試「AC-08 T2 三欄 grid」「FR-08、AC-11、AC-13、AC-14 依類別分組」通過。
- [x] 5.2 關閉面板時重設畫面縮圖的最小化，滿足 Layout thumbnail (FR-24)。驗收：Playwright 測試「FR-24 關閉面板後畫面縮圖的最小化重設」。
- [x] 5.3 Layout thumbnail (FR-24) 寫明單欄段落整個隱藏時保持整列寬、加斜線與刪除線，多欄段落的欄位才縮成窄條。驗收：Playwright 測試「FR-24 單欄段落整個隱藏時保持整列寬、加斜線與刪除線；多欄段落的欄位縮成窄條」。
- [x] 5.4 Screen positions of fixed and sticky elements (FR-24) 改為引用「One screen entry per sticky element」，與已封存的 `iconoir-analysis-fixes` 一致。驗收：`spectra validate page-sections-and-viewport` 通過，內容審閱。
- [x] 5.5 跑 `npm test` 全部通過。驗收：指令成功。[after: 5.1, 5.2, 5.3, 5.4]

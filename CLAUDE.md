<!-- SPECTRA:START v1.3.0 -->

# Spectra Instructions

This project uses Spectra for Spec-Driven Development(SDD). Specs live in `docs/spectra/specs/`, change proposals in `docs/spectra/changes/`.

## Skills

Each `/spectra-*` skill carries its own trigger description; these are the groups:

- Shape and plan → `/spectra-discuss`, `/spectra-propose`
- Continue tasks for an identified change → `/spectra-apply`
- Update requirements or plans for an identified change → `/spectra-ingest`
- Quality gate → `/spectra-verify`, `/spectra-review`, `/spectra-analyze`, `/spectra-audit`, `/spectra-drift`, `/spectra-debug`
- Finish → `/spectra-archive`, `/spectra-commit`

Explicit skill invocation takes precedence. Apply existing authorization within its unchanged scope.

## Workflow

discuss? → propose → apply ⇄ ingest → verify / review → archive

- `discuss` is optional — skip if requirements are clear
- Requirements change mid-work? Plan mode → `ingest` → resume `apply`

## Parked Changes

Changes can be parked（暫存）— temporarily moved out of `docs/spectra/changes/`. Parked changes won't appear in `spectra list` but can be found with `spectra list --parked`. To restore: `spectra unpark <name>`. The `/spectra-apply` and `/spectra-ingest` skills disclose parking and restore when the named operation is already explicitly requested; respect a known refusal, otherwise ask for missing authorization.

<!-- SPECTRA:END -->

# page-cleaner（頁面整理工具）

Chrome 擴充功能（Manifest V3）：分析網頁，把區塊分成正文、次要內容、導覽、廣告，讓使用者隱藏雜訊、把空間讓給正文，並把整理結果存成網站規則自動套用。目前是 v0.1 原型，正在依 v2 設計改寫成 v1。

## 開始任何工作前

1. 需求以 Spectra 規格為準：`docs/spectra/specs/` 的六份規格（panel-shell、page-analysis、page-overview、page-actions、site-rules、privacy-safety）描述已實作的行為；尚未實作的工作是 `docs/spectra/changes/` 下的 Spectra 變更，用 `spectra list` 查看（暫存的變更存在 `.git/spectra-app/`，不會進版本控制，所以規劃好的變更不暫存，直接 commit）。
2. 讀 `docs/頁面整理工具 v1 規格文件.md`：產品背景、範圍、使用情境、需求編號索引（FR／UI／NFR／AC）、真實網站手動測試與待決議題。與 Spectra 規格不一致時以 Spectra 為準。
3. 讀 `docs/adr/README.md` 與相關 ADR。ADR-005～007 是這次改版的核心：分類列表取代 DOM 樹狀圖、操作預設作用在版面欄位、規則以人類可讀方式呈現。`docs/實作計畫.md` 只保留階段 0～2 的歷史紀錄與階段對照。
4. 介面照 `docs/design/` 的截圖與說明實作；`docs/design/html/` 可用瀏覽器直接開啟，看實際版面與顏色。設計稿由 claude.ai 製作後匯出到這裡，不要自行修改 `docs/design/` 或改變設計方向；設計稿沒畫到的狀態，先用最接近的現有樣式實作，並在說明中列出，由使用者補設計。

## 專案結構

| 路徑 | 內容 |
| --- | --- |
| `app/` | 擴充功能本體（直接以「載入未封裝項目」載入此資料夾，無建置步驟） |
| `app/manifest.json` | MV3 設定；`lib.js`、`apply.js` 以 content script 在每頁自動執行 |
| `app/background.js` | 按工具列圖示或 `Alt+Shift+D` 時注入 `lib.js`、`Readability.js`、`analyze.js`、`content.js`（測試的 fixture 直接讀這份清單） |
| `app/lib.js` | 隱藏、拉伸、只保留、選擇器、規則套用（`window.DC`），與 `apply.js` 共用 |
| `app/apply.js` | 頁面載入時套用網站規則，並以 MutationObserver 重新套用 |
| `app/analyze.js` | 分析核心（`window.DCAnalyze`）：版面欄位、區塊切分與命名、分類；與介面無關，輸出格式見實作計畫階段 1 |
| `app/content.js` | 面板介面（Shadow DOM）：分頁、版面縮圖、分類列表、頁面反白、框選、操作與復原；`window.__dcUI._debug` 供測試使用 |
| `app/Readability.js` | Mozilla Readability 0.6.0，第三方程式碼，**不要修改** |
| `tests/` | T1–T7 測試頁（`pages/`）與 Playwright 測試，見下方「測試」 |
| `docs/spectra/` | Spectra：`specs/` 為現行規格、`changes/` 為進行中的變更、`config.yaml` 為專案背景與撰寫規則 |
| `docs/` | 規格文件（產品概覽與需求索引）、ADR、設計稿、實作計畫（歷史）、研究筆記（Obsidian vault，使用 `[[wikilink]]`） |
| `plan/` | 早期腦力激盪（Obsidian canvas） |
| `resuorces/` | 參考論文 PDF |

## 工作規則

- 每次改動對應到規格的編號：commit 訊息與說明寫出處理的 FR／UI／AC，例如 `feat: 版面欄位偵測 (FR-05, AC-07)`。
- 新功能從 Spectra 變更開始：`/spectra-propose`（或已規劃好的變更 `/spectra-apply <名稱>`）→ 實作 → `/spectra-verify`、`/spectra-review` → `/spectra-archive`。對照驗收條件實際跑過、`npm test` 通過，才算完成；archive 會把變更的規格併入 `docs/spectra/specs/`。規格文件的需求索引表「規格／變更」欄同步更新。
- 遇到規格沒寫到、或需要偏離規格／ADR 的地方：小事自行決定並寫進變更的 `design.md` 與說明；影響架構或使用者看得到的行為，先停下來問，或新增一筆狀態為「提議中」的 ADR（複製 `docs/adr/template.md`，編號接續，更新 `docs/adr/README.md` 索引）。實作中需求改變時用 `/spectra-ingest` 更新變更。
- 規格的待決議題：已勾選的兩項依 ADR-006、ADR-007 現行寫法實作；未勾選的不要自行決定，用最保守的做法並在說明中標出。
- 不移除頁面節點，一律以屬性加樣式表隱藏（ADR-003）；所有修改都要能復原。
- 不發出任何網路請求（NFR-07），不加入任何遙測或外部服務。
- 面板內「這個頁面」分頁不得出現 HTML 標籤名、class、id 或選擇器（UI-14）。
- 介面文字、文件、程式註解使用繁體中文；程式識別字用英文。
- 文件保持 Obsidian 格式：前置資料（frontmatter）與 `[[wikilink]]`。例外：`docs/spectra/` 由 Spectra 產生與合併，照 Spectra 的格式（不加 frontmatter）；Spectra 規格一律英文，proposal、design、tasks 用繁體中文。專案背景與各文件的撰寫規則在 `docs/spectra/config.yaml`，工作規則改變時一併更新。

## Git

- 目前分支為 `dev`。在 `dev` 或從 `dev` 開出的功能分支上工作。
- 不要直接 commit 或 push 到 `main`、`release`；push 前先問。

## 測試

- 手動：`chrome://extensions` → 開發人員模式 → 載入未封裝項目 → 選 `app/`。修改後在擴充功能頁按重新整理，再重新整理網頁。
- 自動（Playwright）：第一次先 `npm install`、`npx playwright install chromium`。
  - `npm test`：全部測試（約 15 秒）。
  - `npm run test:inject`：只跑 inject 模式（一般分頁直接注入 `app/` 腳本，測分析與頁面操作）。
  - `npm run test:extension`：只跑 extension 模式（以擴充功能載入 `app/`，測 manifest、自動套用、儲存區、網路請求）。
  - `npm run test:headed`：開出瀏覽器視窗看測試過程；單一檔案可用 `npx playwright test tests/inject/panel.spec.js`。
  - `npm run serve`：只啟動測試頁伺服器，瀏覽器開 <http://localhost:4173/> 手動看 T1–T7（`/news/`、`/about` 為 T7）。
- 測試檔案：`tests/pages/` 為 T1–T7 測試頁（規格「自動測試頁」），另有 T8 浮動版面、T9 絕對定位版面、T10 落地頁、T11 正文跨段的落地頁、T12 大字數字卡片、T13 連結段落；`tests/server.js` 提供測試頁與 T6 用的 React（不連外網）；`tests/fixtures.js` 為兩種模式的 fixture 與共用工具；`tests/inject/`、`tests/extension/` 為測試。新功能的驗收測試以 AC 編號命名測試標題。
- 測試名稱以 AC／UI／FR 編號開頭。UI-07、UI-08 的灰階截圖附在 HTML 報告：跑完後 `npx playwright show-report`。
- `panel.spec.js` 中標註「v0.1 行為」的測試（例如拉伸只作用在選取元素）在階段 3 改為對應 AC 的新行為，不要為了讓它通過而保留舊行為。
- extension 模式預設用 Playwright 內建 Chromium；這台機器上它無法啟動（Windows side-by-side 錯誤），fixture 會自動改用 Edge 並印出提示，可用環境變數 `PW_EXT_CHANNEL` 指定。品牌版 Chrome 不接受 `--load-extension`，不能用。
- 無法自動化、需手動測的：實際按 `Alt+Shift+D` 與點工具列圖示（AC-01、AC-02）。

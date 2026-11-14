## 1. 頁面操作函式（app/lib.js）

- [x] 1.1 實作「以欄位為單位的拉伸停在版面容器」：新增 `DC.stretchColumn(mainEl, container)`，回傳可還原的 `{ undo() }`，flex／grid／浮動版面的正文欄吃下隱藏欄位釋出的空間，且不改動容器與容器以上的元素，滿足 Stretch (FR-13)。驗收：在 T1 隱藏右側欄後呼叫，正文欄寬 950px（誤差 4px）、無水平捲軸，`undo()` 後 `snapshot` 與呼叫前相同；T2 grid 版面隱藏左側欄後正文欄寬度增加。
- [x] 1.2 實作「閱讀行寬以單一屬性加樣式表實作」：新增 `DC.setMeasure(el, on)`，以 `data-dc-measure` 屬性與 `#dc-style` 內的規則把段落、清單、引言、標題限制在 45em 並置中，圖片、圖說、影片、表格、程式碼不受限，滿足 Reading measure (FR-14, ADR-008) 的頁面行為。驗收：在 T1 拉伸後每個文章段落寬度 ≤ 45em 且左右外距相等、相關新聞格線寬度等於正文欄；移除屬性後段落回到全寬。[after: 1.1]

## 2. 作用範圍與預覽（app/content.js）

- [x] 2.1 實作「作用範圍以元素表示，預設值依欄位是否含正文」：選取區塊時建立 `scope`（`block` 或 `column`），含正文的欄位預設「只有此區塊」，其他欄位預設整個欄位，不屬於欄位的區塊只有區塊範圍；作用範圍切換依設計稿樣式顯示在展開項目中，切換時更新頁面的作用範圍反白、標籤與縮圖虛線框，滿足 Operation scope (FR-22) 與 Inline expansion (UI-15)。驗收：Playwright 測試「AC-29 選取文章時作用範圍預設為只有此區塊」「FR-22 選取熱門新聞時預設整個右側欄」「FR-22 切換為只有此區塊後只隱藏熱門新聞」。
- [x] 2.2 展開項目顯示欄位說明與預覽行，滿足 Impact preview (FR-23)：「右側欄寬 300px，同一欄還有：側欄廣告 300×250」、「隱藏後正文欄可從 620px 擴展到 950px」；頁首／頁尾為「隱藏後下方內容上移」；絕對定位版面為「這個版面無法自動擴展，只會隱藏」。驗收：Playwright 測試「AC-30 選取熱門新聞時預覽整個右側欄與 620→950px」；手動在 T1 截圖對照 `docs/design/01-select-scope.png` 的展開列。[after: 2.1]

## 3. 依範圍執行的操作（app/content.js）

- [x] 3.1 實作「隱藏側欄與拉伸正文欄合併為一個復原步驟」：主要按鈕依範圍命名（「隱藏右側欄」／「隱藏」），隱藏欄位的所有元素；可釋出空間的側欄同一步驟呼叫 `DC.stretchColumn` 與 `DC.setMeasure`，復原堆疊一筆、規則兩條，狀態列「已隱藏右側欄，正文欄擴展到 950px」，滿足 Hiding a side column expands the main column (FR-13, ADR-006)。狀態列與復原文字符合 Operation feedback (UI-05)（「已復原：拉伸正文欄」），拉伸後只有正文標示「已拉伸」，符合 Item states (UI-08)。驗收：Playwright 測試「AC-16 隱藏右側欄後主欄 950px 且無水平捲軸」（含狀態列文字與只有文章標示已拉伸）「FR-13 隱藏右側欄後復原一次即恢復 620px」「AC-19 隱藏、拉伸、只保留後復原三次」。[after: 1.2, 2.2]
- [x] 3.2 「拉伸」一律作用在正文欄並套用行寬上限，正文欄展開時提供「限制文字行寬（45em）」開關且切換可復原；絕對定位版面拒絕並說明，滿足 Stretch (FR-13) 與 Reading measure (FR-14, ADR-008)。驗收：Playwright 測試「AC-17 拉伸後段落 ≤ 45em 置中、相關新聞使用全寬」「FR-14 關閉行寬上限後段落回到全寬」「FR-13 拉伸停在 950px 不撐到視窗寬」；移除 `panel.spec.js` 中標註「v0.1 行為」的拉伸測試。[after: 3.1]
- [x] 3.3 「只保留」作用在目前範圍，滿足 Keep only (FR-15)。驗收：Playwright 測試「AC-18 只保留文章時其他區塊全部隱藏」，以及沿用的「FR-16 隱藏、拉伸、只保留後復原三次」（AC-19）與「FR-16 全部還原」（AC-20）在新範圍下通過。[after: 3.1]

## 4. 分組批次操作與框架頁面

- [x] 4.1 實作「組標題批次操作以一筆復原紀錄包住多個隱藏」：組內有未隱藏區塊時組標題顯示「全部隱藏」，全部隱藏時顯示「全部顯示」，各為一筆復原紀錄，滿足 Group batch actions (FR-25)。驗收：Playwright 測試「AC-32 廣告組全部隱藏後兩個廣告同時隱藏並顯示全部顯示」「FR-25 全部隱藏後復原一次兩個廣告都恢復」。
- [x] 4.2 確認 Framework pages keep working (NFR-05)：在 T6 隱藏右側欄並拉伸後，主控台沒有新錯誤，按讚、送出留言、導覽連結都正常。驗收：新增 Playwright 測試「AC-27 T6 React 頁面隱藏與拉伸後互動正常」。[after: 3.2]

## 5. 收尾

- [x] 5.1 列出設計稿沒畫到、以現有樣式實作的狀態（行寬上限開關、「全部隱藏」、頁首／頁尾預覽、絕對定位說明）與「新拉伸規則自動套用仍走舊邏輯」的已知差異，寫進本變更的實作說明。驗收：內容審閱。[after: 4.1, 4.2]
- [x] 5.2 跑 `npm test` 全部通過，並跑 `spectra validate column-scoped-actions`。驗收：兩個指令都成功。[after: 5.1]

## 6. 驗證後修正（/spectra-verify 2026-11-13）

- [x] 6.1 Impact preview (FR-23) 的規格改為：欄位範圍畫作用範圍反白與標籤，區塊範圍只用「已選取」反白；grid 軌道數與欄位數不一致時，`DC.canStretchColumn` 回報無法擴展，預覽改為「這個版面無法自動擴展，只會隱藏」，`DC.stretchColumn` 回傳 null 且不標示已拉伸。驗收：Playwright 測試「AC-29 選取文章時作用範圍預設為只有此區塊」（不畫作用範圍與標籤）「FR-23 grid 無法擴展時預覽寫明只會隱藏，隱藏後不標示已拉伸」「FR-13 grid 軌道數與欄位數不一致時不擴展、不標示已拉伸」。
- [x] 6.2 浮動或外距版面拉伸時只清掉朝隱藏側欄那一側的大外距，滿足 Stretch (FR-13)；新增測試頁 `tests/pages/t8-float.html`。驗收：Playwright 測試「FR-13 T8 浮動版面只清掉朝隱藏側欄那一側的外距」「FR-13 T8 浮動版面隱藏右側欄後正文欄 1000px，左側外距保留」。
- [x] 6.3 「只保留」對多元素欄位以 `DC.focusMany` 全部保留，失敗時狀態列說明原因，滿足 Keep only (FR-15) 與 Operation feedback (UI-05)；絕對定位版面的「拉伸」保持可按並說明拒絕原因，新增測試頁 `tests/pages/t9-absolute.html`。驗收：Playwright 測試「FR-15 只保留多個元素：頁首與頁尾保留，其他區塊隱藏」「FR-13 T9 絕對定位版面拒絕拉伸並說明，側欄預覽不承諾擴展」。
- [x] 6.4 跑 `npm test` 全部通過，並跑 `spectra validate column-scoped-actions`。驗收：兩個指令都成功。[after: 6.1, 6.2, 6.3]

## 7. 程式審查後修正（/spectra-review 2026-11-14）

- [x] 7.1 正文欄已在本次拉伸過時，隱藏另一側的側欄會先取消原本的拉伸、依新的隱藏狀態重新拉伸（沿用原本的行寬上限設定），只存一條拉伸規則；復原時回到前一次的拉伸。正文欄由網站規則拉伸時，預覽不承諾擴展。滿足 Hiding a side column expands the main column (FR-13) 與 Impact preview (FR-23)。驗收：Playwright 測試「FR-13 T2 先後隱藏左右兩側欄：正文欄依新的隱藏狀態重新擴展，復原逐步回到原狀」。
- [x] 7.2 行寬上限排除 flex／grid 排列中的項目（`data-dc-nomeasure` 標記，復原時移除），滿足 Reading measure (FR-14)。驗收：Playwright 測試「FR-14 行寬上限不影響 flex 排列的標籤列：標籤仍靠左緊排」。
- [x] 7.3 多元素欄位的「只保留」照常保留全部元素，但不存成網站規則（v0.1 規則格式只能保留單一元素），滿足 Keep only (FR-15)。驗收：Playwright 測試「FR-15 只保留多個元素組成的欄位：兩者都保留，但不存成網站規則」。
- [x] 7.4 跑 `npm test` 全部通過，並跑 `spectra validate column-scoped-actions`。驗收：兩個指令都成功。[after: 7.1, 7.2, 7.3]

## 1. 規則格式與套用核心

- [ ] 1.1 實作「儲存格式 v2 與 v0.1 規則遷移」：`DC.loadRules()` 讀取 `dc:<hostname>`，遇到 v0.1 陣列時轉成依區塊規則並寫回；`DC.saveRules(data)` 寫入 `{ version: 2, paused, rules }`，滿足 Save rules (FR-17) 的格式部分。驗收：Playwright 測試「FR-17 v0.1 規則自動遷移為依區塊規則」。
- [ ] 1.2 實作「依欄位規則以角色、側邊與寬度辨識，選擇器為備援」與「依區塊規則以選擇器加文字指紋辨識」：`DC.resolveTarget(rule, analysis)` 依目標種類回傳元素，找不到回傳空陣列。驗收：Playwright 測試「FR-21 改版後依區塊規則找不到目標」「FR-18 依欄位規則在 class 改名後仍找到右側欄」。[after: 1.1]

## 2. 自動套用（app/apply.js、app/manifest.json）

- [ ] 2.1 實作「依類別規則在 content script 先分析再套用」與「路徑限定以前綴比對」：manifest 加入 `Readability.js`、`analyze.js`；`apply.js` 依路徑過濾、依暫停狀態略過、先套用依欄位與依區塊規則再分析並套用依類別規則，400ms 防抖重新套用並記錄最後生效時間，滿足 Apply rules automatically (FR-18) 與 Minimal permissions (NFR-08)。驗收：extension 模式 Playwright 測試「AC-22 重新載入後右側欄在 100ms 內隱藏」「AC-23 依類別規則在 1 秒內隱藏新插入的廣告」「AC-34 限定 /news/ 的規則不套用到 /about」，以及更新後的 manifest 測試。[after: 1.2]
- [ ] 2.2 實作「規則效果可完整撤除」：`window.__dcApply` 提供 `reapply()`、`clearEffects()`、`status()`，供面板暫停、清除與顯示生效狀態。驗收：Playwright 測試「FR-19 暫停自動套用後重新載入右側欄顯示」。[after: 2.1]

## 3. 儲存（app/content.js）

- [ ] 3.1 儲存時依作用範圍產生三種規則並去重：組標題「全部隱藏」→ 依類別、欄位範圍 → 依欄位、區塊範圍 → 依區塊，滿足 Save rules (FR-17)。驗收：Playwright 測試「AC-21 三種操作存成依類別、依欄位、依區塊三條規則，再存一次不重複」。[after: 1.1]
- [ ] 3.2 實作「儲存提示放在復原列上方」：列出本次可儲存的變更，「只用這次」關閉提示且不建立規則，滿足 Save prompt (FR-26) 與 Panel structure (UI-01)。驗收：Playwright 測試「AC-33 兩項操作後按只用這次，提示消失且無規則」。[after: 3.1]

## 4. 網站規則分頁（app/content.js）

- [ ] 4.1 依設計稿 `03-site-rules` 實作網站規則分頁：網域、自動套用開關、生效與失效統計、每條規則的動作、名稱、目標種類與狀態，滑鼠所指時在頁面標出目標並展開適用頁面、建立時間與收合的技術細節，可刪除單條、限定路徑，滿足 Site rules tab (FR-19, UI-12) 與 Pause automatic application (FR-19)。驗收：Playwright 測試「AC-24 三條規則刪除一條後重新載入只套用兩條」「UI-12 未展開技術細節時分頁不出現選擇器」「AC-34 改為只限 /news/」。[after: 2.2, 3.1]
- [ ] 4.2 失效規則標示「本頁找不到，網站可能改版」並提供「重新指定」，選取新目標後更新規則，滿足 Broken rules and reassignment (FR-21)。驗收：Playwright 測試「AC-26 T7 改版後重新指定，規則由找不到變為生效中」。[after: 4.1]
- [ ] 4.3 「清除全部規則」改為面板內確認，寫明規則數，確認後清除儲存區並撤除本頁效果，取消則保留，滿足 Clear rules (FR-20, UI-11)。驗收：Playwright 測試「AC-25 清除並重新載入後頁面恢復原狀、儲存區無資料」「UI-11 取消清除時規則保留」。[after: 4.1]

## 5. 收尾

- [ ] 5.1 在 extension 模式量測 NFR-02（`load` 事件到規則生效），把結果與「設計稿沒畫到的狀態」「每頁載入 Readability 的成本」寫進實作說明。驗收：內容審閱，量測數字附在測試輸出。[after: 4.2, 4.3]
- [ ] 5.2 跑 `npm test` 全部通過，並跑 `spectra validate readable-site-rules`。驗收：兩個指令都成功。[after: 5.1]

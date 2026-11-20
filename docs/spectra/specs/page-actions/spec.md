# page-actions Specification

## Purpose

Page actions change what the user sees: hide or show a block, stretch content into freed space, keep only one block, and undo any of it. Every action is reversible and never removes page nodes, so framework-rendered pages keep working (ADR-003).

## Requirements

### Requirement: Hide and show (FR-12)

Hiding SHALL add the `data-dc-hidden` attribute to the element and inject one stylesheet rule that sets `display: none !important` on that attribute; page nodes SHALL NOT be removed. Each list item's eye button SHALL hide a visible block and show a hidden one, and the expanded item's 「顯示」 button SHALL show the current scope when it is hidden. Showing SHALL remove the attribute from the scope's elements, whether it was added this session or by a site rule, SHALL be recorded as one undo step, and SHALL report 「已顯示<scope name>」. Showing a column SHALL also bring the main column back to the width that matches the side columns still hidden: no stretch when none remains hidden, otherwise the stretch for the remaining hidden side columns. When a block is hidden only because an ancestor is hidden, showing that block SHALL be refused with an explanation in the status line.

#### Scenario: Eye button on related news (AC-15)

- **WHEN** the user presses the eye button of 「相關新聞（3 則連結）」 on T1
- **THEN** the related-news element is no longer displayed, the page has the same number of elements as before, the item shows chip 「本次」, and pressing the eye button again displays it

#### Scenario: Show the right column from the expanded item

- **WHEN** on T1 the user selects 「熱門新聞（3 則連結）」, presses 「隱藏右側欄」 and then 「顯示右側欄」
- **THEN** the right column is displayed again, the main column is back to 620 px wide, the status line reads 「已顯示右側欄」, and pressing 「復原」 hides the right column and stretches the main column to 950 px again


<!-- @trace
source: panel-design-followups
updated: 2026-11-20
code:
  - app/content.js
  - docs/design/20-dark-select.png
  - docs/design/html/20-dark-select.html
  - docs/design/html/16-reassign.html
  - docs/design/18-other-states.png
  - docs/design/html/14-marquee-active.html
  - docs/design/html/17-clear-rules.html
  - docs/design/html/22-dark-states.html
  - docs/design/12-keyboard-focus.png
  - docs/design/html/03-site-rules.html
  - docs/design/14-marquee-active.png
  - docs/design/設計工作交接.md
  - docs/design/21-dark-rules.png
  - docs/design/16-reassign.png
  - docs/design/17-clear-rules.png
  - docs/design/README.md
  - docs/design/13-resize.png
  - docs/design/html/12-keyboard-focus.html
  - docs/design/22-dark-states.png
  - docs/design/html/15-marquee-result.html
  - docs/頁面整理工具 v1 規格文件.md
  - docs/design/html/18-other-states.html
  - docs/design/html/19-dark-palette.html
  - docs/design/html/21-dark-rules.html
  - docs/design/15-marquee-result.png
  - docs/design/19-dark-palette.png
  - docs/design/03-site-rules.png
  - docs/design/html/13-resize.html
tests:
  - tests/inject/marquee-states.spec.js
  - tests/inject/panel.spec.js
  - tests/inject/site-rules.spec.js
-->

---
### Requirement: Stretch (FR-13)

Stretching SHALL act on the column that contains the main content, not on an arbitrary block. The 「拉伸」 button SHALL be enabled only for blocks in the main-content section (the main column and its side columns) while the main column is neither stretched nor hidden; for blocks in the 頁首, 頁尾 and numbered sections, and on pages without main content, it SHALL be disabled. The main column SHALL absorb the space released by hidden neighbouring columns: for flex layouts it SHALL become `flex: 1 1 auto` with automatic width, for grid layouts it SHALL span the tracks freed by hidden columns, and for float or margin-based layouts its float, fixed width and the margin reserved for a hidden sidebar SHALL be cleared. Stretching SHALL NOT widen any element beyond the width of the container that holds the columns, and SHALL NOT produce a horizontal scrollbar. When the main column's layout kind is absolute, stretching SHALL be refused with an explanation in the status line. All style changes SHALL be inline `!important` styles that are fully restorable.

#### Scenario: Hide the right column on T1 (AC-16)

- **WHEN** the user selects 「熱門新聞（3 則連結）」 and presses 「隱藏右側欄」
- **THEN** the right column is hidden, the main column becomes 950 px wide (within 4 px), and the page has no horizontal scrollbar

#### Scenario: Stretch stays inside the container

- **WHEN** the right column of T1 is hidden and the user stretches the article
- **THEN** the main column is at most as wide as the container that held both columns (950 px), not as wide as the viewport

#### Scenario: Stretch disabled outside the main-content section

- **WHEN** the user selects 「頁首選單（4 個連結）」 and then 「頁尾」 on T1, and then 「100% 免費」 on T10
- **THEN** 「拉伸」 is disabled in all three expanded items, while it is enabled when 「熱門新聞（3 則連結）」 on T1 is selected


<!-- @trace
source: page-sections-and-viewport
updated: 2026-11-20
code:
  - docs/adr/README.md
  - docs/design/html/06-analyzing.html
  - tests/pages/t10-landing.html
  - docs/design/07-narrow-panel.png
  - docs/design/01-select-scope.png
  - docs/design/html/07-narrow-panel.html
  - docs/design/html/08-narrow-collapsed.html
  - docs/design/09-landing-scope.png
  - docs/design/08-narrow-collapsed.png
  - docs/design/11-thumbnail-spec.png
  - tests/pages/t12-cards.html
  - docs/design/02-after-hide.png
  - docs/design/html/02-after-hide.html
  - docs/design/05-empty-state.png
  - docs/design/10-sticky-select.png
  - docs/design/html/10-sticky-select.html
  - docs/design/html/01-select-scope.html
  - docs/adr/0009-page-sections.md
  - docs/design/README.md
  - docs/design/設計工作交接.md
  - tests/pages/t13-link-paras.html
  - app/content.js
  - docs/design/html/05-empty-state.html
  - tests/pages/t11-stats.html
  - docs/design/html/09-landing-scope.html
  - docs/design/06-analyzing.png
  - app/analyze.js
  - docs/頁面整理工具 v1 規格文件.md
  - docs/design/html/11-thumbnail-spec.html
  - CLAUDE.md
tests:
  - tests/inject/analysis.spec.js
  - tests/inject/panel.spec.js
-->

---
### Requirement: Keep only (FR-15)

「只保留」 SHALL act on the current scope: it SHALL hide every sibling of the scope element and of each of its ancestors up to `body`, leaving the scope element and its own contents visible.

#### Scenario: Keep only the article (AC-18)

- **WHEN** the user selects the article on T1 (scope 「只有此區塊」) and presses 「只保留」
- **THEN** the header, the right column, related news and the footer are hidden, while the article and the in-article ad remain displayed


<!-- @trace
source: column-scoped-actions
updated: 2026-11-14
code:
  - tests/pages/t8-float.html
  - app/content.js
  - tests/pages/t9-absolute.html
  - CLAUDE.md
  - app/lib.js
tests:
  - tests/inject/layout-ops.spec.js
  - tests/inject/panel.spec.js
-->

---
### Requirement: Undo and reset (FR-16)

Every successful operation SHALL be pushed onto a session undo stack. 「復原」 SHALL revert the most recent operation; 「全部還原」 SHALL revert all operations of the session. After reverting, each element's `style` attribute, `data-dc-*` attributes and size SHALL equal their state before the operation.

#### Scenario: Undo three steps (AC-19)

- **WHEN** the user hides 「熱門新聞（3 則連結）」, stretches the article, keeps only the article, and then presses 「復原」 three times
- **THEN** each press restores the snapshot taken before the corresponding step, and after the third press 「復原」 is disabled

#### Scenario: Reset (AC-20)

- **WHEN** the user performs several hides and a stretch and then presses 「全部還原」
- **THEN** the page matches its state when the panel opened, no item is shown as hidden, and 「復原」 is disabled

---
### Requirement: Operation scope (FR-22)

When a block is selected the panel SHALL offer two scopes: 「只有此區塊」 and 「整個<column name>」. The default SHALL be 「只有此區塊」 when the block's column contains the main content, and the whole column otherwise; this applies to the numbered columns of sections without main content as well, whose primary button SHALL read 「隱藏<column name>」 (for example 「隱藏第 3 段 · 左欄」). Blocks that belong to no column SHALL only offer 「只有此區塊」. 「隱藏」 and 「只保留」 SHALL act on the current scope.

#### Scenario: Default for the article (AC-29)

- **WHEN** the user selects the article on T1
- **THEN** the scope is 「只有此區塊」

#### Scenario: Default for a sidebar block

- **WHEN** the user selects 「熱門新聞（3 則連結）」 on T1
- **THEN** the scope is 「整個右側欄」 and the primary button reads 「隱藏右側欄」

#### Scenario: Switch to the block only

- **WHEN** the user selects 「熱門新聞（3 則連結）」, switches the scope to 「只有此區塊」 and presses 「隱藏」
- **THEN** only the popular-news element is hidden and the right column keeps its 300 px width

#### Scenario: Column of a section without main content (AC-39)

- **WHEN** the user selects 「100% 免費」 on T10
- **THEN** the scope is 「整個第 3 段 · 左欄」, the buttons read 「隱藏第 3 段 · 左欄」, 「拉伸」 (disabled) and 「只保留」, and pressing the primary button hides that column without stretching any column


<!-- @trace
source: page-sections-and-viewport
updated: 2026-11-20
code:
  - docs/adr/README.md
  - docs/design/html/06-analyzing.html
  - tests/pages/t10-landing.html
  - docs/design/07-narrow-panel.png
  - docs/design/01-select-scope.png
  - docs/design/html/07-narrow-panel.html
  - docs/design/html/08-narrow-collapsed.html
  - docs/design/09-landing-scope.png
  - docs/design/08-narrow-collapsed.png
  - docs/design/11-thumbnail-spec.png
  - tests/pages/t12-cards.html
  - docs/design/02-after-hide.png
  - docs/design/html/02-after-hide.html
  - docs/design/05-empty-state.png
  - docs/design/10-sticky-select.png
  - docs/design/html/10-sticky-select.html
  - docs/design/html/01-select-scope.html
  - docs/adr/0009-page-sections.md
  - docs/design/README.md
  - docs/design/設計工作交接.md
  - tests/pages/t13-link-paras.html
  - app/content.js
  - docs/design/html/05-empty-state.html
  - tests/pages/t11-stats.html
  - docs/design/html/09-landing-scope.html
  - docs/design/06-analyzing.png
  - app/analyze.js
  - docs/頁面整理工具 v1 規格文件.md
  - docs/design/html/11-thumbnail-spec.html
  - CLAUDE.md
tests:
  - tests/inject/analysis.spec.js
  - tests/inject/panel.spec.js
-->

---
### Requirement: Hiding a side column expands the main column (FR-13, ADR-006)

Hiding a side column whose layout can release space SHALL also stretch the main column in the same operation. That operation SHALL be one undo step, and SHALL be reported in the status line as both changes, for example 「已隱藏右側欄，正文欄擴展到 950px」.

#### Scenario: Undo the column hide

- **WHEN** the user hides the right column of T1 and presses 「復原」 once
- **THEN** the right column is displayed again and the main column is 620 px wide again


<!-- @trace
source: column-scoped-actions
updated: 2026-11-14
code:
  - tests/pages/t8-float.html
  - app/content.js
  - tests/pages/t9-absolute.html
  - CLAUDE.md
  - app/lib.js
tests:
  - tests/inject/layout-ops.spec.js
  - tests/inject/panel.spec.js
-->

---
### Requirement: Impact preview (FR-23)

Before an operation runs, the page SHALL highlight the current scope. When the scope is a whole column, the page SHALL draw the scope highlight around the column with the label 「作用範圍：<column name>」. When the scope is the block itself, the selected highlight SHALL mark the scope and no separate scope highlight or label SHALL be drawn, because both would surround the same element. The expanded item SHALL state the current width of the block's column, add 「捲動後黏在畫面頂端」 (or 「畫面底部」) when the block is sticky, and list the other blocks in the same column with their hidden state, or say 「同一欄沒有其他區塊」. For a column scope it SHALL show the expected space change: for a side column whose space the main column can absorb, 「隱藏後正文欄可從 <current>px 擴展到 <expanded>px」; for a header or footer column or a single-column numbered section, 「隱藏後下方內容上移」; for a column of a numbered section with several columns, 「隱藏後同一段的其他欄位可能重新排列」 with no width promised; when the layout cannot be expanded (absolute positioning, or a grid whose tracks do not match its columns), 「這個版面無法自動擴展，只會隱藏」 and no width is promised.

#### Scenario: Preview the right column (AC-30)

- **WHEN** the user selects 「熱門新聞（3 則連結）」 on T1 without running an operation
- **THEN** the page shows the scope highlight around the right column with 「作用範圍：右側欄」, the panel says the right column is 300 px wide and also contains 「側欄廣告 300×250」, and shows 「隱藏後正文欄可從 620px 擴展到 950px」

#### Scenario: Block scope uses the selected highlight

- **WHEN** the user selects the article on T1, whose scope defaults to 「只有此區塊」
- **THEN** the article has the selected highlight and no scope highlight or 「作用範圍」 label is drawn

#### Scenario: Grid that cannot expand

- **WHEN** the T2 grid has more tracks than columns and the user selects the left column
- **THEN** the preview reads 「這個版面無法自動擴展，只會隱藏」, and hiding the left column hides it without stretching the main column or marking it 「已拉伸」

#### Scenario: Preview for numbered sections on T10

- **WHEN** the user selects 「100% 免費」 on T10, and then 「在任何專案中使用」
- **THEN** the first item reads 「第 3 段 · 左欄寬 373px，同一欄沒有其他區塊」 and 「隱藏後同一段的其他欄位可能重新排列」, the second reads 「隱藏後下方內容上移」, and neither preview mentions a width

#### Scenario: Sticky header on T10

- **WHEN** the user selects 「頁首選單（5 個連結）」 on T10
- **THEN** the scope is 「整個頁首」, the primary button reads 「隱藏頁首」, the item reads 「頁首寬 1440px，捲動後黏在畫面頂端；同一欄沒有其他區塊」, and the preview reads 「隱藏後下方內容上移」


<!-- @trace
source: page-sections-and-viewport
updated: 2026-11-20
code:
  - docs/adr/README.md
  - docs/design/html/06-analyzing.html
  - tests/pages/t10-landing.html
  - docs/design/07-narrow-panel.png
  - docs/design/01-select-scope.png
  - docs/design/html/07-narrow-panel.html
  - docs/design/html/08-narrow-collapsed.html
  - docs/design/09-landing-scope.png
  - docs/design/08-narrow-collapsed.png
  - docs/design/11-thumbnail-spec.png
  - tests/pages/t12-cards.html
  - docs/design/02-after-hide.png
  - docs/design/html/02-after-hide.html
  - docs/design/05-empty-state.png
  - docs/design/10-sticky-select.png
  - docs/design/html/10-sticky-select.html
  - docs/design/html/01-select-scope.html
  - docs/adr/0009-page-sections.md
  - docs/design/README.md
  - docs/design/設計工作交接.md
  - tests/pages/t13-link-paras.html
  - app/content.js
  - docs/design/html/05-empty-state.html
  - tests/pages/t11-stats.html
  - docs/design/html/09-landing-scope.html
  - docs/design/06-analyzing.png
  - app/analyze.js
  - docs/頁面整理工具 v1 規格文件.md
  - docs/design/html/11-thumbnail-spec.html
  - CLAUDE.md
tests:
  - tests/inject/analysis.spec.js
  - tests/inject/panel.spec.js
-->

---
### Requirement: Reading measure (FR-14, ADR-008)

When the main column is stretched, text paragraphs, list items, block quotes and headings inside it SHALL be limited to a line length of 45em and centred, while images, figures, videos, tables and code blocks SHALL keep the full column width. The expanded main item SHALL offer a control to turn the limit off and on; the limit SHALL be restored together with the stretch on undo.

#### Scenario: Stretch with the limit (AC-17)

- **WHEN** the right column of T1 is hidden and the article is stretched
- **THEN** every article paragraph is at most 45em wide and horizontally centred in the article, and the related-news grid uses the full main column width

#### Scenario: Turn the limit off

- **WHEN** the article is stretched and the user turns the reading measure off
- **THEN** article paragraphs use the full main column width


<!-- @trace
source: column-scoped-actions
updated: 2026-11-14
code:
  - tests/pages/t8-float.html
  - app/content.js
  - tests/pages/t9-absolute.html
  - CLAUDE.md
  - app/lib.js
tests:
  - tests/inject/layout-ops.spec.js
  - tests/inject/panel.spec.js
-->

---
### Requirement: Framework pages keep working (NFR-05)

Hiding blocks and stretching on pages rendered by React or similar frameworks SHALL NOT cause console errors and SHALL keep links, buttons and forms working.

#### Scenario: React page (AC-27)

- **WHEN** on T6 the user hides the right column, stretches the main column, then clicks the like button, submits the comment form and follows a navigation link
- **THEN** no new console error appears, the like count increases, the comment appears with 「已送出 1 則」, and the current navigation label updates

<!-- @trace
source: column-scoped-actions
updated: 2026-11-14
code:
  - tests/pages/t8-float.html
  - app/content.js
  - tests/pages/t9-absolute.html
  - CLAUDE.md
  - app/lib.js
tests:
  - tests/inject/layout-ops.spec.js
  - tests/inject/panel.spec.js
-->
# page-overview Specification

## Purpose

The 「這個頁面」 tab shows the analysis result in the user's own terms: a layout thumbnail, a list grouped by category, per-item state, inline expansion for the selected item, and highlights on the page. It lets a user find a block without understanding HTML (ADR-005).

## Requirements

### Requirement: Category list (FR-08)

The tab SHALL list blocks in groups in the order 「正文」, 「次要內容」, 「導覽」, 「廣告」, and SHALL omit a group that has no blocks; when no main content is found, the status line SHALL say so (「已分析整頁，找到 N 個區塊，未找到明確正文」). Each group header SHALL show a category icon, the label and the number of blocks, and SHALL append 「 · 已全部隱藏」 when every block in the group is hidden. Each item SHALL show the block name, its position description, its state chips and an eye button; a sticky block's position description SHALL be preceded by a pin icon, and fixed blocks SHALL NOT carry the pin. When the page has no blocks at all, the list SHALL explain that nothing was found and point to 「框選」.

#### Scenario: Groups on T1

- **WHEN** the panel opens on T1
- **THEN** the group counts are 正文 1, 次要內容 2, 導覽 2, 廣告 2, 「熱門新聞（3 則連結）」 shows 「右側欄 · 頂端」, and 「頁首選單（4 個連結）」 shows a pin before 「頁首 · 固定在頂端」

#### Scenario: No main content (AC-12)

- **WHEN** the panel opens on T5
- **THEN** no 「正文」 group is shown and the status line ends with 「未找到明確正文」

#### Scenario: Only non-empty groups on T10

- **WHEN** the panel opens on T10
- **THEN** only the groups 「次要內容」 (9) and 「導覽」 (2) are shown, 「頁首選單（5 個連結）」 shows a pin, and 「線上客服」 and 「Cookie 通知」 do not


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
### Requirement: Item states (UI-08)

A hidden item SHALL be shown with reduced opacity and a line-through name, its eye button SHALL be labelled 「顯示<name>」, and it SHALL carry the chip 「本次」 when the hiding element was hidden during this panel session or 「規則」 otherwise. An item whose element is hidden only because an ancestor is hidden SHALL show the position 「<column> · 隨欄位隱藏」. The chip 「已拉伸」 SHALL appear on an item whose element is stretched or contains a stretched element, and on the main content item when it sits inside the stretched main column; other items inside the stretched column SHALL NOT carry it. State SHALL NOT be conveyed by colour alone.

#### Scenario: Mixed states on T1

- **WHEN** the side ad was hidden before the panel opened, the user hides 「相關新聞（3 則連結）」 with its eye button and stretches the main column
- **THEN** 「相關新聞（3 則連結）」 is struck through with chip 「本次」, 「側欄廣告 300×250」 has chip 「規則」, and the article has chip 「已拉伸」

#### Scenario: Hidden with its column

- **WHEN** the right column of T1 is hidden before the panel opens
- **THEN** 「熱門新聞（3 則連結）」 shows 「右側欄 · 隨欄位隱藏」 and the layout summary reads 「單欄（已整理）」

#### Scenario: Only the article is marked stretched

- **WHEN** the user hides the right column of T1, which stretches the main column
- **THEN** the article carries 「已拉伸」 and 「相關新聞（3 則連結）」 does not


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
### Requirement: Inline expansion (UI-15)

Clicking an item SHALL select it and expand it in place; clicking the expanded item again SHALL collapse it. At most one item SHALL be expanded at a time. The expanded item SHALL show, in order: the scope switch (when the block has a column), one line describing the scope column and its other blocks, the operation buttons, and one line with the expected space change. The primary button SHALL name its target, for example 「隱藏右側欄」 for a column scope and 「隱藏」 for a block scope, followed by 「拉伸」 and 「只保留」. When every element of the current scope is hidden, the primary button SHALL instead read 「顯示右側欄」 or 「顯示」, SHALL use a colour different from the hide button (light green background with green text), and SHALL show the scope; 「只保留」 SHALL stay disabled while the scope is hidden.

#### Scenario: Select two items in a row

- **WHEN** the user clicks 「熱門新聞（3 則連結）」 and then 「相關新聞（3 則連結）」
- **THEN** only 「相關新聞（3 則連結）」 is expanded

#### Scenario: Expanded sidebar item

- **WHEN** the user selects 「熱門新聞（3 則連結）」 on T1
- **THEN** the expanded item shows the scope switch with 「整個右側欄」 selected, the buttons 「隱藏右側欄」, 「拉伸」, 「只保留」, and the line 「隱藏後正文欄可從 620px 擴展到 950px」

#### Scenario: Hidden column offers show

- **WHEN** on T1 the user selects 「熱門新聞（3 則連結）」 and presses 「隱藏右側欄」
- **THEN** the primary button reads 「顯示右側欄」 with a light green background (`#EFF8F2`) and green text (`#155C34`) instead of the blue hide button, and 「只保留」 is disabled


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
### Requirement: Layout thumbnail (FR-24)

The tab SHALL show the layout name, the column and block counts, and a page thumbnail titled 「整頁」 that draws the sections from top to bottom, each row 0.1 times the section's real height and at least 14 px tall; when the rows need more than 160 px in total the page thumbnail SHALL scroll vertically with a fade at its bottom edge. Within a section, the columns SHALL sit side by side with widths proportional to their real widths, and the top-level blocks of each column SHALL be stacked in page order with heights proportional to their real heights; blocks of the 頁首 and 頁尾 sections SHALL follow the same rule, so blocks that sit one above another on the page are never drawn side by side. A column with a single block SHALL label it with the column name. Fixed blocks SHALL NOT appear in the page thumbnail; sticky blocks SHALL carry a pin after their label.

When the page has fixed or sticky blocks, the tab SHALL also show, to the right of the page thumbnail, a screen thumbnail titled 「畫面」 with the viewport's aspect ratio that draws each of those blocks at its reported viewport rectangle (each at least 6 px tall), with a pin badge on sticky blocks; a sticky block SHALL appear in both thumbnails, and clicking either chip SHALL select the same list item. A 「−」 button SHALL minimise the screen thumbnail into a 「畫面 N」 button (N being the number of fixed and sticky blocks) in the page thumbnail's title row, letting the page thumbnail use the full width; pressing that button SHALL restore it, and the choice SHALL persist while the panel stays open. When the page has sticky blocks, one legend line under the thumbnails SHALL read 「捲動後黏住的區塊，兩個縮圖都會畫出」. Without fixed or sticky blocks neither the screen thumbnail nor the legend SHALL be shown.

Blocks SHALL appear as chips coloured by category; hidden blocks SHALL be striped and struck through; a fully hidden column in a section with several columns SHALL collapse to a narrow striped strip, while the hidden block of a single-column section SHALL keep the full row width, striped and struck through; a stretched main column SHALL have a dotted outline; the selected block SHALL be outlined in every thumbnail where it appears; the column in the current scope SHALL have a dashed outline. Clicking a chip SHALL select and expand the matching list item.

#### Scenario: Thumbnail on T1

- **WHEN** the panel opens on T1
- **THEN** the summary reads 「雙欄文章頁」 and 「4 個欄位 · 7 個區塊」, the first section reads 「頁首」 with a pin, the main column shows 「文章」 and 「相關新聞」, the right column shows 「熱門新聞」 and 「廣告」, the last section reads 「頁尾」, and the screen thumbnail shows the sticky header

#### Scenario: Select from the thumbnail (AC-31)

- **WHEN** the user clicks 「熱門新聞」 in the thumbnail
- **THEN** 「熱門新聞（3 則連結）」 is selected and expanded in the list

#### Scenario: Stacked sections on T10 (AC-37)

- **WHEN** the panel opens on T10
- **THEN** the summary reads 「6 段頁面」 and 「9 個欄位 · 11 個區塊」, the page thumbnail shows 6 sections from top to bottom, section 3 shows 「第 3 段 · 左欄」, 「第 3 段 · 中欄」 and 「第 3 段 · 右欄」 side by side, the thumbnail scrolls because its rows exceed 160 px, and no section draws two vertically stacked page blocks side by side

#### Scenario: Screen thumbnail on T10 (AC-38)

- **WHEN** the panel opens on T10
- **THEN** a screen thumbnail with a 1440 : 900 aspect ratio shows the sticky header at its top edge with a pin badge, 「線上客服」 near its bottom-right corner and 「Cookie 通知」 along its bottom edge; the sticky header also appears in the page thumbnail while the other two do not; clicking the 「線上客服」 chip selects and expands that item, and clicking the header chip in either thumbnail selects 「頁首選單（5 個連結）」 and outlines it in both thumbnails

#### Scenario: Minimise the screen thumbnail

- **WHEN** the user presses 「−」 on the screen thumbnail on T10, selects another item, and then presses 「畫面 3」
- **THEN** after the first press the screen thumbnail is replaced by the button 「畫面 3」 and stays minimised after the selection, and after the second press the screen thumbnail is shown again

#### Scenario: No screen thumbnail without fixed elements

- **WHEN** the panel opens on T2, which has no fixed or sticky elements
- **THEN** neither a screen thumbnail nor the pin legend is shown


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
### Requirement: Page highlights (FR-07, UI-07)

The panel SHALL draw three kinds of highlight on the page that follow scrolling: hover (2 px dashed blue) for the block under the pointer in the list or thumbnail, selected (3 px solid orange) for the expanded block, and scope (2 px dashed orange with diagonal hatching and a label 「作用範圍：<name>」) for the current operation scope. The three SHALL be distinguishable in a grayscale screenshot. Highlights SHALL NOT be drawn for hidden elements.

#### Scenario: Hover follows scrolling (AC-10)

- **WHEN** the pointer rests on 「相關新聞（3 則連結）」 in the list and the page scrolls by 200 px
- **THEN** the hover highlight surrounds the related-news element before and after the scroll, and disappears when the pointer leaves the panel

#### Scenario: Three highlights at once

- **WHEN** a block is selected, the right column is set as scope, and another block is hovered
- **THEN** the hover box is dashed 2 px blue, the selected box is solid 3 px orange, the scope box is dashed 2 px orange with hatching and the label 「作用範圍：右側欄」

---
### Requirement: No technical structure in the tab (UI-14)

No text, tooltip or accessible label anywhere in the 「這個頁面」 tab, including expanded items, SHALL contain an HTML tag name, CSS selector syntax, or an id or class name used on the page.

#### Scenario: All test pages (AC-09)

- **WHEN** the panel opens on each of T1 to T7 and every item is expanded in turn
- **THEN** the tab's visible text and its `title` and `aria-label` attributes contain no tag name, selector character, or page id or class name

---
### Requirement: Marquee adds a custom block (FR-03)

Pressing 「框選」 SHALL enter marquee mode: the cursor becomes a crosshair, a light mask covers the page, the status line is shown as an information line reading 「在頁面上拖曳框出要加入的區域，按 Esc 取消」, and while dragging a dashed rectangle follows the pointer. On release the panel SHALL take the nearest common ancestor of the elements under the rectangle. If that element is already a block it SHALL be selected; otherwise it SHALL be added to 「次要內容」 as a custom block named with the same naming order as the analysis (heading text, content type with a count, position description), with position 「<column> · 框選加入」, and selected, and the status line SHALL be shown as a success line reading 「已加入「<name>」到次要內容」. `Esc` SHALL leave marquee mode, remove the mask and report 「已取消框選」.

#### Scenario: Add an unanalysed area (AC-04)

- **WHEN** the user presses 「框選」 and drags a rectangle around the article byline on T1
- **THEN** 「次要內容」 gains one block whose name comes from the area's heading or position description, that block is selected and expanded, and the status line is a success line reading 「已加入「主欄文章開頭的區塊」到次要內容」

#### Scenario: Cancel with Esc (AC-05)

- **WHEN** the panel is in marquee mode and the user presses `Esc`
- **THEN** the mask disappears, the status line reads 「已取消框選」 as a normal line, and the list is unchanged

#### Scenario: Marquee mode prompt

- **WHEN** the user presses 「框選」 on T1
- **THEN** the status line is an information line reading 「在頁面上拖曳框出要加入的區域，按 Esc 取消」 and the rectangle drawn while dragging has a dashed border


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
### Requirement: Group batch actions (FR-25)

Each category group header SHALL offer 「全部隱藏」 while any block in the group is visible, and 「全部顯示」 when every block in the group is hidden. Either action SHALL be one undo step.

#### Scenario: Hide all ads (AC-32)

- **WHEN** the user presses 「全部隱藏」 on the 「廣告」 group on T1
- **THEN** the side ad and the in-article ad are both hidden, the group header reads 「2 · 已全部隱藏」 and offers 「全部顯示」

#### Scenario: Undo the batch

- **WHEN** the user hides all ads with 「全部隱藏」 and presses 「復原」 once
- **THEN** both ads are displayed again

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
### Requirement: Sticky elements counted once in the screen thumbnail (FR-24)

The screen thumbnail SHALL draw one box per screen entry, so a sticky element holding several blocks SHALL appear once, and the collapsed screen thumbnail button SHALL count entries, not blocks. Clicking that box SHALL select the entry's first block. When some but not all blocks of the entry are hidden, the box SHALL draw diagonal stripes over the share of its height equal to the hidden share of its blocks, measured from the bottom, without strike-through; when every block is hidden the box SHALL be drawn as hidden. When the entry holds more than one block, the box's hint SHALL read the column name followed by 「（N 個區塊）」, 「（N 個區塊，M 個已隱藏）」 or 「（N 個區塊，已全部隱藏）」. Thumbnail hints SHALL be shown in the panel's own dark hint box above the box rather than as a browser tooltip. Every block listed in a sticky entry SHALL show the pin in the category list and SHALL describe its column as sticking to the screen.

#### Scenario: Sticky sidebar on T11 (AC-42)

- **WHEN** the panel is opened on T11
- **THEN** the screen thumbnail has three boxes, the right column's box has a hint of the column name followed by 「（N 個區塊）」 with N the number of blocks in that column, and every block of the right column shows the pin in the list

#### Scenario: Hide blocks of the sticky sidebar one by one

- **WHEN** on T11 the blocks 「篩選」, 「授權」 and 「支持這個專案」 of the sticky right column are hidden one at a time with the scope 「只有此區塊」
- **THEN** after the first block the box is striped over one third of its height and its hint reads 「第 5 段 · 右欄（3 個區塊，1 個已隱藏）」, after the second over two thirds with 「2 個已隱藏」, and after the third the box is drawn as hidden with 「（3 個區塊，已全部隱藏）」

#### Scenario: Hint box on hover

- **WHEN** the pointer rests on a box of the screen thumbnail
- **THEN** the panel's dark hint box shows that box's hint above it, and the box has no browser tooltip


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
### Requirement: Empty state (UI-03)

When the analysis finds no block, the list area SHALL explain that no block was found and SHALL offer a button that enters marquee mode and a 「重新分析」 action that runs the analysis again. When the repeated analysis finds blocks, the list SHALL replace the empty state.

#### Scenario: Blank page

- **WHEN** the panel opens on a page whose body contains no visible content
- **THEN** the list area explains that nothing was found, its button enters marquee mode, and it offers 「重新分析」

#### Scenario: Content arrives after opening

- **WHEN** the panel opens on a blank page, the page then inserts an article with a heading and paragraphs, and the user presses 「重新分析」
- **THEN** the empty state disappears and the list shows the new article's block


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
### Requirement: Analysing state (UI-04)

When an analysis takes longer than 300 ms, the list area SHALL show 「分析中」 until the result is ready and SHALL then replace it with the result without further user action. Analyses that finish within 300 ms SHALL NOT show the analysing state.

#### Scenario: Large page (T3)

- **WHEN** the panel opens on T3 and the analysis takes longer than 300 ms
- **THEN** the list area shows 「分析中」 and later shows the category list

#### Scenario: Small page

- **WHEN** the panel opens on T1
- **THEN** the list never shows 「分析中」

<!-- @trace
source: marquee-and-panel-states
updated: 2026-11-20
code:
  - tests/pages/t9-absolute.html
  - docs/design/11-thumbnail-spec.png
  - docs/design/html/02-after-hide.html
  - docs/design/html/10-sticky-select.html
  - docs/design/06-analyzing.png
  - app/lib.js
  - tests/pages/t11-stats.html
  - docs/design/html/08-narrow-collapsed.html
  - tests/pages/t13-link-paras.html
  - docs/design/08-narrow-collapsed.png
  - tests/pages/t12-cards.html
  - app/content.js
  - docs/頁面整理工具 v1 規格文件.md
  - docs/design/10-sticky-select.png
  - docs/design/html/07-narrow-panel.html
  - tests/pages/t8-float.html
  - docs/design/05-empty-state.png
  - docs/design/html/06-analyzing.html
  - CLAUDE.md
  - docs/design/README.md
  - docs/design/html/05-empty-state.html
  - docs/design/02-after-hide.png
  - tests/fixtures.js
  - docs/實作計畫.md
  - docs/design/html/11-thumbnail-spec.html
  - docs/design/html/09-landing-scope.html
  - docs/adr/0009-page-sections.md
  - app/manifest.json
  - tests/pages/t10-landing.html
  - docs/adr/README.md
  - docs/design/07-narrow-panel.png
  - docs/design/html/01-select-scope.html
  - docs/design/設計工作交接.md
  - app/apply.js
  - docs/design/01-select-scope.png
  - app/analyze.js
  - docs/design/09-landing-scope.png
tests:
  - tests/inject/panel.spec.js
  - tests/inject/analysis.spec.js
  - tests/extension/extension.spec.js
  - tests/inject/layout-ops.spec.js
  - tests/inject/marquee-states.spec.js
  - tests/inject/site-rules.spec.js
-->

---
### Requirement: Keyboard access to thumbnail cells (FR-24)

Every cell of the page thumbnail and the screen thumbnail that selects a block when clicked SHALL be focusable and exposed to assistive technology as a button whose accessible name is the cell's hint text. When such a cell receives focus, the panel SHALL show the same dark hint box that appears on pointer hover, above the cell, and SHALL hide it when focus leaves. `Enter` or the space key on a focused cell SHALL select the cell's block, exactly as a click does. Cells that do nothing when clicked, such as a hidden column or a column without blocks, SHALL NOT be focusable but SHALL keep their accessible name. The thumbnail containers SHALL expose their cells to assistive technology rather than presenting the thumbnail as a single image.

#### Scenario: Select a block from the thumbnail by keyboard

- **WHEN** the user on T1 tabs to the page thumbnail cell of 「熱門新聞（3 則連結）」 and presses `Enter`
- **THEN** the hint box with 「熱門新聞（3 則連結）」 is shown while the cell has focus, and after `Enter` the 「熱門新聞（3 則連結）」 item is selected and expanded

#### Scenario: Hidden column cell is not focusable

- **WHEN** the right column of T1 is hidden and the user tabs through the page thumbnail
- **THEN** focus never lands on the hidden column's cell, and that cell still has an accessible name ending in 「（已隱藏）」

<!-- @trace
source: keyboard-and-panel-sizing
updated: 2026-11-21
code:
  - docs/design/README.md
  - docs/design/17-clear-rules.png
  - docs/design/16-reassign.png
  - docs/design/html/16-reassign.html
  - tests/pages/t13-link-paras.html
  - docs/design/15-marquee-result.png
  - docs/adr/0009-page-sections.md
  - docs/design/22-dark-states.png
  - docs/design/14-marquee-active.png
  - docs/design/20-dark-select.png
  - app/apply.js
  - docs/design/html/02-after-hide.html
  - app/lib.js
  - docs/design/html/06-analyzing.html
  - docs/design/html/19-dark-palette.html
  - docs/design/01-select-scope.png
  - docs/design/13-resize.png
  - docs/design/html/08-narrow-collapsed.html
  - CLAUDE.md
  - docs/design/html/09-landing-scope.html
  - docs/實作計畫.md
  - docs/design/html/10-sticky-select.html
  - docs/design/21-dark-rules.png
  - docs/design/02-after-hide.png
  - docs/design/html/18-other-states.html
  - docs/design/html/17-clear-rules.html
  - docs/design/html/21-dark-rules.html
  - app/analyze.js
  - docs/design/09-landing-scope.png
  - docs/design/18-other-states.png
  - docs/design/05-empty-state.png
  - docs/design/11-thumbnail-spec.png
  - docs/design/html/03-site-rules.html
  - docs/design/19-dark-palette.png
  - tests/pages/t10-landing.html
  - app/content.js
  - docs/design/html/13-resize.html
  - docs/design/html/15-marquee-result.html
  - docs/design/10-sticky-select.png
  - docs/design/07-narrow-panel.png
  - tests/fixtures.js
  - docs/design/html/01-select-scope.html
  - docs/design/html/20-dark-select.html
  - docs/design/08-narrow-collapsed.png
  - tests/pages/t9-absolute.html
  - docs/design/設計工作交接.md
  - docs/design/12-keyboard-focus.png
  - docs/adr/README.md
  - docs/design/html/22-dark-states.html
  - tests/pages/t11-stats.html
  - docs/design/03-site-rules.png
  - docs/design/html/05-empty-state.html
  - tests/pages/t12-cards.html
  - docs/design/html/11-thumbnail-spec.html
  - docs/design/html/12-keyboard-focus.html
  - docs/design/html/14-marquee-active.html
  - docs/design/html/07-narrow-panel.html
  - tests/pages/t8-float.html
  - docs/design/06-analyzing.png
  - docs/頁面整理工具 v1 規格文件.md
  - app/manifest.json
tests:
  - tests/inject/panel.spec.js
  - tests/inject/layout-ops.spec.js
  - tests/inject/marquee-states.spec.js
  - tests/extension/extension.spec.js
  - tests/inject/keyboard-sizing.spec.js
  - tests/inject/analysis.spec.js
  - tests/inject/site-rules.spec.js
-->
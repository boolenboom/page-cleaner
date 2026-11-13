# page-overview Specification

## Purpose

The 「這個頁面」 tab shows the analysis result in the user's own terms: a layout thumbnail, a list grouped by category, per-item state, inline expansion for the selected item, and highlights on the page. It lets a user find a block without understanding HTML (ADR-005).

## Requirements

### Requirement: Category list (FR-08)

The tab SHALL list blocks in four groups in the order 「正文」, 「次要內容」, 「導覽」, 「廣告」. Each group header SHALL show a category icon, the label and the number of blocks, and SHALL append 「 · 已全部隱藏」 when every block in the group is hidden. Each item SHALL show the block name, its position description, its state chips and an eye button. When the 「正文」 group is empty it SHALL show 「未找到明確正文」. When the page has no blocks at all, the list SHALL explain that nothing was found and point to 「框選」.

#### Scenario: Groups on T1

- **WHEN** the panel opens on T1
- **THEN** the group counts are 正文 1, 次要內容 2, 導覽 2, 廣告 2, and 「熱門新聞（3 則連結）」 shows 「右側欄 · 頂端」

#### Scenario: Empty main group (AC-12)

- **WHEN** the panel opens on T5
- **THEN** the 「正文」 group shows `0` and the text 「未找到明確正文」

### Requirement: Item states (UI-08)

A hidden item SHALL be shown with reduced opacity and a line-through name, its eye button SHALL be labelled 「顯示<name>」, and it SHALL carry the chip 「本次」 when the hiding element was hidden during this panel session or 「規則」 otherwise. An item whose element is hidden only because an ancestor is hidden SHALL show the position 「<column> · 隨欄位隱藏」. An item that is stretched, contains a stretched element or sits inside one SHALL carry the chip 「已拉伸」. State SHALL NOT be conveyed by colour alone.

#### Scenario: Mixed states on T1

- **WHEN** the side ad was hidden before the panel opened, the user hides 「相關新聞（3 則連結）」 with its eye button and stretches the article
- **THEN** 「相關新聞（3 則連結）」 is struck through with chip 「本次」, 「側欄廣告 300×250」 has chip 「規則」, and the article has chip 「已拉伸」

#### Scenario: Hidden with its column

- **WHEN** the right column of T1 is hidden before the panel opens
- **THEN** 「熱門新聞（3 則連結）」 shows 「右側欄 · 隨欄位隱藏」 and the layout summary reads 「單欄（已整理）」

### Requirement: Inline expansion (UI-15)

Clicking an item SHALL select it and expand it in place with its operation buttons; clicking the expanded item again SHALL collapse it. At most one item SHALL be expanded at a time. The expanded item currently offers 「隱藏」, 「拉伸」 and 「只保留」, each acting on the block element itself.

#### Scenario: Select two items in a row

- **WHEN** the user clicks 「熱門新聞（3 則連結）」 and then 「相關新聞（3 則連結）」
- **THEN** only 「相關新聞（3 則連結）」 is expanded and shows 「隱藏」, 「拉伸」, 「只保留」

### Requirement: Layout thumbnail (FR-24)

The tab SHALL show the layout name, the column and block counts, and a thumbnail with the header column as a top band, the side-by-side columns in a row with widths proportional to their real widths, and the footer column as a bottom band. Top-level blocks SHALL appear as chips coloured by category; hidden blocks SHALL be striped and struck through; a fully hidden column SHALL collapse to a narrow striped strip; the selected block SHALL be outlined; the column in the current scope SHALL have a dashed outline. Clicking a chip SHALL select and expand the matching list item.

#### Scenario: Thumbnail on T1

- **WHEN** the panel opens on T1
- **THEN** the summary reads 「雙欄文章頁」 and 「4 個欄位 · 7 個區塊」, the top band reads 「頁首」, the main column shows 「文章」 and 「相關新聞」, the right column shows 「熱門新聞」 and 「廣告」, and the bottom band reads 「頁尾」

#### Scenario: Select from the thumbnail (AC-31)

- **WHEN** the user clicks 「熱門新聞」 in the thumbnail
- **THEN** 「熱門新聞（3 則連結）」 is selected and expanded in the list

### Requirement: Page highlights (FR-07, UI-07)

The panel SHALL draw three kinds of highlight on the page that follow scrolling: hover (2 px dashed blue) for the block under the pointer in the list or thumbnail, selected (3 px solid orange) for the expanded block, and scope (2 px dashed orange with diagonal hatching and a label 「作用範圍：<name>」) for the current operation scope. The three SHALL be distinguishable in a grayscale screenshot. Highlights SHALL NOT be drawn for hidden elements.

#### Scenario: Hover follows scrolling (AC-10)

- **WHEN** the pointer rests on 「相關新聞（3 則連結）」 in the list and the page scrolls by 200 px
- **THEN** the hover highlight surrounds the related-news element before and after the scroll, and disappears when the pointer leaves the panel

#### Scenario: Three highlights at once

- **WHEN** a block is selected, the right column is set as scope, and another block is hovered
- **THEN** the hover box is dashed 2 px blue, the selected box is solid 3 px orange, the scope box is dashed 2 px orange with hatching and the label 「作用範圍：右側欄」

### Requirement: No technical structure in the tab (UI-14)

No text, tooltip or accessible label anywhere in the 「這個頁面」 tab, including expanded items, SHALL contain an HTML tag name, CSS selector syntax, or an id or class name used on the page.

#### Scenario: All test pages (AC-09)

- **WHEN** the panel opens on each of T1 to T7 and every item is expanded in turn
- **THEN** the tab's visible text and its `title` and `aria-label` attributes contain no tag name, selector character, or page id or class name

### Requirement: Marquee adds a custom block (FR-03)

Pressing 「框選」 SHALL cover the page with a crosshair shield; dragging SHALL draw a rectangle and, on release, take the nearest common ancestor of the elements under the rectangle. If that element is already a block it SHALL be selected; otherwise it SHALL be added to 「次要內容」 as a custom block named after its first heading or 「<column>的自訂區塊」, with position 「<column> · 框選加入」, and selected. `Esc` SHALL cancel and report 「已取消框選」.

#### Scenario: Cancel with Esc (AC-05)

- **WHEN** the user presses 「框選」 and then `Esc`
- **THEN** the shield disappears, the status line reads 「已取消框選」, and the list is unchanged

#### Scenario: Frame the byline on T1

- **WHEN** the user drags a rectangle around the article byline on T1
- **THEN** 「次要內容」 grows to 3 items and 「主欄的自訂區塊」 is selected with position 「主欄 · 框選加入」

# page-analysis Specification

## Purpose

The analysis core (`app/analyze.js`, `window.DCAnalyze`) reads the rendered page and produces layout columns and named, categorised blocks without touching the page or the panel. Every other capability builds on its output, so it must work locally, quickly, and in words a non-technical user understands.

## Requirements

### Requirement: Automatic analysis (FR-04)

The panel SHALL analyse the whole page when it opens and each time it is reopened. While the panel is open, it SHALL re-analyse after a 500 ms debounce when the URL changes (including `history.pushState` and back/forward navigation), when the detected main content element leaves the document, or when any column element leaves the document. Isolated insertions that leave those elements in place SHALL NOT trigger re-analysis.

#### Scenario: Open on T1 (AC-06)

- **WHEN** the user opens the panel on T1 without any other action
- **THEN** the analysis result is available within 2 seconds and the layout summary reads 「4 個欄位 · 7 個區塊」

#### Scenario: SPA navigation on T4

- **WHEN** the panel is open on T4 and the page navigates to article 2 with `pushState`, then goes back
- **THEN** the main block name contains 「第 2 篇」 within 2 seconds, and contains 「第 1 篇」 again after going back

#### Scenario: Ad inserted on T4

- **WHEN** the panel is open on T4 and the page inserts one new ad
- **THEN** the analysis result object is unchanged after 800 ms

---
### Requirement: Layout column detection (FR-05)

The analysis SHALL find the largest container whose visible, in-flow children sit side by side (each at least 150 px tall and 100 px wide, the container at least 40 % of the viewport width) and SHALL report each such child as a column. The column containing the main content SHALL be 「主欄」; columns to its left and right SHALL be 「左側欄」 and 「右側欄」, numbered when there is more than one on a side. Elements before the container in document order SHALL form a header column (「頁首」 when it contains a header or navigation landmark, otherwise 「上方區域」), and elements after it a footer column (「頁尾」 when it contains a footer landmark, otherwise 「下方區域」). When no side-by-side container exists, the largest top-level element SHALL be the only main column. Each column SHALL record its page-coordinate rectangle, width, layout kind (flex, grid, float, absolute, other, single, band), and for side columns the width released to the main column when hidden: the column width plus the gap towards the main column, or 0 for absolute layouts. Elements hidden by this extension SHALL still be detected as they would appear unhidden.

#### Scenario: Two-column flex page (AC-07)

- **WHEN** T1 is analysed
- **THEN** the columns are 「頁首」, 「主欄」, 「右側欄」, 「頁尾」, the main column is 620 px wide and the right column 300 px wide (within 4 px), and hiding the right column releases 330 px so the main column can reach 950 px

#### Scenario: Three-column grid page (AC-08)

- **WHEN** T2 is analysed
- **THEN** three side-by-side columns 「左側欄」 (240 px), 「主欄」 (640 px), 「右側欄」 (240 px) are detected with layout kind grid, and the middle column contains the main content

#### Scenario: Column already hidden by the extension

- **WHEN** the right column of T1 carries `data-dc-hidden` and the page is analysed
- **THEN** the four columns are still detected, the right column is still 300 px wide, and the right column is still hidden after analysis

---
### Requirement: Block segmentation and naming (FR-06)

Within each column the analysis SHALL split elements into blocks, stopping at the main content element, header/footer/navigation landmarks, forms, sections that start with a heading, repeated lists or card grids, and ads. Ads inside a block SHALL be reported as separate blocks that reference the enclosing block. Block names SHALL be chosen in this order: 「文章｜」 plus the main heading for main content; for ads, a location prefix (「側欄」, 「文中」, 「頁首」, 「頁尾」) plus 「廣告」 and the IAB size when it matches; for landmarks, 「頁首選單（N 個連結）」, 「頁尾」 or 「導覽選單（N 個連結）」; for repeated lists, the item or link count; otherwise the heading text, with 「（N 則連結）」 appended for link-heavy blocks; then the content type with a count; and finally a position description. Each block SHALL also carry a position description of the form 「<column> · <detail>」.

#### Scenario: Block names on T1 (AC-09)

- **WHEN** T1 is analysed
- **THEN** the blocks are, in order: 「頁首選單（4 個連結）」, 「文章｜研究團隊發現新的珊瑚復育方法」, 「文中廣告」, 「相關新聞（3 則連結）」, 「熱門新聞（3 則連結）」, 「側欄廣告 300×250」, 「頁尾」

##### Example: position descriptions on T1

| Block | Position |
| --- | --- |
| 熱門新聞（3 則連結） | 右側欄 · 頂端 |
| 文中廣告 | 主欄 · 文章第 2 段後 |
| 頁首選單（4 個連結） | 頁首 · 固定在頂端 |
| 頁尾 | 頁尾 · 版權資訊 |
| 相關新聞（3 則連結） | 主欄 · 文章下方 |

#### Scenario: Large card grid on T3

- **WHEN** T3 with 2500 generated cards is analysed
- **THEN** the cards form one block named 「2500 個項目」 and the page yields fewer than 20 blocks

---
### Requirement: Main content detection (FR-09)

The analysis SHALL run Readability on a clone of the document, map the first and last extracted paragraphs back to page elements, and use their nearest common ancestor as the main content. It SHALL report no main content when Readability extracts fewer than 2 paragraphs of at least 30 characters or fewer than 150 characters in total.

#### Scenario: Article page (AC-11)

- **WHEN** T1 is analysed
- **THEN** the 「正文」 category holds exactly one block, the article

#### Scenario: List page (AC-12)

- **WHEN** T5 is analysed
- **THEN** no main content is reported, the 「正文」 category is empty, and no error is thrown

---
### Requirement: Ad detection (FR-10)

An element that is not the main content or its ancestor SHALL be classified as an ad when its id or class contains an ad keyword (reason 「名稱含廣告關鍵字」), it is a cross-origin iframe (「來自其他網站的嵌入內容」), its size matches an IAB standard size within 2 px (「標準廣告尺寸」), or it has a direct child whose whole text is a short ad label such as 「廣告」 or 「Sponsored」 (「含「廣告」標記文字」). Only the outermost matching element SHALL be reported.

#### Scenario: Ads on T1 (AC-13)

- **WHEN** T1 is analysed
- **THEN** the 「廣告」 category holds the 300×250 side ad (reason 「標準廣告尺寸」) and the in-article ad (reason 「含「廣告」標記文字」)

---
### Requirement: Navigation and secondary content (FR-11)

Header, footer and navigation landmarks SHALL be classified as 「導覽」, as SHALL headingless blocks that are almost entirely links when they sit in a header or footer column or reach 90 % link text. Every other block that is neither main content nor an ad SHALL be 「次要內容」, with a reason such as 「有標題的連結清單，不在正文欄」 or 「連結文字佔 N%，位於正文之後」.

#### Scenario: Navigation and secondary blocks on T1 (AC-14)

- **WHEN** T1 is analysed
- **THEN** 「頁首選單（4 個連結）」 and 「頁尾」 are 「導覽」, and 「熱門新聞（3 則連結）」 and 「相關新聞（3 則連結）」 are 「次要內容」

---
### Requirement: User-facing analysis text (UI-14)

Column names, block names, position descriptions, reasons and the layout name SHALL NOT contain HTML tag names, CSS selector syntax, or any id or class name used on the page.

#### Scenario: All test pages

- **WHEN** each of T1 to T7 is analysed
- **THEN** none of the user-facing strings contains a tag name such as `div` or `aside`, a selector character such as `#` or `>`, or a page id or class name

---
### Requirement: Analysis performance (NFR-01)

Analysing a page SHALL complete within 1.5 seconds on a mid-range laptop for pages up to 2000 nodes, and the analysis SHALL NOT make any network request.

#### Scenario: Large page (T3)

- **WHEN** T3 with more than 10 000 elements is analysed
- **THEN** the analysis reports a duration under 1500 ms

---
### Requirement: Main content narrowed to one section (FR-05, FR-09)

When the main content element found through Readability contains two or more section candidates, the analysis SHALL narrow the main content to the section candidate holding the most characters of the article paragraphs, taking the earlier section on a tie; a paragraph SHALL count only when the page element holding it is not mostly link text (link text below 50 % of its text). The narrowed main content element SHALL be the common ancestor of the first and last article paragraphs found inside that section, or the parent of the paragraph when only one is found. Sections SHALL then be determined again with the narrowed element. When a side-by-side container lies inside the main content element or is the main content element itself, the analysis SHALL NOT split the main-content section into columns at that container. When no section candidate holds any counted paragraph (every article paragraph is mostly link text, or none can be found on the page), the narrowing SHALL fail and the analysis SHALL report that no clear main content was found, exactly as when Readability finds none: no column is 「主欄」, the main group is empty, the layout name is 「N 段頁面」, and the status bar reports 「未找到明確正文」. Whenever main content is found, exactly one column SHALL have the role main and be named 「主欄」, the main content SHALL be a block of that column, and the layout name SHALL end with 「文章頁」.

#### Scenario: Article paragraphs spread over the hero and a stats row (AC-40)

- **WHEN** T11, whose article paragraphs start in the hero area and continue in four stat cards, is analysed
- **THEN** the stats section is the single column 「主欄」, the main group has exactly one block and it lies in that column, the hero area is still one block with position 「第 2 段 · 主視覺」, and the layout name is 「單欄文章頁」

#### Scenario: Article paragraphs that are all link text

- **WHEN** T13, whose article paragraphs are spread over two sections and each consists mostly of one link, is analysed
- **THEN** no clear main content is reported, no column is named 「主欄」, the main group is empty, the layout name is 「4 段頁面」, and the panel status bar ends with 「未找到明確正文」

#### Scenario: Main content inside one column is unchanged

- **WHEN** T1 and T2 are analysed
- **THEN** the columns, block names and layout names are the same as before this change


<!-- @trace
source: iconoir-analysis-fixes
updated: 2026-11-20
code:
  - app/content.js
  - tests/pages/t13-link-paras.html
  - CLAUDE.md
  - tests/pages/t11-stats.html
  - app/analyze.js
  - tests/pages/t10-landing.html
  - tests/pages/t12-cards.html
  - docs/頁面整理工具 v1 規格文件.md
tests:
  - tests/inject/analysis.spec.js
  - tests/inject/panel.spec.js
-->

---
### Requirement: Large text opening a card names the block (FR-06)

An element whose first sizeable visible child (at least 8 px tall and 400 px² in area) is a visual heading, and which has at least one more sizeable visible child after it, SHALL be treated like an element that starts with a heading: it SHALL be one block and SHALL NOT be split further. A visual heading SHALL be an element that is not a heading element and contains no heading element, is not an image, media, embedded, form-control, table or preformatted element (a paragraph is allowed), has at most 40 characters of text, and has a computed font size of at least 24 px and at least 1.5 times the font size of the enclosing element. When a block has no heading element, its name SHALL use the visual heading text, shortened to its first 24 characters followed by 「…」 when longer; this naming SHALL apply even when the visual heading is the block's only sizeable child.

#### Scenario: Stat cards without heading elements (AC-41)

- **WHEN** T12, with four side-by-side stat cards each made of a 52 px number and a 14 px description, is analysed
- **THEN** each card is exactly one block, the blocks are named 「1,671」, 「100%」, 「738K」 and 「4.6K」 in that order, and no block name ends with 「的區塊」

#### Scenario: Long large text is shortened

- **WHEN** T12 is analysed and its notice box opens with a 28 px line of 30 characters followed by a 14 px description
- **THEN** the notice box is one block named by the first 24 characters of that line followed by 「…」


<!-- @trace
source: iconoir-analysis-fixes
updated: 2026-11-20
code:
  - app/content.js
  - tests/pages/t13-link-paras.html
  - CLAUDE.md
  - tests/pages/t11-stats.html
  - app/analyze.js
  - tests/pages/t10-landing.html
  - tests/pages/t12-cards.html
  - docs/頁面整理工具 v1 規格文件.md
tests:
  - tests/inject/analysis.spec.js
  - tests/inject/panel.spec.js
-->

---
### Requirement: One screen entry per sticky element (FR-24)

The screen positions SHALL contain one entry per outermost sticky element inside a column, not one per block: the entry's rectangle SHALL be where that sticky element sticks, computed as for a sticky block, and the entry SHALL list the identifiers of every block inside that sticky element in document order, with the first of them as the entry's block. A fixed block SHALL remain one entry listing only itself. Every block inside a sticky element SHALL still be treated as sticky.

#### Scenario: Sticky sidebar holding several blocks (AC-42)

- **WHEN** T11, whose right column is sticky and holds several blocks, is analysed at a 1440 × 900 viewport
- **THEN** the screen positions contain exactly three entries, for the sticky header, the sticky search bar and the sticky right column; the right column's entry lists every block of that column and its rectangle has the column's width and height

#### Scenario: Single sticky header

- **WHEN** T1 is analysed
- **THEN** the only screen entry is the sticky header, listing only the 「頁首選單（4 個連結）」 block

<!-- @trace
source: iconoir-analysis-fixes
updated: 2026-11-20
code:
  - app/content.js
  - tests/pages/t13-link-paras.html
  - CLAUDE.md
  - tests/pages/t11-stats.html
  - app/analyze.js
  - tests/pages/t10-landing.html
  - tests/pages/t12-cards.html
  - docs/頁面整理工具 v1 規格文件.md
tests:
  - tests/inject/analysis.spec.js
  - tests/inject/panel.spec.js
-->
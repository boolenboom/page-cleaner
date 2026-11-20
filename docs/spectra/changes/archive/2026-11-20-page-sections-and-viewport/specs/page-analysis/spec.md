## MODIFIED Requirements

### Requirement: Layout column detection (FR-05)

The analysis SHALL describe the page as sections stacked from top to bottom, each holding one or more columns. Sections SHALL be the visible, in-flow children of the outermost element that has more than one such child (reached from the body by passing through single-child wrappers); a section candidate SHALL be replaced by its own in-flow children when it does not contain the main content element, is not a header or footer landmark, its children do not sit side by side, and at least two of its children are 150 px tall or taller. Fixed and absolutely positioned elements SHALL NOT form sections. Within each section the analysis SHALL find the largest container whose visible, in-flow children sit side by side (each at least 150 px tall and 100 px wide, the container at least 40 % of the viewport width) and SHALL report each such child as a column; a section without such a container, or a section that is itself a hero area, SHALL be one column.

Column names SHALL depend on the section. In the section that contains the main content, the column containing the main content SHALL be 「主欄」 and columns to its left and right SHALL be 「左側欄」 and 「右側欄」, numbered when there is more than one on a side; when that section has no side-by-side container, it SHALL be the single 「主欄」. The first section SHALL be 「頁首」 when it is or contains a header or navigation landmark and does not contain the main content, and the last section SHALL be 「頁尾」 when it is or contains a footer landmark and does not contain the main content. Every other section SHALL be numbered by its position among all sections from the top, counting 頁首 and 頁尾: a single-column section SHALL be 「第 N 段」, and its columns SHALL be 「第 N 段 · 左欄」, 「第 N 段 · 中欄」 and 「第 N 段 · 右欄」 for two or three columns (two columns use 左欄 and 右欄), or 「第 N 段 · 第 K 欄」 when there are more than three. Only columns of the main-content section SHALL have the roles main and side; the 頁首 and 頁尾 sections SHALL have the roles header and footer; all other columns SHALL have the role section.

Each section SHALL record its position number, name, page-coordinate rectangle and its columns in left-to-right order. Each column SHALL record its section, page-coordinate rectangle, width, layout kind (flex, grid, float, absolute, other, single), and for side columns the width released to the main column when hidden: the column width plus the gap towards the main column, or 0 for absolute layouts. The layout name SHALL be 「單欄」, 「雙欄」 or 「三欄」 (or 「N 欄」) by the number of columns in the main-content section followed by 「文章頁」; when no main content is found it SHALL be 「N 段頁面」 with N the number of sections. Elements hidden by this extension SHALL still be detected as they would appear unhidden.

#### Scenario: Two-column flex page (AC-07)

- **WHEN** T1 is analysed
- **THEN** the columns are 「頁首」, 「主欄」, 「右側欄」, 「頁尾」 in three sections, the main column is 620 px wide and the right column 300 px wide (within 4 px), and hiding the right column releases 330 px so the main column can reach 950 px

#### Scenario: Three-column grid page (AC-08)

- **WHEN** T2 is analysed
- **THEN** three side-by-side columns 「左側欄」 (240 px), 「主欄」 (640 px), 「右側欄」 (240 px) are detected with layout kind grid in one section, and the middle column contains the main content

#### Scenario: Column already hidden by the extension

- **WHEN** the right column of T1 carries `data-dc-hidden` and the page is analysed
- **THEN** the four columns are still detected, the right column is still 300 px wide, and the right column is still hidden after analysis

#### Scenario: Stacked landing page (AC-35)

- **WHEN** T10 is analysed
- **THEN** there are 6 sections, 9 columns and 11 blocks, no column is named 「主欄」 or 「側欄」, section 2 is a single column although its hero area holds the heading text and an icon grid side by side, and the layout name is 「6 段頁面」

##### Example: sections on T10

| Section | Columns |
| --- | --- |
| 1 | 頁首 |
| 2 | 第 2 段 |
| 3 | 第 3 段 · 左欄, 第 3 段 · 中欄, 第 3 段 · 右欄 |
| 4 | 第 4 段 |
| 5 | 第 5 段 · 左欄, 第 5 段 · 右欄 |
| 6 | 頁尾 |

### Requirement: Block segmentation and naming (FR-06)

Within each column the analysis SHALL split elements into blocks, stopping at the main content element, header/footer/navigation landmarks, forms, sections that start with a heading, hero areas, repeated lists or card grids, and ads. A hero area SHALL be an element that starts within the first 1.5 viewport heights of the page, contains an `h1` or a first heading at least 28 px in font size, has at most 600 characters of text, and contains at least one link or button besides that heading; it SHALL be one block even when decorative or wrapper elements come before the heading or other content sits beside the heading, and its position description SHALL be 「<column> · 主視覺」. Ads inside a block SHALL be reported as separate blocks that reference the enclosing block. Block names SHALL be chosen in this order: 「文章｜」 plus the main heading for main content; for ads, a location prefix (「側欄」, 「文中」, 「頁首」, 「頁尾」) plus 「廣告」 and the IAB size when it matches; for landmarks, 「頁首選單（N 個連結）」, 「頁尾」 or 「導覽選單（N 個連結）」; for repeated lists, the item or link count; otherwise the heading text, with 「（N 則連結）」 appended for link-heavy blocks; then the content type with a count; and finally a position description. Each block SHALL also carry a position description of the form 「<column> · <detail>」.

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

#### Scenario: Hero area stays whole (AC-36)

- **WHEN** T10 is analysed
- **THEN** the hero area of section 2, with its decorative background, heading, description, three buttons and icon grid, is exactly one block named 「一千多個免費圖示，任你使用」 with position 「第 2 段 · 主視覺」

##### Example: block names on T10

| Block | Category | Position |
| --- | --- | --- |
| 頁首選單（5 個連結） | 導覽 | 頁首 · 固定在頂端 |
| 一千多個免費圖示，任你使用 | 次要內容 | 第 2 段 · 主視覺 |
| 100% 免費 | 次要內容 | 第 3 段 · 左欄 |
| 1,500+ 個圖示 | 次要內容 | 第 3 段 · 中欄 |
| 每週更新 | 次要內容 | 第 3 段 · 右欄 |
| 在任何專案中使用 | 次要內容 | 第 4 段 |
| 48 個項目 | 次要內容 | 第 5 段 · 左欄 |
| 最近更新（6 則連結） | 次要內容 | 第 5 段 · 右欄 |
| 線上客服 | 次要內容 | 畫面右下角 · 固定 |
| Cookie 通知 | 次要內容 | 畫面底部 · 固定 |
| 頁尾 | 導覽 | 頁尾 · 版權資訊 |

## ADDED Requirements

### Requirement: Screen positions of fixed and sticky elements (FR-24)

The analysis SHALL report the viewport size and screen entries for the blocks whose element is fixed to the viewport or is sticky (its own position, or that of an ancestor inside its column, is sticky), each with a rectangle in viewport coordinates and whether it is sticky; a fixed block SHALL be one entry, and blocks inside the same sticky element SHALL share one entry as defined by 「One screen entry per sticky element」. A fixed block's rectangle SHALL be its current viewport rectangle; a sticky block's rectangle SHALL be where it sticks: its current left and size, placed at its `top` offset, or at the viewport bottom minus its `bottom` offset when `top` is auto. Sticky blocks SHALL keep their column and position in the page; fixed blocks SHALL belong to no column. A fixed block's position description SHALL name the screen area it occupies followed by 「 · 固定」: 「畫面頂端」 or 「畫面底部」 for a band spanning at least half the viewport width along that edge, otherwise 「畫面左上角」, 「畫面右上角」, 「畫面左下角」, 「畫面右下角」 or 「畫面中央」 by the quadrant or centre that holds the block's centre.

#### Scenario: Fixed and sticky elements on T10

- **WHEN** T10 is analysed at a 1440 × 900 viewport
- **THEN** the viewport entry is 1440 × 900 and lists 「頁首選單（5 個連結）」 at y 0 marked sticky, 「線上客服」 with position 「畫面右下角 · 固定」 and 「Cookie 通知」 with position 「畫面底部 · 固定」, both not sticky

#### Scenario: Sticky header on T1

- **WHEN** T1 is analysed
- **THEN** 「頁首選單（4 個連結）」 is listed as sticky at y 0 and is still the block of the 「頁首」 column

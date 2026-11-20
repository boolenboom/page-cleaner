## MODIFIED Requirements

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

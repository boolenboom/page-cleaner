## MODIFIED Requirements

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

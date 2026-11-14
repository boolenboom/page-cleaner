## MODIFIED Requirements

### Requirement: Stretch (FR-13)

Stretching SHALL act on the column that contains the main content, not on an arbitrary block. The main column SHALL absorb the space released by hidden neighbouring columns: for flex layouts it SHALL become `flex: 1 1 auto` with automatic width, for grid layouts it SHALL span the tracks freed by hidden columns, and for float or margin-based layouts its float, fixed width and the margin reserved for a hidden sidebar SHALL be cleared. Stretching SHALL NOT widen any element beyond the width of the container that holds the columns, and SHALL NOT produce a horizontal scrollbar. When the main column's layout kind is absolute, stretching SHALL be refused with an explanation in the status line. All style changes SHALL be inline `!important` styles that are fully restorable.

#### Scenario: Hide the right column on T1 (AC-16)

- **WHEN** the user selects 「熱門新聞（3 則連結）」 and presses 「隱藏右側欄」
- **THEN** the right column is hidden, the main column becomes 950 px wide (within 4 px), and the page has no horizontal scrollbar

#### Scenario: Stretch stays inside the container

- **WHEN** the right column of T1 is hidden and the user stretches the article
- **THEN** the main column is at most as wide as the container that held both columns (950 px), not as wide as the viewport

### Requirement: Keep only (FR-15)

「只保留」 SHALL act on the current scope: it SHALL hide every sibling of the scope element and of each of its ancestors up to `body`, leaving the scope element and its own contents visible.

#### Scenario: Keep only the article (AC-18)

- **WHEN** the user selects the article on T1 (scope 「只有此區塊」) and presses 「只保留」
- **THEN** the header, the right column, related news and the footer are hidden, while the article and the in-article ad remain displayed

## ADDED Requirements

### Requirement: Operation scope (FR-22)

When a block is selected the panel SHALL offer two scopes: 「只有此區塊」 and 「整個<column name>」. The default SHALL be 「只有此區塊」 when the block's column contains the main content, and the whole column otherwise. Blocks that belong to no column SHALL only offer 「只有此區塊」. 「隱藏」 and 「只保留」 SHALL act on the current scope.

#### Scenario: Default for the article (AC-29)

- **WHEN** the user selects the article on T1
- **THEN** the scope is 「只有此區塊」

#### Scenario: Default for a sidebar block

- **WHEN** the user selects 「熱門新聞（3 則連結）」 on T1
- **THEN** the scope is 「整個右側欄」 and the primary button reads 「隱藏右側欄」

#### Scenario: Switch to the block only

- **WHEN** the user selects 「熱門新聞（3 則連結）」, switches the scope to 「只有此區塊」 and presses 「隱藏」
- **THEN** only the popular-news element is hidden and the right column keeps its 300 px width

### Requirement: Hiding a side column expands the main column (FR-13, ADR-006)

Hiding a side column whose layout can release space SHALL also stretch the main column in the same operation. That operation SHALL be one undo step, and SHALL be reported in the status line as both changes, for example 「已隱藏右側欄，正文欄擴展到 950px」.

#### Scenario: Undo the column hide

- **WHEN** the user hides the right column of T1 and presses 「復原」 once
- **THEN** the right column is displayed again and the main column is 620 px wide again

### Requirement: Impact preview (FR-23)

Before an operation runs, the page SHALL highlight the current scope. When the scope is a whole column, the page SHALL draw the scope highlight around the column with the label 「作用範圍：<column name>」. When the scope is the block itself, the selected highlight SHALL mark the scope and no separate scope highlight or label SHALL be drawn, because both would surround the same element. The expanded item SHALL state the current width of the block's column and list the other blocks in the same column with their hidden state. For a column scope it SHALL show the expected space change: for a side column whose space the main column can absorb, 「隱藏後正文欄可從 <current>px 擴展到 <expanded>px」; for a header or footer column, 「隱藏後下方內容上移」; when the layout cannot be expanded (absolute positioning, or a grid whose tracks do not match its columns), 「這個版面無法自動擴展，只會隱藏」 and no width is promised.

#### Scenario: Preview the right column (AC-30)

- **WHEN** the user selects 「熱門新聞（3 則連結）」 on T1 without running an operation
- **THEN** the page shows the scope highlight around the right column with 「作用範圍：右側欄」, the panel says the right column is 300 px wide and also contains 「側欄廣告 300×250」, and shows 「隱藏後正文欄可從 620px 擴展到 950px」

#### Scenario: Block scope uses the selected highlight

- **WHEN** the user selects the article on T1, whose scope defaults to 「只有此區塊」
- **THEN** the article has the selected highlight and no scope highlight or 「作用範圍」 label is drawn

#### Scenario: Grid that cannot expand

- **WHEN** the T2 grid has more tracks than columns and the user selects the left column
- **THEN** the preview reads 「這個版面無法自動擴展，只會隱藏」, and hiding the left column hides it without stretching the main column or marking it 「已拉伸」

### Requirement: Reading measure (FR-14, ADR-008)

When the main column is stretched, text paragraphs, list items, block quotes and headings inside it SHALL be limited to a line length of 45em and centred, while images, figures, videos, tables and code blocks SHALL keep the full column width. The expanded main item SHALL offer a control to turn the limit off and on; the limit SHALL be restored together with the stretch on undo.

#### Scenario: Stretch with the limit (AC-17)

- **WHEN** the right column of T1 is hidden and the article is stretched
- **THEN** every article paragraph is at most 45em wide and horizontally centred in the article, and the related-news grid uses the full main column width

#### Scenario: Turn the limit off

- **WHEN** the article is stretched and the user turns the reading measure off
- **THEN** article paragraphs use the full main column width

### Requirement: Framework pages keep working (NFR-05)

Hiding blocks and stretching on pages rendered by React or similar frameworks SHALL NOT cause console errors and SHALL keep links, buttons and forms working.

#### Scenario: React page (AC-27)

- **WHEN** on T6 the user hides the right column, stretches the main column, then clicks the like button, submits the comment form and follows a navigation link
- **THEN** no new console error appears, the like count increases, the comment appears with 「已送出 1 則」, and the current navigation label updates

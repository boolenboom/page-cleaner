## MODIFIED Requirements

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

---

### Requirement: Empty state (UI-03)

When the analysis finds no block, the list area SHALL explain that no block was found and SHALL offer a button that enters marquee mode and a 「重新分析」 action that runs the analysis again. When the repeated analysis finds blocks, the list SHALL replace the empty state.

#### Scenario: Blank page

- **WHEN** the panel opens on a page whose body contains no visible content
- **THEN** the list area explains that nothing was found, its button enters marquee mode, and it offers 「重新分析」

#### Scenario: Content arrives after opening

- **WHEN** the panel opens on a blank page, the page then inserts an article with a heading and paragraphs, and the user presses 「重新分析」
- **THEN** the empty state disappears and the list shows the new article's block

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

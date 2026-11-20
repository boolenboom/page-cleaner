## ADDED Requirements

### Requirement: Keyboard operation (UI-09)

Each item row of the category list SHALL be focusable, with exactly one row of each category group in the tab order at a time, so that pressing `Tab` on a group's 「全部隱藏」 or 「全部顯示」 button moves focus to a row of that group; that row SHALL be the group's last focused row, else its expanded row, else its first row. While focus is inside the category list, the down and up arrow keys SHALL move focus to the next and previous item row without selecting it, across groups, and SHALL stop at the first and last row. On a group's 「全部隱藏」 or 「全部顯示」 button, the down arrow key SHALL move focus to the group's first row and the up arrow key to the previous group's last row. `Enter` or the space key SHALL select and expand the focused item. `H`, `S` and `F` without modifier keys SHALL act exactly like pressing the expanded item's first operation button, its 「拉伸」 button and its 「只保留」 button respectively; when the expanded item's target is hidden its first button is 「顯示」, so `H` SHALL show the target. When no item is expanded or the corresponding button is disabled, these keys SHALL do nothing. `Ctrl+Z`, or `⌘+Z` on macOS, SHALL act like the 「復原」 button. After any of these operations focus SHALL remain on the same item row.

The expanded item's first operation button SHALL show the keycap `H`, 「拉伸」 the keycap `S`, and 「只保留」 the keycap `F`. The eye buttons inside item rows SHALL stay clickable but SHALL NOT be in the tab order. While keyboard focus is in the category list, a hint line listing the keycaps `↑↓`, `Enter`, `H`, `S`, `F` and `Ctrl+Z` with 「移動」, 「選取」, 「隱藏」, 「拉伸」, 「只保留」 and 「復原」 SHALL appear above the undo row, and it SHALL disappear when focus leaves the list. Keyboard focus on list rows, buttons, tabs, scope switches and the thumbnail minimise button SHALL be drawn with a visible focus indicator that does not appear on mouse clicks.

While focus is outside the panel, the panel SHALL NOT intercept, handle or prevent any key event of the page.

#### Scenario: Keyboard only

- **WHEN** the user on T1 tabs into the list, moves with the arrow keys to 「熱門新聞（3 則連結）」, presses `Enter`, presses `H`, and presses `Ctrl+Z`
- **THEN** the right column is hidden after `H` and displayed again after `Ctrl+Z`, and focus is on the 「熱門新聞（3 則連結）」 row after each key

#### Scenario: From a group button into its rows

- **WHEN** focus is on the 「全部隱藏」 button of 「次要內容」 and the user presses `Tab`, or focus is on that button and the user presses the down arrow key
- **THEN** focus moves to the first row of 「次要內容」, and pressing the up arrow key on the 「全部隱藏」 button of 「導覽」 moves focus to the last row of 「次要內容」

#### Scenario: Arrow keys do not select

- **WHEN** focus is on the first row and the user presses the down arrow key
- **THEN** focus moves to the second row, and the selected and expanded item does not change

#### Scenario: H shows a hidden target

- **WHEN** the expanded item's whole column is hidden, so its first button reads 「顯示右側欄」, and the user presses `H` with focus in the list
- **THEN** the right column is displayed again, and the status line reads 「已顯示右側欄」

#### Scenario: Keys without an expanded item

- **WHEN** no item is expanded and the user presses `H`, `S` and `F` with focus on a row
- **THEN** no element of the page is hidden, stretched or kept

#### Scenario: Shortcut hint follows list focus

- **WHEN** the user tabs into the category list and then tabs out of it
- **THEN** the hint line is shown while focus is in the list and hidden after focus leaves it

#### Scenario: Page keys untouched

- **WHEN** focus is in a text field of the page and the user types `H`, `S` and `F` and presses `Ctrl+Z`
- **THEN** the characters appear in the text field and no panel operation runs

### Requirement: Panel size and collapse (UI-10)

The panel SHALL open 400 px wide. A resize handle SHALL appear at the middle of the panel's inner edge (the left edge when the panel is on the right, the right edge when it is on the left) when the pointer is over that edge, and dragging it SHALL resize the panel between 320 px and 600 px, never wider than the viewport minus 24 px. While dragging, the panel SHALL show 「寬 Npx」 with the current width, followed by 「 · 已到最小寬度」 at 320 px or 「 · 已到最大寬度」 at 600 px. The width SHALL last until the panel is closed; the next opening SHALL use 400 px again.

When the viewport is narrower than 900 px, the panel header SHALL show a collapse button labelled 「收合到右側邊緣」 (「收合到左側邊緣」 when the panel is on the left). Collapsing SHALL hide the panel and every page highlight, keep hidden blocks hidden, and leave only an upright button on the same viewport edge that shows the number of blocks hidden on this page and has the accessible name 「展開頁面整理面板，本頁已隱藏 N 個區塊」. Pressing that button SHALL restore the panel with its previous width, selection and undo history, and SHALL move focus to the collapse button. The panel SHALL stay collapsed when the viewport later becomes 900 px or wider, until the user presses the upright button. When the viewport is 900 px or wider, the collapse button SHALL NOT be shown.

#### Scenario: Default width

- **WHEN** the panel opens on a 1440 px wide viewport
- **THEN** the panel is 400 px wide

#### Scenario: Resize limits

- **WHEN** the user drags the panel's inner edge far beyond both limits
- **THEN** the panel width stops at 600 px with the hint 「寬 600px · 已到最大寬度」, and at 320 px with 「寬 320px · 已到最小寬度」

#### Scenario: Resize on the left side

- **WHEN** the panel has been moved to the left edge at 400 px and the user drags its right edge 100 px to the right
- **THEN** the panel is 500 px wide and still touches the left edge

#### Scenario: Collapse on a narrow window

- **WHEN** the viewport is 800 px wide, two blocks are hidden, and the user presses 「收合到右側邊緣」
- **THEN** only an upright button on the right edge remains, its accessible name is 「展開頁面整理面板，本頁已隱藏 2 個區塊」, no highlight is drawn on the page, and pressing it restores the panel with the same width and selected item

#### Scenario: No collapse button on a wide window

- **WHEN** the viewport is 1440 px wide
- **THEN** the panel header has no collapse button

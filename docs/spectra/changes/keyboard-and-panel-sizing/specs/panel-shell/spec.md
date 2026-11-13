## ADDED Requirements

### Requirement: Keyboard operation (UI-09)

While focus is inside the category list, the up and down arrow keys SHALL move focus between items, `Enter` SHALL select and expand the focused item, `H` SHALL hide the current scope, `S` SHALL stretch, `F` SHALL keep only the current scope, and `Ctrl+Z` or `⌘+Z` SHALL undo. While focus is outside the panel, the panel SHALL NOT intercept or prevent any key event of the page.

#### Scenario: Keyboard only

- **WHEN** the user on T1 focuses the list, moves with the arrow keys to 「熱門新聞（3 則連結）」, presses `Enter`, presses `H`, and presses `Ctrl+Z`
- **THEN** the right column is hidden after `H` and displayed again after `Ctrl+Z`

#### Scenario: Page keys untouched

- **WHEN** focus is in a text field of the page and the user types `H`, `S` and `F`
- **THEN** the characters appear in the text field and no panel operation runs

### Requirement: Panel size and collapse (UI-10)

The panel SHALL open 400 px wide and SHALL let the user drag its inner edge to resize it between 320 px and 600 px. When the viewport is narrower than 900 px, the panel SHALL offer collapsing to a small button on the viewport edge, and that button SHALL restore the panel.

#### Scenario: Resize limits

- **WHEN** the user drags the panel edge far beyond both limits
- **THEN** the panel width stops at 600 px and at 320 px

#### Scenario: Collapse on a narrow window

- **WHEN** the viewport is 800 px wide and the user collapses the panel
- **THEN** only a small edge button remains, and pressing it restores the panel

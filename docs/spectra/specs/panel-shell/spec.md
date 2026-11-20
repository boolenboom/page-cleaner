# panel-shell Specification

## Purpose

The panel is the extension's only user interface. This capability covers opening and closing it, where it sits on screen, its fixed structure (header, tabs, status line, undo bar), button availability, operation feedback, and the guarantee that it never disturbs the host page.

## Requirements

### Requirement: Toggle a single panel (FR-01)

The extension SHALL inject the panel when the user presses the toolbar icon or `Alt+Shift+D`, and SHALL toggle the existing panel instead of creating a second one when triggered again. On pages where script injection is not allowed, the extension SHALL log a warning and SHALL NOT show an error to the user.

#### Scenario: Trigger twice (AC-01)

- **WHEN** the panel is closed and the user triggers the toolbar icon or `Alt+Shift+D` twice
- **THEN** the panel appears after the first trigger and disappears after the second, and the page contains exactly one panel host element

#### Scenario: Restricted page (AC-02)

- **WHEN** the user presses the toolbar icon on a `chrome://` page
- **THEN** no panel appears and the background script logs a warning without raising an error

---
### Requirement: Panel side (FR-02)

The panel SHALL open on the right edge of the viewport and SHALL provide a header button that moves it to the left edge and back.

#### Scenario: Switch sides (AC-03)

- **WHEN** the panel is on the right and the user presses the side button twice
- **THEN** the panel moves to the left edge after the first press and returns to the right edge after the second

---
### Requirement: Panel structure (UI-01)

The panel SHALL show, from top to bottom: a header with the title 「頁面整理」, the current hostname, a 「框選」 button, a side button and a close button; a tab bar with 「這個頁面」 and 「網站規則」, where the latter shows the number of saved rules for the hostname. The 「這個頁面」 tab SHALL contain, in order, the layout summary with thumbnail, the category list, a status line, the save prompt when it applies, and an undo bar with 「復原」, 「全部還原」 and 「儲存為網站規則」. The 「網站規則」 tab SHALL contain the rule list defined by the site-rules capability.

#### Scenario: Open on T1

- **WHEN** the user opens the panel on T1 with no saved rules
- **THEN** the header shows 「頁面整理」 and `localhost`, the tabs are 「這個頁面」 (selected) and 「網站規則」 with count `0`, and the thumbnail, list and undo bar appear in that vertical order

#### Scenario: Switch to the site rules tab

- **WHEN** the user selects the 「網站規則」 tab
- **THEN** the category list is hidden and the tab shows the automatic application switch, the rule list and 「清除全部規則」


<!-- @trace
source: readable-site-rules
updated: 2026-11-20
code:
  - docs/design/html/05-empty-state.html
  - docs/design/html/11-thumbnail-spec.html
  - docs/design/html/08-narrow-collapsed.html
  - app/analyze.js
  - tests/pages/t9-absolute.html
  - docs/design/10-sticky-select.png
  - docs/design/html/01-select-scope.html
  - app/apply.js
  - app/lib.js
  - docs/design/html/06-analyzing.html
  - docs/design/09-landing-scope.png
  - app/manifest.json
  - tests/pages/t12-cards.html
  - docs/design/01-select-scope.png
  - docs/design/05-empty-state.png
  - tests/fixtures.js
  - docs/design/11-thumbnail-spec.png
  - docs/design/html/10-sticky-select.html
  - docs/adr/README.md
  - docs/頁面整理工具 v1 規格文件.md
  - docs/design/設計工作交接.md
  - docs/design/02-after-hide.png
  - docs/design/README.md
  - docs/design/html/09-landing-scope.html
  - tests/pages/t10-landing.html
  - tests/pages/t11-stats.html
  - docs/實作計畫.md
  - tests/pages/t13-link-paras.html
  - docs/design/07-narrow-panel.png
  - app/content.js
  - docs/design/html/02-after-hide.html
  - docs/design/08-narrow-collapsed.png
  - docs/design/06-analyzing.png
  - docs/design/html/07-narrow-panel.html
  - docs/adr/0009-page-sections.md
  - CLAUDE.md
  - tests/pages/t8-float.html
tests:
  - tests/inject/panel.spec.js
  - tests/extension/extension.spec.js
  - tests/inject/layout-ops.spec.js
  - tests/inject/site-rules.spec.js
  - tests/inject/analysis.spec.js
-->

---
### Requirement: Button availability (UI-02)

「復原」 and 「全部還原」 SHALL be disabled while the session has no recorded operation. 「儲存為網站規則」 SHALL be disabled while no recorded operation can be saved as a rule. 「清除全部規則」 SHALL be disabled while the hostname has no saved rules. Disabled buttons SHALL NOT react to clicks.

#### Scenario: Fresh panel

- **WHEN** the panel has just opened on a hostname without rules
- **THEN** 「復原」, 「全部還原」, 「儲存為網站規則」 and 「清除全部規則」 are disabled

#### Scenario: After one operation

- **WHEN** the user hides one block
- **THEN** 「復原」, 「全部還原」 and 「儲存為網站規則」 become enabled

---
### Requirement: Operation feedback (UI-05)

After every operation the status line SHALL describe the result using the block or column name, and SHALL explain the reason when an operation cannot be performed.

#### Scenario: Hide a block

- **WHEN** the user hides 「相關新聞（3 則連結）」 on T1
- **THEN** the status line reads 「已隱藏相關新聞（3 則連結）」

#### Scenario: Hide a column

- **WHEN** the user hides the right column of T1
- **THEN** the status line reads 「已隱藏右側欄，正文欄擴展到 950px」

#### Scenario: Undo

- **WHEN** the user presses 「復原」 after stretching the main column
- **THEN** the status line reads 「已復原：拉伸正文欄」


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
### Requirement: Panel does not disturb the page (UI-13, NFR-06)

The panel and its highlight boxes SHALL live in a fixed-position host with an open Shadow DOM, SHALL NOT change the size or position of page elements, and SHALL leave no highlight, mask or marquee on the page after the panel is closed. Page CSS SHALL NOT style panel content and panel CSS SHALL NOT style the page.

#### Scenario: Open and close

- **WHEN** the user opens the panel on T1, selects a block, and closes the panel
- **THEN** every page element keeps the same size and position it had with the panel open, and no highlight box remains visible

---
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

---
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

---
### Requirement: Light and dark mode (NFR-10)

The panel SHALL follow the system colour scheme: it SHALL use the light palette when `prefers-color-scheme` is light and the dark palette from `docs/design/` 19–22 when it is dark. The palette SHALL cover every part of the panel, including the panel surface, text, buttons, category colours, state chips, rule statistics, info bars, tooltips, keycaps, skeletons, the layout thumbnails and the confirmation dialog, and it SHALL also cover what the panel draws over the page: the hover, selection and scope highlights with their label, the rule highlight, and the marquee veil and rectangle. The colours of the page itself SHALL NOT change. In both palettes, text SHALL have a WCAG contrast ratio of at least 4.5:1 against its background, and icons, focus outlines and selection lines SHALL have at least 3:1; disabled buttons are exempt.

#### Scenario: Dark system setting

- **WHEN** the browser reports `prefers-color-scheme: dark` and the panel opens on T1
- **THEN** the panel background is `#1C1E22`, the primary button is `#8AB4F8` with `#0E1B33` text, and every visible text that is not inside a disabled button has a contrast ratio of at least 4.5:1 against its background

#### Scenario: Light system setting

- **WHEN** the browser reports `prefers-color-scheme: light` and the panel opens on T1
- **THEN** the panel background is `#FFFFFF`, the primary button is `#1F5FD6` with white text, and every visible text that is not inside a disabled button has a contrast ratio of at least 4.5:1 against its background

#### Scenario: Page highlights follow the panel palette

- **WHEN** the browser reports `prefers-color-scheme: dark`, the panel is open on T1 and the user selects 「熱門新聞」
- **THEN** the selection outline on the page is `#F0954A`, the scope label has a `#F0954A` background with `#1B1D21` text, and the page's own background colour is unchanged

<!-- @trace
source: dark-mode
updated: 2026-11-21
code:
  - docs/design/html/10-sticky-select.html
  - docs/design/html/21-dark-rules.html
  - docs/design/html/11-thumbnail-spec.html
  - CLAUDE.md
  - app/apply.js
  - docs/design/README.md
  - docs/design/html/19-dark-palette.html
  - docs/design/10-sticky-select.png
  - docs/design/07-narrow-panel.png
  - docs/design/22-dark-states.png
  - docs/design/html/17-clear-rules.html
  - docs/design/html/12-keyboard-focus.html
  - docs/design/html/22-dark-states.html
  - docs/design/html/18-other-states.html
  - docs/design/html/14-marquee-active.html
  - tests/pages/t8-float.html
  - docs/design/14-marquee-active.png
  - docs/design/17-clear-rules.png
  - docs/design/15-marquee-result.png
  - tests/pages/t11-stats.html
  - app/lib.js
  - docs/design/html/15-marquee-result.html
  - docs/design/13-resize.png
  - docs/design/html/13-resize.html
  - tests/pages/t12-cards.html
  - docs/design/05-empty-state.png
  - docs/design/08-narrow-collapsed.png
  - docs/design/html/06-analyzing.html
  - docs/design/html/16-reassign.html
  - tests/fixtures.js
  - docs/design/02-after-hide.png
  - docs/design/16-reassign.png
  - docs/design/18-other-states.png
  - app/content.js
  - docs/design/09-landing-scope.png
  - docs/design/06-analyzing.png
  - docs/design/html/01-select-scope.html
  - docs/實作計畫.md
  - docs/design/html/09-landing-scope.html
  - docs/design/html/05-empty-state.html
  - docs/design/html/20-dark-select.html
  - docs/design/20-dark-select.png
  - docs/design/19-dark-palette.png
  - tests/pages/t10-landing.html
  - docs/design/html/02-after-hide.html
  - docs/design/html/07-narrow-panel.html
  - tests/pages/t9-absolute.html
  - docs/design/12-keyboard-focus.png
  - docs/design/01-select-scope.png
  - docs/design/html/08-narrow-collapsed.html
  - docs/design/03-site-rules.png
  - docs/design/11-thumbnail-spec.png
  - docs/design/html/03-site-rules.html
  - docs/adr/0009-page-sections.md
  - docs/design/21-dark-rules.png
  - app/analyze.js
  - tests/pages/t13-link-paras.html
  - docs/頁面整理工具 v1 規格文件.md
  - docs/design/設計工作交接.md
  - docs/adr/README.md
  - app/manifest.json
tests:
  - tests/extension/extension.spec.js
  - tests/inject/layout-ops.spec.js
  - tests/inject/keyboard-sizing.spec.js
  - tests/inject/analysis.spec.js
  - tests/inject/panel.spec.js
  - tests/inject/site-rules.spec.js
  - tests/inject/dark-mode.spec.js
  - tests/inject/marquee-states.spec.js
-->
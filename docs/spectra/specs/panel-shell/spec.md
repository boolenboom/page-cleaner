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
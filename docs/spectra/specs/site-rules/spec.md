# site-rules Specification

## Purpose

Site rules let a page stay tidy on later visits: the user's operations are stored per hostname and re-applied automatically on every page of that site. This spec describes the current v0.1 rule format (CSS selector plus action); ADR-007 replaces it with human-readable rules.

## Requirements

### Requirement: Save rules (FR-17)

Rules SHALL be stored in `chrome.storage.local` under `dc:<hostname>` as `{ version: 2, paused, rules }`. Each rule SHALL have an id, an action (`hide`, `stretch` or `focus`), a target, a display name, an optional path prefix, a creation time and a last-applied time. The target kind SHALL follow the scope of the saved operation: a group 「全部隱藏」 SHALL produce `{ kind: 'category', category }`; a column scope SHALL produce `{ kind: 'column', role, side, section, name, width, sels }`, where `section` holds the section index, the column position and the number of columns in that section for columns outside the main-content section, and `sels` lists a fallback selector for every element of the column; hiding a side column that also stretches the main column SHALL produce two column rules, one `hide` rule for the side column and one `stretch` rule for the main column, and a `stretch` rule SHALL record whether the reading-width limit was on; a block scope SHALL produce `{ kind: 'block', name, sel, text }`, where `text` is a short text fingerprint. A rule whose target and action equal an existing rule SHALL NOT be added again. When rules in the v0.1 format `[{ sel, action }]` are read, they SHALL be converted to block rules and written back in the new format.

#### Scenario: Three target kinds (AC-21)

- **WHEN** the user on T1 hides all ads with 「全部隱藏」, hides the right column, hides only 「相關新聞（3 則連結）」, and saves the rules
- **THEN** storage holds 4 rules: 「隱藏所有廣告」 (`category`), 「隱藏右側欄」 (`column`, `hide`), 「拉伸正文欄」 (`column`, `stretch`, reading-width limit on) and 「隱藏相關新聞（3 則連結）」 (`block`), and saving again leaves 4 rules

#### Scenario: Keep a multi-element column

- **WHEN** the user on T1 keeps only the header column with 「只保留」 and saves the rules
- **THEN** storage holds one `focus` column rule whose `sels` lists every element of the header column

#### Scenario: Migrate v0.1 rules

- **WHEN** storage holds `[{ sel: '#popular', action: 'hide' }]` for the hostname and a page of that site loads
- **THEN** storage is rewritten as version 2 with one block rule whose `sel` is `#popular` and whose action is `hide`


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
### Requirement: Apply rules automatically (FR-18)

On page load, unless the site's rules are paused, the content script SHALL apply every rule whose path prefix is empty or matches the start of the page path. Column and block rules SHALL take effect within 100 ms after the page finishes loading; category rules SHALL analyse the page first and take effect within 300 ms (NFR-02). Column rules SHALL find their column in the analysis and fall back to `sels`: the main column by role, a side column by role, side and width (within 10 %), a header or footer column by role, and any other column by section index, column position and column count all being equal and width within 10 %. Hide rules SHALL be applied before stretch rules; a stretch rule SHALL stretch the main column only within its original layout container, SHALL apply the reading-width limit when it was recorded as on, and SHALL count as not found when the page has no main column or the main column cannot be stretched. A column hide rule SHALL NOT stretch the main column by itself. Block rules SHALL use `sel` and confirm the text fingerprint. While the page changes, block rules SHALL be re-applied 400 ms after the last change; column and category rules SHALL be re-applied after a fresh analysis only when the change added visible elements, with at least 1 second between two analyses. Each rule that matched an element on a page load SHALL record that load as its last-applied time.

#### Scenario: Column rule on reload (AC-22)

- **WHEN** the site has the rule 「隱藏右側欄」 and T1 is reloaded without opening the panel
- **THEN** the right column is hidden within 100 ms after the load event

#### Scenario: Stretch rule stays within the layout

- **WHEN** the site has the rules 「隱藏右側欄」 and 「拉伸正文欄」 and T1 at 1440 px wide is reloaded without opening the panel
- **THEN** the main column is 950 px wide, not the viewport width, and its paragraphs keep the reading-width limit

#### Scenario: Column rule outside the main-content section

- **WHEN** the site has the rule 「隱藏第 3 段 · 左欄」 and T10 is reloaded without opening the panel
- **THEN** the 「100% 免費」 column is hidden and the other two columns of section 3 stay visible

#### Scenario: Stretch rule without main content

- **WHEN** the site has the rule 「拉伸正文欄」 and a page of the site where no main content is found (T13) is loaded
- **THEN** no element is stretched and the rule is reported as not found on this page

#### Scenario: Category rule and inserted ad (AC-23)

- **WHEN** the site has the rule 「隱藏所有廣告」 and T4 inserts a new 300×250 ad by script
- **THEN** the new ad is hidden within 1 second

#### Scenario: Path restriction (AC-34)

- **WHEN** the rule 「隱藏右側欄」 is limited to `/news/` and the user opens `/about` and then `/news/`
- **THEN** the right column on `/about` stays visible and the right column on `/news/` is hidden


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
### Requirement: Clear rules (FR-20, UI-11)

「清除全部規則」 SHALL open a confirmation inside the panel that states the number of rules to be deleted. On confirmation it SHALL delete the hostname's storage entry, stop the automatic re-apply observer and remove every effect the rules applied to the current page; on cancellation the rules SHALL remain.

#### Scenario: Confirm clearing (AC-25)

- **WHEN** the site has rules and the user presses 「清除全部規則」, confirms, and reloads the page
- **THEN** the page is fully restored and storage holds no entry for the hostname

#### Scenario: Cancel clearing

- **WHEN** the user presses 「清除全部規則」 and cancels
- **THEN** every rule is still stored and listed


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
### Requirement: Site rules tab (FR-19, UI-12)

The 「網站規則」 tab SHALL show the hostname, a switch for automatic application, and how many rules take effect on this page and how many cannot find their target. Each rule SHALL show its action, its display name, its target kind (「依類別」, 「版面欄位」 or 「區塊」) with a short description, and its state on this page. Hovering a rule SHALL highlight its target on the page and expand it to show the applicable pages, the creation time and a collapsed 「技術細節」 section; selectors SHALL appear only inside 「技術細節」. Each rule SHALL be deletable on its own and SHALL be restrictable to the current path prefix.

#### Scenario: Three rules listed (AC-24)

- **WHEN** the site has 3 rules and the user opens the 「網站規則」 tab, deletes one rule, and reloads the page
- **THEN** the tab label shows 3 before the deletion, each rule shows action, name, target kind and state, and after the reload only the remaining 2 rules are applied

#### Scenario: Selectors only in technical details

- **WHEN** the user opens the 「網站規則」 tab without expanding 「技術細節」
- **THEN** no selector text is visible in the tab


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
### Requirement: Broken rules and reassignment (FR-21)

A rule whose target cannot be found on the current page SHALL be shown as 「本頁找不到，網站可能改版」 with its last-applied time and a 「重新指定」 action. Reassigning SHALL let the user pick a new target on the page and SHALL update the rule's target while keeping its action, name and path.

#### Scenario: Reassign after a redesign (AC-26)

- **WHEN** a block rule targets 「熱門新聞（3 則連結）」 on `/news/`, the user opens `/news/?redesign=1`, opens the 「網站規則」 tab, presses 「重新指定」 and picks the moved popular-news block
- **THEN** the rule first shows 「本頁找不到，網站可能改版」 and afterwards shows 「生效中」, and the block is hidden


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
### Requirement: Save prompt (FR-26)

After the first operation that can be saved, the 「這個頁面」 tab SHALL show a prompt above the undo bar listing the session's changes, for example 「本次有 2 項變更：隱藏右側欄、拉伸正文欄」, with 「儲存為網站規則」 and 「只用這次」. 「只用這次」 SHALL dismiss the prompt for the rest of the session without creating rules.

#### Scenario: Use only this time (AC-33)

- **WHEN** the user performs 2 operations, sees the prompt listing both, and presses 「只用這次」
- **THEN** the prompt disappears and storage holds no rule for the hostname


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
### Requirement: Pause automatic application (FR-19)

Turning the automatic application switch off SHALL keep all rules but SHALL stop applying them on later page loads until it is turned on again.

#### Scenario: Paused site

- **WHEN** the site has the rule 「隱藏右側欄」, the user turns automatic application off, and reloads T1
- **THEN** the right column is visible and the rule is still listed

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
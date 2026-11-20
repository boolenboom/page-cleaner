# privacy-safety Specification

## Purpose

The extension reads every page a user visits, so it must keep that content on the device, ask only for the permissions it needs, and leave pages fully restorable. These guarantees apply to every other capability.

## Requirements

### Requirement: No network requests (NFR-07)

The extension SHALL NOT make any network request and SHALL NOT include telemetry or external services. Rules SHALL be stored only in `chrome.storage.local`.

#### Scenario: Full use on T1 (AC-28)

- **WHEN** the extension is loaded, the panel is opened on T1, blocks are hidden and stretched, rules are saved, the page is reloaded and the rules are cleared
- **THEN** every request observed in the browser context goes to the test page server on `localhost`

---
### Requirement: Minimal permissions (NFR-08)

The manifest SHALL request only `activeTab`, `scripting` and `storage`, plus host access to all URLs, which the automatic rule application needs. The content scripts declared in the manifest SHALL be `lib.js`, `Readability.js`, `analyze.js` and `apply.js`, so that category rules can be applied without opening the panel, and the action shortcut SHALL default to `Alt+Shift+D`.

#### Scenario: Manifest contents

- **WHEN** the extension is loaded
- **THEN** its manifest version is 3, its permissions are exactly `activeTab`, `scripting`, `storage`, its host permissions are `<all_urls>`, its content scripts are `lib.js`, `Readability.js`, `analyze.js`, `apply.js`, and the `_execute_action` command shortcut is `Alt+Shift+D`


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
### Requirement: Fully reversible changes (NFR-09)

No feature SHALL remove page nodes. All changes SHALL be expressed as `data-dc-*` attributes, one injected stylesheet, and inline styles that are recorded for restoration, so that disabling the extension and reloading the page restores the original page.

#### Scenario: Element count is preserved

- **WHEN** the user hides, stretches and keeps-only blocks on T1
- **THEN** the number of page elements, excluding the panel host and the injected stylesheet, is unchanged
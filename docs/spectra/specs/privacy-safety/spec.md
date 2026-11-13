# privacy-safety Specification

## Purpose

The extension reads every page a user visits, so it must keep that content on the device, ask only for the permissions it needs, and leave pages fully restorable. These guarantees apply to every other capability.

## Requirements

### Requirement: No network requests (NFR-07)

The extension SHALL NOT make any network request and SHALL NOT include telemetry or external services. Rules SHALL be stored only in `chrome.storage.local`.

#### Scenario: Full use on T1 (AC-28)

- **WHEN** the extension is loaded, the panel is opened on T1, blocks are hidden and stretched, rules are saved, the page is reloaded and the rules are cleared
- **THEN** every request observed in the browser context goes to the test page server on `localhost`

### Requirement: Minimal permissions (NFR-08)

The manifest SHALL request only `activeTab`, `scripting` and `storage`, plus host access to all URLs, which the automatic rule application needs. The content scripts declared in the manifest SHALL be `lib.js` and `apply.js`, and the action shortcut SHALL default to `Alt+Shift+D`.

#### Scenario: Manifest contents

- **WHEN** the extension is loaded
- **THEN** its manifest version is 3, its permissions are exactly `activeTab`, `scripting`, `storage`, its host permissions are `<all_urls>`, and the `_execute_action` command shortcut is `Alt+Shift+D`

### Requirement: Fully reversible changes (NFR-09)

No feature SHALL remove page nodes. All changes SHALL be expressed as `data-dc-*` attributes, one injected stylesheet, and inline styles that are recorded for restoration, so that disabling the extension and reloading the page restores the original page.

#### Scenario: Element count is preserved

- **WHEN** the user hides, stretches and keeps-only blocks on T1
- **THEN** the number of page elements, excluding the panel host and the injected stylesheet, is unchanged

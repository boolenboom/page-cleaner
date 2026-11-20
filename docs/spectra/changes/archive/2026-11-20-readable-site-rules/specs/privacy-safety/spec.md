## MODIFIED Requirements

### Requirement: Minimal permissions (NFR-08)

The manifest SHALL request only `activeTab`, `scripting` and `storage`, plus host access to all URLs, which the automatic rule application needs. The content scripts declared in the manifest SHALL be `lib.js`, `Readability.js`, `analyze.js` and `apply.js`, so that category rules can be applied without opening the panel, and the action shortcut SHALL default to `Alt+Shift+D`.

#### Scenario: Manifest contents

- **WHEN** the extension is loaded
- **THEN** its manifest version is 3, its permissions are exactly `activeTab`, `scripting`, `storage`, its host permissions are `<all_urls>`, its content scripts are `lib.js`, `Readability.js`, `analyze.js`, `apply.js`, and the `_execute_action` command shortcut is `Alt+Shift+D`

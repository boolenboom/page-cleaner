## MODIFIED Requirements

### Requirement: Save rules (FR-17)

Rules SHALL be stored in `chrome.storage.local` under `dc:<hostname>` as `{ version: 2, paused, rules }`. Each rule SHALL have an id, an action (`hide`, `stretch` or `focus`), a target, a display name, an optional path prefix, a creation time and a last-applied time. The target kind SHALL follow the scope of the saved operation: a group 「全部隱藏」 SHALL produce `{ kind: 'category', category }`; a column scope SHALL produce `{ kind: 'column', role, side, name, width, sel }`, where `sel` is only a fallback; a block scope SHALL produce `{ kind: 'block', name, sel, text }`, where `text` is a short text fingerprint. A rule whose target and action equal an existing rule SHALL NOT be added again. When rules in the v0.1 format `[{ sel, action }]` are read, they SHALL be converted to block rules and written back in the new format.

#### Scenario: Three target kinds (AC-21)

- **WHEN** the user on T1 hides all ads with 「全部隱藏」, hides the right column, hides only 「相關新聞（3 則連結）」, and saves the rules
- **THEN** storage holds 3 rules whose target kinds are, in order, `category`, `column` and `block`, and saving again leaves 3 rules

#### Scenario: Migrate v0.1 rules

- **WHEN** storage holds `[{ sel: '#popular', action: 'hide' }]` for the hostname and a page of that site loads
- **THEN** storage is rewritten as version 2 with one block rule whose `sel` is `#popular` and whose action is `hide`

### Requirement: Apply rules automatically (FR-18)

On page load, unless the site's rules are paused, the content script SHALL apply every rule whose path prefix is empty or matches the start of the page path. Column and block rules SHALL take effect within 100 ms after the page finishes loading; category rules SHALL analyse the page first and take effect within 300 ms (NFR-02). Column rules SHALL find their column by role, side and width (within 10 %) in the analysis and fall back to `sel`; block rules SHALL use `sel` and confirm the text fingerprint. While the page changes, all rules SHALL be re-applied 400 ms after the last change, and each rule that matched an element SHALL record its last-applied time.

#### Scenario: Column rule on reload (AC-22)

- **WHEN** the site has the rule 「隱藏右側欄」 and T1 is reloaded without opening the panel
- **THEN** the right column is hidden within 100 ms after the load event

#### Scenario: Category rule and inserted ad (AC-23)

- **WHEN** the site has the rule 「隱藏所有廣告」 and T4 inserts a new 300×250 ad by script
- **THEN** the new ad is hidden within 1 second

#### Scenario: Path restriction (AC-34)

- **WHEN** the rule 「隱藏右側欄」 is limited to `/news/` and the user opens `/about` and then `/news/`
- **THEN** the right column on `/about` stays visible and the right column on `/news/` is hidden

### Requirement: Clear rules (FR-20, UI-11)

「清除全部規則」 SHALL open a confirmation inside the panel that states the number of rules to be deleted. On confirmation it SHALL delete the hostname's storage entry, stop the automatic re-apply observer and remove every effect the rules applied to the current page; on cancellation the rules SHALL remain.

#### Scenario: Confirm clearing (AC-25)

- **WHEN** the site has rules and the user presses 「清除全部規則」, confirms, and reloads the page
- **THEN** the page is fully restored and storage holds no entry for the hostname

#### Scenario: Cancel clearing

- **WHEN** the user presses 「清除全部規則」 and cancels
- **THEN** every rule is still stored and listed

## ADDED Requirements

### Requirement: Site rules tab (FR-19, UI-12)

The 「網站規則」 tab SHALL show the hostname, a switch for automatic application, and how many rules take effect on this page and how many cannot find their target. Each rule SHALL show its action, its display name, its target kind (「依類別」, 「版面欄位」 or 「區塊」) with a short description, and its state on this page. Hovering a rule SHALL highlight its target on the page and expand it to show the applicable pages, the creation time and a collapsed 「技術細節」 section; selectors SHALL appear only inside 「技術細節」. Each rule SHALL be deletable on its own and SHALL be restrictable to the current path prefix.

#### Scenario: Three rules listed (AC-24)

- **WHEN** the site has 3 rules and the user opens the 「網站規則」 tab, deletes one rule, and reloads the page
- **THEN** the tab label shows 3 before the deletion, each rule shows action, name, target kind and state, and after the reload only the remaining 2 rules are applied

#### Scenario: Selectors only in technical details

- **WHEN** the user opens the 「網站規則」 tab without expanding 「技術細節」
- **THEN** no selector text is visible in the tab

### Requirement: Broken rules and reassignment (FR-21)

A rule whose target cannot be found on the current page SHALL be shown as 「本頁找不到，網站可能改版」 with its last-applied time and a 「重新指定」 action. Reassigning SHALL let the user pick a new target on the page and SHALL update the rule's target while keeping its action, name and path.

#### Scenario: Reassign after a redesign (AC-26)

- **WHEN** a block rule targets 「熱門新聞（3 則連結）」 on `/news/`, the user opens `/news/?redesign=1`, opens the 「網站規則」 tab, presses 「重新指定」 and picks the moved popular-news block
- **THEN** the rule first shows 「本頁找不到，網站可能改版」 and afterwards shows 「生效中」, and the block is hidden

### Requirement: Save prompt (FR-26)

After the first operation that can be saved, the 「這個頁面」 tab SHALL show a prompt above the undo bar listing the session's changes, for example 「本次有 2 項變更：隱藏右側欄、拉伸正文欄」, with 「儲存為網站規則」 and 「只用這次」. 「只用這次」 SHALL dismiss the prompt for the rest of the session without creating rules.

#### Scenario: Use only this time (AC-33)

- **WHEN** the user performs 2 operations, sees the prompt listing both, and presses 「只用這次」
- **THEN** the prompt disappears and storage holds no rule for the hostname

### Requirement: Pause automatic application (FR-19)

Turning the automatic application switch off SHALL keep all rules but SHALL stop applying them on later page loads until it is turned on again.

#### Scenario: Paused site

- **WHEN** the site has the rule 「隱藏右側欄」, the user turns automatic application off, and reloads T1
- **THEN** the right column is visible and the rule is still listed

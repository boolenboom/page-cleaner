# site-rules Specification

## Purpose

Site rules let a page stay tidy on later visits: the user's operations are stored per hostname and re-applied automatically on every page of that site. This spec describes the current v0.1 rule format (CSS selector plus action); ADR-007 replaces it with human-readable rules.

## Requirements

### Requirement: Save rules (FR-17)

「儲存為網站規則」 SHALL store every recorded operation of the session that has a target selector, as `{ sel, action }` with action `hide`, `stretch` or `focus`, in `chrome.storage.local` under the key `dc:<hostname>`. A rule with the same selector and action as an existing rule SHALL NOT be added again. Show operations SHALL NOT produce rules.

#### Scenario: Save twice

- **WHEN** the user hides 「熱門新聞（3 則連結）」 on T1 and presses 「儲存為網站規則」 twice
- **THEN** storage holds exactly one rule with action `hide`, and the status line reports 1 rule for the site

### Requirement: Apply rules automatically (FR-18)

On every page load the content script SHALL read the rules for the hostname and apply each one to all elements matching its selector without opening the panel. It SHALL then observe the page and re-apply all rules 400 ms after the last change to the page's element tree.

#### Scenario: Reload after saving

- **WHEN** a hide rule for 「熱門新聞（3 則連結）」 is saved and T1 is reloaded
- **THEN** the popular-news element carries `data-dc-hidden` without the panel being opened, and opening the panel shows the item with chip 「規則」 and the tab count `1`

#### Scenario: Dynamically inserted ad (T4)

- **WHEN** a hide rule matches T4's inserted ads and the page inserts a new ad
- **THEN** the new ad carries `data-dc-hidden` within 1 second

### Requirement: Clear rules (FR-20, UI-11)

「清除全部規則」 in the 「網站規則」 tab SHALL ask for confirmation stating the number of rules that will be deleted. On confirmation it SHALL delete the hostname's storage entry and stop the automatic re-apply observer; on cancellation it SHALL keep the rules. Effects already applied to the current page SHALL disappear after a reload.

#### Scenario: Confirm clearing

- **WHEN** the hostname has rules and the user presses 「清除全部規則」 and confirms
- **THEN** storage no longer holds the `dc:<hostname>` entry and, after a reload, the previously hidden element is displayed again

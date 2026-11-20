## MODIFIED Requirements

### Requirement: Clear rules (FR-20, UI-11)

「清除全部規則」 SHALL open a confirmation dialog in the middle of the panel over a mask covering the panel. The dialog SHALL be titled 「刪除 <hostname> 的 N 條規則？」, SHALL explain that the rules will not be applied on later visits, that the current page is restored and that the action cannot be undone, and SHALL offer 「取消」 and 「刪除 N 條規則」 with focus on 「取消」 when it opens. While it is open, `Tab` SHALL move focus only between its two buttons and `Esc` SHALL act as 「取消」. On confirmation it SHALL delete the hostname's storage entry, stop the automatic re-apply observer, remove every effect the rules applied to the current page and report 「已刪除 N 條規則」; on cancellation the rules SHALL remain and focus SHALL return to 「清除全部規則」.

#### Scenario: Confirm clearing (AC-25)

- **WHEN** the site has rules and the user presses 「清除全部規則」, confirms, and reloads the page
- **THEN** the page is fully restored and storage holds no entry for the hostname

#### Scenario: Cancel clearing

- **WHEN** the user presses 「清除全部規則」 and cancels
- **THEN** every rule is still stored and listed

#### Scenario: Dialog on T1 with three rules

- **WHEN** T1 has 3 rules and the user presses 「清除全部規則」
- **THEN** a dialog titled 「刪除 localhost 的 3 條規則？」 appears over a mask, focus is on 「取消」, and pressing `Tab` twice returns focus to 「取消」

#### Scenario: Esc cancels the dialog

- **WHEN** the dialog is open and the user presses `Esc`
- **THEN** the dialog closes, every rule is still listed, and focus is on 「清除全部規則」

---

### Requirement: Site rules tab (FR-19, UI-12)

The 「網站規則」 tab SHALL show the hostname, a switch for automatic application, and how many rules take effect on this page and how many cannot find their target. Each rule SHALL show its action, its display name, its target kind (「依類別」, 「版面欄位」 or 「區塊」) with a short description, and its state on this page. Hovering a rule SHALL highlight its target on the page and expand it to show the applicable pages, the creation time and a collapsed 「技術細節」 section; selectors SHALL appear only inside 「技術細節」. When the hovered rule's target is hidden and has no position on the page, no highlight SHALL be drawn and the rule SHALL instead show 「目標已隱藏，頁面上沒有位置可以標出」. Each rule SHALL be deletable on its own and SHALL be restrictable to the current path prefix. When the hostname has no rules, the tab SHALL hide the counts and show 「這個網域還沒有規則」 with an explanation of how rules are created and a 「回到這個頁面」 button that switches to the 「這個頁面」 tab, and 「清除全部規則」 SHALL be disabled. Messages of this tab SHALL appear at the right end of its bottom bar.

#### Scenario: Three rules listed (AC-24)

- **WHEN** the site has 3 rules and the user opens the 「網站規則」 tab, deletes one rule, and reloads the page
- **THEN** the tab label shows 3 before the deletion, each rule shows action, name, target kind and state, and after the reload only the remaining 2 rules are applied

#### Scenario: Selectors only in technical details

- **WHEN** the user opens the 「網站規則」 tab without expanding 「技術細節」
- **THEN** no selector text is visible in the tab

#### Scenario: Hover a rule whose target is hidden

- **WHEN** T1 has a column rule hiding the right column and the user hovers that rule
- **THEN** the rule shows 「目標已隱藏，頁面上沒有位置可以標出」 and no rule highlight is drawn on the page

#### Scenario: No rules after clearing

- **WHEN** the user confirms clearing the 3 rules of T1
- **THEN** the tab shows 「這個網域還沒有規則」 without the counts, 「清除全部規則」 is disabled, the bottom bar reads 「已刪除 3 條規則」, and pressing 「回到這個頁面」 selects the 「這個頁面」 tab

---

### Requirement: Broken rules and reassignment (FR-21)

A rule whose target cannot be found on the current page SHALL be shown as 「本頁找不到，網站可能改版」 with its last-applied time and a 「重新指定」 action. Pressing 「重新指定」 SHALL keep the 「網站規則」 tab selected, enter marquee mode on the page, mark that rule as being reassigned with 「在頁面上框出這條規則的新目標」 and a 「取消」 button, and show 「按 Esc 取消重新指定」 in the bottom bar. Picking an area SHALL update the rule's target while keeping its action, name and path, and the tab SHALL stay selected. 「取消」 or `Esc` SHALL leave marquee mode, keep the rule unchanged and report 「已取消重新指定」.

#### Scenario: Reassign after a redesign (AC-26)

- **WHEN** a block rule targets 「熱門新聞（3 則連結）」 on `/news/`, the user opens `/news/?redesign=1`, opens the 「網站規則」 tab, presses 「重新指定」 and picks the moved popular-news block
- **THEN** the rule first shows 「本頁找不到，網站可能改版」 and afterwards shows 「生效中」, the block is hidden, and the 「網站規則」 tab stays selected throughout

#### Scenario: Cancel reassignment

- **WHEN** the user presses 「重新指定」 on a broken rule and then presses that rule's 「取消」
- **THEN** the mask disappears, the rule shows 「本頁找不到，網站可能改版」 again, the bottom bar reads 「已取消重新指定」, and the 「網站規則」 tab is still selected

## MODIFIED Requirements

### Requirement: Panel structure (UI-01)

The panel SHALL show, from top to bottom: a header with the title 「頁面整理」, the current hostname, a 「框選」 button, a side button and a close button; a tab bar with 「這個頁面」 and 「網站規則」, where the latter shows the number of saved rules for the hostname. The 「這個頁面」 tab SHALL contain, in order, the layout summary with thumbnail, the category list, a status line, the save prompt when it applies, and an undo bar with 「復原」, 「全部還原」 and 「儲存為網站規則」. The 「網站規則」 tab SHALL contain the rule list defined by the site-rules capability.

#### Scenario: Open on T1

- **WHEN** the user opens the panel on T1 with no saved rules
- **THEN** the header shows 「頁面整理」 and `localhost`, the tabs are 「這個頁面」 (selected) and 「網站規則」 with count `0`, and the thumbnail, list and undo bar appear in that vertical order

#### Scenario: Switch to the site rules tab

- **WHEN** the user selects the 「網站規則」 tab
- **THEN** the category list is hidden and the tab shows the automatic application switch, the rule list and 「清除全部規則」

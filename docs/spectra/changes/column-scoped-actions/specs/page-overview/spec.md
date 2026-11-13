## MODIFIED Requirements

### Requirement: Inline expansion (UI-15)

Clicking an item SHALL select it and expand it in place; clicking the expanded item again SHALL collapse it. At most one item SHALL be expanded at a time. The expanded item SHALL show, in order: the scope switch (when the block has a column), one line describing the scope column and its other blocks, the operation buttons, and one line with the expected space change. The primary button SHALL name its target, for example 「隱藏右側欄」 for a column scope and 「隱藏」 for a block scope, followed by 「拉伸」 and 「只保留」.

#### Scenario: Select two items in a row

- **WHEN** the user clicks 「熱門新聞（3 則連結）」 and then 「相關新聞（3 則連結）」
- **THEN** only 「相關新聞（3 則連結）」 is expanded

#### Scenario: Expanded sidebar item

- **WHEN** the user selects 「熱門新聞（3 則連結）」 on T1
- **THEN** the expanded item shows the scope switch with 「整個右側欄」 selected, the buttons 「隱藏右側欄」, 「拉伸」, 「只保留」, and the line 「隱藏後正文欄可從 620px 擴展到 950px」

## ADDED Requirements

### Requirement: Group batch actions (FR-25)

Each category group header SHALL offer 「全部隱藏」 while any block in the group is visible, and 「全部顯示」 when every block in the group is hidden. Either action SHALL be one undo step.

#### Scenario: Hide all ads (AC-32)

- **WHEN** the user presses 「全部隱藏」 on the 「廣告」 group on T1
- **THEN** the side ad and the in-article ad are both hidden, the group header reads 「2 · 已全部隱藏」 and offers 「全部顯示」

#### Scenario: Undo the batch

- **WHEN** the user hides all ads with 「全部隱藏」 and presses 「復原」 once
- **THEN** both ads are displayed again

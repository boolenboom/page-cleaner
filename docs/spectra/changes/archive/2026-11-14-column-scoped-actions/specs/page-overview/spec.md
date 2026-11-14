## MODIFIED Requirements

### Requirement: Item states (UI-08)

A hidden item SHALL be shown with reduced opacity and a line-through name, its eye button SHALL be labelled 「顯示<name>」, and it SHALL carry the chip 「本次」 when the hiding element was hidden during this panel session or 「規則」 otherwise. An item whose element is hidden only because an ancestor is hidden SHALL show the position 「<column> · 隨欄位隱藏」. The chip 「已拉伸」 SHALL appear on an item whose element is stretched or contains a stretched element, and on the main content item when it sits inside the stretched main column; other items inside the stretched column SHALL NOT carry it. State SHALL NOT be conveyed by colour alone.

#### Scenario: Mixed states on T1

- **WHEN** the side ad was hidden before the panel opened, the user hides 「相關新聞（3 則連結）」 with its eye button and stretches the main column
- **THEN** 「相關新聞（3 則連結）」 is struck through with chip 「本次」, 「側欄廣告 300×250」 has chip 「規則」, and the article has chip 「已拉伸」

#### Scenario: Hidden with its column

- **WHEN** the right column of T1 is hidden before the panel opens
- **THEN** 「熱門新聞（3 則連結）」 shows 「右側欄 · 隨欄位隱藏」 and the layout summary reads 「單欄（已整理）」

#### Scenario: Only the article is marked stretched

- **WHEN** the user hides the right column of T1, which stretches the main column
- **THEN** the article carries 「已拉伸」 and 「相關新聞（3 則連結）」 does not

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

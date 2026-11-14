## MODIFIED Requirements

### Requirement: Operation feedback (UI-05)

After every operation the status line SHALL describe the result using the block or column name, and SHALL explain the reason when an operation cannot be performed.

#### Scenario: Hide a block

- **WHEN** the user hides 「相關新聞（3 則連結）」 on T1
- **THEN** the status line reads 「已隱藏相關新聞（3 則連結）」

#### Scenario: Hide a column

- **WHEN** the user hides the right column of T1
- **THEN** the status line reads 「已隱藏右側欄，正文欄擴展到 950px」

#### Scenario: Undo

- **WHEN** the user presses 「復原」 after stretching the main column
- **THEN** the status line reads 「已復原：拉伸正文欄」

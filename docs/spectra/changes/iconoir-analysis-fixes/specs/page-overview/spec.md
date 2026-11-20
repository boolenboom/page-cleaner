## ADDED Requirements

### Requirement: Sticky elements counted once in the screen thumbnail (FR-24)

The screen thumbnail SHALL draw one box per screen entry, so a sticky element holding several blocks SHALL appear once, and the collapsed screen thumbnail button SHALL count entries, not blocks. Clicking that box SHALL select the entry's first block. The box SHALL be drawn as hidden only when every block of the entry is hidden; when only some of them are hidden it SHALL keep the normal look. When the entry holds more than one block, the box's tooltip SHALL read the column name followed by 「（N 個區塊）」. Every block listed in a sticky entry SHALL show the pin in the category list and SHALL describe its column as sticking to the screen.

#### Scenario: Sticky sidebar on T11 (AC-42)

- **WHEN** the panel is opened on T11
- **THEN** the screen thumbnail has three boxes, the right column's box has a tooltip of the column name followed by 「（N 個區塊）」 with N the number of blocks in that column, and every block of the right column shows the pin in the list

#### Scenario: Hide blocks of the sticky sidebar one by one

- **WHEN** on T11 the blocks 「篩選」, 「授權」 and 「支持這個專案」 of the sticky right column are hidden one at a time with the scope 「只有此區塊」
- **THEN** the right column's box keeps the normal look after the first and second block are hidden, and is drawn as hidden only after the third

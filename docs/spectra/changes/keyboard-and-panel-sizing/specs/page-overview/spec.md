## ADDED Requirements

### Requirement: Keyboard access to thumbnail cells (FR-24)

Every cell of the page thumbnail and the screen thumbnail that selects a block when clicked SHALL be focusable and exposed to assistive technology as a button whose accessible name is the cell's hint text. When such a cell receives focus, the panel SHALL show the same dark hint box that appears on pointer hover, above the cell, and SHALL hide it when focus leaves. `Enter` or the space key on a focused cell SHALL select the cell's block, exactly as a click does. Cells that do nothing when clicked, such as a hidden column or a column without blocks, SHALL NOT be focusable but SHALL keep their accessible name. The thumbnail containers SHALL expose their cells to assistive technology rather than presenting the thumbnail as a single image.

#### Scenario: Select a block from the thumbnail by keyboard

- **WHEN** the user on T1 tabs to the page thumbnail cell of 「熱門新聞（3 則連結）」 and presses `Enter`
- **THEN** the hint box with 「熱門新聞（3 則連結）」 is shown while the cell has focus, and after `Enter` the 「熱門新聞（3 則連結）」 item is selected and expanded

#### Scenario: Hidden column cell is not focusable

- **WHEN** the right column of T1 is hidden and the user tabs through the page thumbnail
- **THEN** focus never lands on the hidden column's cell, and that cell still has an accessible name ending in 「（已隱藏）」

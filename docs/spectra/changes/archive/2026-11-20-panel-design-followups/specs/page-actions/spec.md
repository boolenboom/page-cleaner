## MODIFIED Requirements

### Requirement: Hide and show (FR-12)

Hiding SHALL add the `data-dc-hidden` attribute to the element and inject one stylesheet rule that sets `display: none !important` on that attribute; page nodes SHALL NOT be removed. Each list item's eye button SHALL hide a visible block and show a hidden one, and the expanded item's 「顯示」 button SHALL show the current scope when it is hidden. Showing SHALL remove the attribute from the scope's elements, whether it was added this session or by a site rule, SHALL be recorded as one undo step, and SHALL report 「已顯示<scope name>」. Showing a column SHALL also bring the main column back to the width that matches the side columns still hidden: no stretch when none remains hidden, otherwise the stretch for the remaining hidden side columns. When a block is hidden only because an ancestor is hidden, showing that block SHALL be refused with an explanation in the status line.

#### Scenario: Eye button on related news (AC-15)

- **WHEN** the user presses the eye button of 「相關新聞（3 則連結）」 on T1
- **THEN** the related-news element is no longer displayed, the page has the same number of elements as before, the item shows chip 「本次」, and pressing the eye button again displays it

#### Scenario: Show the right column from the expanded item

- **WHEN** on T1 the user selects 「熱門新聞（3 則連結）」, presses 「隱藏右側欄」 and then 「顯示右側欄」
- **THEN** the right column is displayed again, the main column is back to 620 px wide, the status line reads 「已顯示右側欄」, and pressing 「復原」 hides the right column and stretches the main column to 950 px again

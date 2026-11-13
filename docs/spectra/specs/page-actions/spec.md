# page-actions Specification

## Purpose

Page actions change what the user sees: hide or show a block, stretch content into freed space, keep only one block, and undo any of it. Every action is reversible and never removes page nodes, so framework-rendered pages keep working (ADR-003).

## Requirements

### Requirement: Hide and show (FR-12)

Hiding SHALL add the `data-dc-hidden` attribute to the element and inject one stylesheet rule that sets `display: none !important` on that attribute; page nodes SHALL NOT be removed. Each list item's eye button SHALL hide a visible block and show a hidden one. Showing SHALL remove the attribute from the block element, whether it was added this session or by a site rule, and SHALL be recorded for undo. When a block is hidden only because an ancestor is hidden, showing it SHALL be refused with an explanation in the status line.

#### Scenario: Eye button on related news (AC-15)

- **WHEN** the user presses the eye button of 「相關新聞（3 則連結）」 on T1
- **THEN** the related-news element is no longer displayed, the page has the same number of elements as before, the item shows chip 「本次」, and pressing the eye button again displays it

### Requirement: Stretch (FR-13)

Stretching SHALL walk up from the block element and remove width limits at each level: `max-width`, floats and fixed widths; flex items SHALL become `flex: 1 1 auto`; grid items SHALL span the full row only when all their siblings are hidden; large one-sided margins reserved for sidebars SHALL be cleared. The walk SHALL stop at the first ancestor that is as wide as the viewport. Changes SHALL be applied as inline `!important` styles and SHALL be fully restorable.

#### Scenario: Stretch the article after hiding the sidebar

- **WHEN** the right column of T1 is hidden and the user stretches the article
- **THEN** the main column becomes wider than 620 px, the page has no horizontal scrollbar, and the status line reads 「已拉伸」 followed by the article name

### Requirement: Keep only (FR-15)

「只保留」 SHALL hide every sibling of the block and of each of its ancestors up to `body`, leaving the block and its own contents visible.

#### Scenario: Keep only the article (AC-18)

- **WHEN** the user keeps only the article on T1
- **THEN** the header, the right column, related news and the footer are hidden, while the article and the in-article ad remain displayed

### Requirement: Undo and reset (FR-16)

Every successful operation SHALL be pushed onto a session undo stack. 「復原」 SHALL revert the most recent operation; 「全部還原」 SHALL revert all operations of the session. After reverting, each element's `style` attribute, `data-dc-*` attributes and size SHALL equal their state before the operation.

#### Scenario: Undo three steps (AC-19)

- **WHEN** the user hides 「熱門新聞（3 則連結）」, stretches the article, keeps only the article, and then presses 「復原」 three times
- **THEN** each press restores the snapshot taken before the corresponding step, and after the third press 「復原」 is disabled

#### Scenario: Reset (AC-20)

- **WHEN** the user performs several hides and a stretch and then presses 「全部還原」
- **THEN** the page matches its state when the panel opened, no item is shown as hidden, and 「復原」 is disabled

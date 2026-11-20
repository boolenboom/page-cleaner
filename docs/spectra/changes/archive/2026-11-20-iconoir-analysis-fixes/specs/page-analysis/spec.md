## ADDED Requirements

### Requirement: Main content narrowed to one section (FR-05, FR-09)

When the main content element found through Readability contains two or more section candidates, the analysis SHALL narrow the main content to the section candidate holding the most characters of the article paragraphs, taking the earlier section on a tie; a paragraph SHALL count only when the page element holding it is not mostly link text (link text below 50 % of its text). The narrowed main content element SHALL be the common ancestor of the first and last article paragraphs found inside that section, or the parent of the paragraph when only one is found. Sections SHALL then be determined again with the narrowed element. When a side-by-side container lies inside the main content element or is the main content element itself, the analysis SHALL NOT split the main-content section into columns at that container. When no section candidate holds any counted paragraph (every article paragraph is mostly link text, or none can be found on the page), the narrowing SHALL fail and the analysis SHALL report that no clear main content was found, exactly as when Readability finds none: no column is 「主欄」, the main group is empty, the layout name is 「N 段頁面」, and the status bar reports 「未找到明確正文」. Whenever main content is found, exactly one column SHALL have the role main and be named 「主欄」, the main content SHALL be a block of that column, and the layout name SHALL end with 「文章頁」.

#### Scenario: Article paragraphs spread over the hero and a stats row (AC-40)

- **WHEN** T11, whose article paragraphs start in the hero area and continue in four stat cards, is analysed
- **THEN** the stats section is the single column 「主欄」, the main group has exactly one block and it lies in that column, the hero area is still one block with position 「第 2 段 · 主視覺」, and the layout name is 「單欄文章頁」

#### Scenario: Article paragraphs that are all link text

- **WHEN** T13, whose article paragraphs are spread over two sections and each consists mostly of one link, is analysed
- **THEN** no clear main content is reported, no column is named 「主欄」, the main group is empty, the layout name is 「4 段頁面」, and the panel status bar ends with 「未找到明確正文」

#### Scenario: Main content inside one column is unchanged

- **WHEN** T1 and T2 are analysed
- **THEN** the columns, block names and layout names are the same as before this change

### Requirement: Large text opening a card names the block (FR-06)

An element whose first sizeable visible child (at least 8 px tall and 400 px² in area) is a visual heading, and which has at least one more sizeable visible child after it, SHALL be treated like an element that starts with a heading: it SHALL be one block and SHALL NOT be split further. A visual heading SHALL be an element that is not a heading element and contains no heading element, is not an image, media, embedded, form-control, table or preformatted element (a paragraph is allowed), has at most 40 characters of text, and has a computed font size of at least 24 px and at least 1.5 times the font size of the enclosing element. When a block has no heading element, its name SHALL use the visual heading text, shortened to its first 24 characters followed by 「…」 when longer; this naming SHALL apply even when the visual heading is the block's only sizeable child.

#### Scenario: Stat cards without heading elements (AC-41)

- **WHEN** T12, with four side-by-side stat cards each made of a 52 px number and a 14 px description, is analysed
- **THEN** each card is exactly one block, the blocks are named 「1,671」, 「100%」, 「738K」 and 「4.6K」 in that order, and no block name ends with 「的區塊」

#### Scenario: Long large text is shortened

- **WHEN** T12 is analysed and its notice box opens with a 28 px line of 30 characters followed by a 14 px description
- **THEN** the notice box is one block named by the first 24 characters of that line followed by 「…」

### Requirement: One screen entry per sticky element (FR-24)

The screen positions SHALL contain one entry per outermost sticky element inside a column, not one per block: the entry's rectangle SHALL be where that sticky element sticks, computed as for a sticky block, and the entry SHALL list the identifiers of every block inside that sticky element in document order, with the first of them as the entry's block. A fixed block SHALL remain one entry listing only itself. Every block inside a sticky element SHALL still be treated as sticky.

#### Scenario: Sticky sidebar holding several blocks (AC-42)

- **WHEN** T11, whose right column is sticky and holds several blocks, is analysed at a 1440 × 900 viewport
- **THEN** the screen positions contain exactly three entries, for the sticky header, the sticky search bar and the sticky right column; the right column's entry lists every block of that column and its rectangle has the column's width and height

#### Scenario: Single sticky header

- **WHEN** T1 is analysed
- **THEN** the only screen entry is the sticky header, listing only the 「頁首選單（4 個連結）」 block

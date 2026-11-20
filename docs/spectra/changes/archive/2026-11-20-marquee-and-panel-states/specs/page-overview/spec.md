## MODIFIED Requirements

### Requirement: Marquee adds a custom block (FR-03)

Pressing 「框選」 SHALL enter marquee mode: the cursor becomes a crosshair, a light mask covers the page, the status line reads that dragging selects an area and `Esc` cancels, and while dragging a rectangle follows the pointer. On release the panel SHALL take the nearest common ancestor of the elements under the rectangle. If that element is already a block it SHALL be selected; otherwise it SHALL be added to 「次要內容」 as a custom block named with the same naming order as the analysis (heading text, content type with a count, position description), with position 「<column> · 框選加入」, and selected. `Esc` SHALL leave marquee mode, remove the mask and report 「已取消框選」.

#### Scenario: Add an unanalysed area (AC-04)

- **WHEN** the user presses 「框選」 and drags a rectangle around the article byline on T1
- **THEN** 「次要內容」 gains one block whose name comes from the area's heading or position description, and that block is selected and expanded

#### Scenario: Cancel with Esc (AC-05)

- **WHEN** the panel is in marquee mode and the user presses `Esc`
- **THEN** the mask disappears, the status line reads 「已取消框選」, and the list is unchanged

## ADDED Requirements

### Requirement: Empty state (UI-03)

When the analysis finds no block, the list area SHALL explain that no block was found and SHALL offer a button that enters marquee mode.

#### Scenario: Blank page

- **WHEN** the panel opens on a page whose body contains no visible content
- **THEN** the list area explains that nothing was found and its button enters marquee mode

### Requirement: Analysing state (UI-04)

When an analysis takes longer than 300 ms, the list area SHALL show 「分析中」 until the result is ready and SHALL then replace it with the result without further user action. Analyses that finish within 300 ms SHALL NOT show the analysing state.

#### Scenario: Large page (T3)

- **WHEN** the panel opens on T3 and the analysis takes longer than 300 ms
- **THEN** the list area shows 「分析中」 and later shows the category list

#### Scenario: Small page

- **WHEN** the panel opens on T1
- **THEN** the list never shows 「分析中」

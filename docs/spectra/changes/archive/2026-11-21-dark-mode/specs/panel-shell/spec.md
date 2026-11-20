## ADDED Requirements

### Requirement: Light and dark mode (NFR-10)

The panel SHALL follow the system colour scheme: it SHALL use the light palette when `prefers-color-scheme` is light and the dark palette from `docs/design/` 19–22 when it is dark. The palette SHALL cover every part of the panel, including the panel surface, text, buttons, category colours, state chips, rule statistics, info bars, tooltips, keycaps, skeletons, the layout thumbnails and the confirmation dialog, and it SHALL also cover what the panel draws over the page: the hover, selection and scope highlights with their label, the rule highlight, and the marquee veil and rectangle. The colours of the page itself SHALL NOT change. In both palettes, text SHALL have a WCAG contrast ratio of at least 4.5:1 against its background, and icons, focus outlines and selection lines SHALL have at least 3:1; disabled buttons are exempt.

#### Scenario: Dark system setting

- **WHEN** the browser reports `prefers-color-scheme: dark` and the panel opens on T1
- **THEN** the panel background is `#1C1E22`, the primary button is `#8AB4F8` with `#0E1B33` text, and every visible text that is not inside a disabled button has a contrast ratio of at least 4.5:1 against its background

#### Scenario: Light system setting

- **WHEN** the browser reports `prefers-color-scheme: light` and the panel opens on T1
- **THEN** the panel background is `#FFFFFF`, the primary button is `#1F5FD6` with white text, and every visible text that is not inside a disabled button has a contrast ratio of at least 4.5:1 against its background

#### Scenario: Page highlights follow the panel palette

- **WHEN** the browser reports `prefers-color-scheme: dark`, the panel is open on T1 and the user selects 「熱門新聞」
- **THEN** the selection outline on the page is `#F0954A`, the scope label has a `#F0954A` background with `#1B1D21` text, and the page's own background colour is unchanged

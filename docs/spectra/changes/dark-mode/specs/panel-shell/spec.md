## ADDED Requirements

### Requirement: Light and dark mode (NFR-10)

The panel SHALL follow the system colour scheme: it SHALL use the light palette when `prefers-color-scheme` is light and the dark palette when it is dark, for every part of the panel including category colours, state chips, buttons, the layout thumbnail and the page highlights. In both palettes, text and button labels SHALL meet a WCAG AA contrast ratio of at least 4.5:1 against their background.

#### Scenario: Dark system setting

- **WHEN** the browser reports `prefers-color-scheme: dark` and the panel opens on T1
- **THEN** the panel background is the dark palette background and every category label, state chip and button label has a contrast ratio of at least 4.5:1

#### Scenario: Light system setting

- **WHEN** the browser reports `prefers-color-scheme: light` and the panel opens on T1
- **THEN** the panel uses the light palette from the design files and every text has a contrast ratio of at least 4.5:1

# Theme tokens

Source of truth: `src/styles/theme.css`. These are the values currently in this project; check that file before editing because the project may change.

| Token | Current value | Use |
| --- | --- | --- |
| `--color-red` | `#C8102E` | Primary accent and CTA background |
| `--color-black` | `#0B0B0B` | Hard outlines, shadows, dark sections |
| `--color-beige` | `#E8DCC4` | Events and map section backgrounds |
| `--color-offwhite` | `#F5F1E8` | Light surfaces and guest section |
| `--color-ink` | `#111111` | Body text |
| `--font-display` | Bangers, Impact, sans-serif | Large headings |
| `--font-serif` | Playfair Display, Georgia, serif | Newspaper text |
| `--font-body` | Inter, system-ui, sans-serif | UI and body text |
| `--space-1` | `0.5rem` | Small spacing |
| `--space-2` | `1rem` | Base spacing |
| `--space-3` | `2rem` | Section and card spacing |
| `--space-4` | `4rem` | Large section spacing |
| `--shadow-hard` | `6px 6px 0 var(--color-black)` | Card and button shadow |
| `--ease-out` | `cubic-bezier(0.22, 1, 0.36, 1)` | Reveals and hover motion |

Section backgrounds: Newspaper, Highlights, and Departments use black; Events Preview, Events Hub, Contact Hub, and Map Teaser use beige; Guests and Contact Preview use off-white; Spider Countdown and Passes use red. Keep all fills solid. For texture, use original halftone or web-line SVG/PNG assets without gradients.

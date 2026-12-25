# Shared components and props

Check the current TypeScript definitions before editing; this reference describes the current project interface.

| Component or hook | Props or return | Use |
| --- | --- | --- |
| `MagneticButton` | `children: ReactNode`, `href?: string`, `onClick?: () => void`, `variant?: 'primary' \| 'secondary'`, `strength?: number` | Every CTA; uses link when `href` is present and button otherwise. Cursor motion is disabled for reduced motion. |
| `SectionHeading` | `title: string`, `eyebrow?: string`, `description?: string` | Shared page and section headings. |
| `EventCard` | `event: Event`, `action?: 'explore' \| 'register'` | Home previews, event categories, and department events. The event includes title, category, description, date, time, venue, and image. |
| `useReducedMotion` | Returns `boolean` | Gate GSAP and parallax motion using the user's media preference. |
| `Layout` | No props; renders nested route outlet | Wraps Navbar, page, and Footer. |

Home sections live in `src/features/home/HomePage.tsx`. Inner pages live in `src/features/events/`, `departments/`, `devs/`, `contact/`, and `map/`. Route definitions live in `src/app/routes.tsx`. Typed content interfaces live in `src/content/types.ts`, with records in the adjacent content modules.

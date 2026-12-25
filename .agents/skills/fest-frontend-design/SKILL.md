---
name: fest-frontend-design
description: "Use when building or redesigning React + TypeScript frontend pages for the college cultural fest site. Covers the Spider-Man themed layout, magnetic CTAs, scroll and parallax motion, and the color rules. Frontend only; never touches backend or database code."
---

# Fest frontend design

Apply this skill to the college cultural fest React and TypeScript frontend. Follow the current project's `AGENTS.md` and user instructions. Work in frontend files only; preserve existing API URLs and data-fetching contracts. Keep TypeScript strict and add no `any`.

## Visual rules

- Make an energetic, Spider-Man-inspired theme with original artwork. Do not use Marvel or Spider-Man logos, characters, or trademarked names in the product.
- Use solid colors, hard shadows, halftone and web-line PNG/SVG textures. Use no gradients in CSS, inline styles, or SVG.
- Avoid purple-blue glow, glassmorphism blobs, and soft gray card shadows.
- Read [references/theme.md](references/theme.md) before changing colors, typography, spacing, or motion values. Draw those values from `src/styles/theme.css`, with no hardcoded hex in components.
- Build mobile-first and verify every page at 360px width.

## Structure and interaction

- Home sections: Hero, Countdown, Spider Countdown, Newspaper, Events Preview, Guests, Previous Year Highlights, Passes, Map Teaser, Contact Preview, then the Layout footer.
- The main route set is `/`, `/events`, `/events/:category`, `/departments`, `/departments/:slug`, `/devs`, `/contact`, `/contact/:type`, and `/map`. Preserve the existing sign-in and register route paths.
- Use the project's `Layout`, `Navbar`, and `Footer`. Keep shared components in `src/components/ui/` and static content in typed files under `src/content/`.
- Use `<MagneticButton />` for every CTA. Read [references/components.md](references/components.md) when adding or editing shared UI components.
- Respect `prefers-reduced-motion` with `useReducedMotion`. Use GSAP and ScrollTrigger for entry, reveal, and parallax effects; clean them up on unmount. Keep motion nonessential to navigation or content access.
- Use visible focus states and accessible labels. Keep card hover effects and page transitions readable without motion.

## Checks

After frontend changes, run the available TypeScript, lint, and build checks. Report failures accurately, including missing dependencies or tooling.

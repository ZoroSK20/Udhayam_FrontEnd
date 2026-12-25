# Frontend rules

- Spider-Man-inspired theme using original artwork only. No Marvel or Spider-Man logos, characters, or trademarked names.
- No gradients anywhere in CSS, inline styles, or SVG. Use solid colors, hard shadows, halftone and texture PNG/SVG assets.
- No purple-blue glow, glassmorphism blobs, or soft gray default card shadows.
- Every CTA uses `<MagneticButton />`.
- All motion respects `prefers-reduced-motion` via the `useReducedMotion` hook.
- Colors, fonts, and spacing come only from `src/styles/theme.css`. No hardcoded hex in components.
- Mobile-first. Every page must work at 360px width.
- Frontend only. Preserve existing API URLs and data-fetching contracts. Keep TypeScript strict and use no new `any`.

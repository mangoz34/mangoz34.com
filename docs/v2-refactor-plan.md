# mangoz34.com V2 — Refactor Plan

Status: Initial foundation implemented on refactor/v2; validation pending.

## Vision

A personal editorial website centered on coding and photography, with professional experience secondary to personal interests. Minimal Editorial design with light, dark and system themes. Prioritize accessibility, performance and low maintenance; no database or custom backend initially.

## Current-state audit

Next.js 15.4.6, React 19, TypeScript, CSS Modules and Tailwind 4. Replace client-side tab state with App Router routes, extract hard-coded content, remove duplicated carousels and nonfunctional contact form, update résumé and metadata. Source audit only; build and live rendering not verified.

## Design system

| Token | Light | Dark |
|---|---|---|
| Background | #FAFAF9 | #111113 |
| Surface | #FFFFFF | #1C1C1F |
| Border | #E4E4E7 | #27272A |
| Text | #18181B | #F4F4F5 |
| Secondary | #71717A | #A1A1AA |
| Mango accent | #D97706 | #FBBF24 |

Geist / Geist Mono; 960–1120px content width; generous whitespace; 6–12px radii; minimal shadows; 150–250ms transitions; reduced motion and verified contrast.

## Information architecture

| Route | Content | Priority |
|---|---|---|
| / | Personal introduction, Coding and Photography entrances | P0 |
| /coding | Projects, technical interests and experience | P0 |
| /work | Compatibility redirect to /coding | P0 |
| /about | Biography, education, skills, résumé, contact | P0 |
| /coding/[slug] | Optional project case studies | P1 |
| /photography | Original photography and albums | P0 |
| Writing | Not planned unless the owner requests it | Deferred |
| Custom 404 | Existing cat artwork | P1 |

Home: responsive header, theme control, personal introduction, tagline Building things, capturing moments., social links and two interest cards. Add original photography preview when assets are available. Keep experience and projects off the homepage.

Content candidates: TSMC internship, Micron capstone, CAST Lab research, CUDA optimization and Discord music bot. Verify dates, results and permission to publish employer-related details. Case studies cover problem, approach, implementation and results. Use original photos and accurate metrics.

## Architecture

Proposed Next.js 16 upgrade after compatibility checks, TypeScript, Tailwind 4, next-themes, Lucide React, next/font, npm, Server Components and static generation. CSS transitions first; Motion only if needed. Typed content initially; MDX when justified. GitHub Actions CI. Hosting decision pending; retain current deployment until verified.

```text
.github/workflows/ci.yml
public/images/{profile,projects,photography}/
public/resume.pdf
content/projects/
src/app/{layout.tsx,page.tsx,globals.css,not-found.tsx,sitemap.ts,robots.ts}
src/app/coding/{page.tsx,[slug]/page.tsx}
src/app/work/page.tsx # redirect
src/app/about/page.tsx
src/app/photography/page.tsx
src/components/{layout,home,work,ui}/
src/data/{profile,experience,education,projects,skills}.ts
src/lib/
```

## Migration

Rebuild page, layout and globals; replace Sidebar/Navbar with Header/Footer; extract About/Resume/Timeline data; replace Skills carousel with grouped text; remove Services, ContactForm and Map; replace Photo with Photography; retire obsolete CSS Modules and dependencies after checking references. Preserve selected cat artwork, update PDF résumé, retire redundant résumé image and update README.

## Roadmap

### Phase 0 — Preparation (30–60 min)
- [x] Create refactor/v2 from main.
- [ ] Record baseline build/lint and verify Node compatibility.
- [ ] Upgrade dependencies safely; replace next lint with ESLint CLI.

### Phase 1 — Foundation (2–3 h)
- [x] Define design tokens and typography.
- [ ] Implement light/dark/system themes without hydration flashes.
- [x] Build responsive Header, Footer, layout and App Router navigation.
- [x] Build home skeleton.

### Phase 2 — Core pages (3–5 h)
- [ ] Extract typed profile, experience, education, skills and project data.
- [ ] Complete Home, Coding, Photography and About.
- [ ] Add project cards and updated résumé download.
- [ ] Verify public-safe content.

### Phase 3 — Personal content (2–4 h)
- [ ] Restore scroll-triggered reveal animations from the original site (see interaction backlog below).
- [ ] Build Photography gallery with original photos and alt text.
- [ ] Add responsive photo grid, album grouping, accessible lightbox and image optimization.
- [ ] Add project case studies and custom 404.
- Writing is out of scope unless explicitly requested.

### Phase 4 — Production (1–2 h)
- [ ] Add metadata, Open Graph, sitemap and robots.
- [ ] Test mobile/desktop, keyboard navigation, contrast and reduced motion.
- [ ] Check Lighthouse, links and hydration errors.
- [ ] CI: npm ci, lint, typecheck, build.
- [ ] Update README, review PR and deploy after approval.

Estimated 9–15 hours excluding content preparation and unexpected migration issues.

## Git workflow

```bash
git switch main
git pull --ff-only origin main
git switch -c refactor/v2
```

Use small Conventional Commits (chore: upgrade dependencies for v2; refactor: rebuild application layout; feat: add light and dark theme; feat: redesign home page; ci: add build and lint workflow). Open PR after validation; preserve production until approved.

## Definition of done

Direct URLs and browser navigation work; themes persist; responsive layouts have no unintended overflow; keyboard focus and reduced motion supported; résumé and external links work; no fake submissions or unfinished public pages; build/lint/typecheck pass; content approved; deployment and rollback documented.

## Open decisions

Positioning and Minimal Editorial with light/dark themes are confirmed. Exact colors, fonts, route names, copy, projects, framework upgrade and hosting remain proposed defaults. No implementation or deployment is implied by this document.

## Implementation log

Initial foundation: new layout, CSS tokens, native theme selector with localStorage and system preference, Home/Work/About routes, shared portfolio data. Existing dependencies and legacy components retained pending build verification and migration. Theme flash, responsiveness, accessibility and build remain unverified. Life and Writing are intentionally not linked yet; résumé and richer content pending.

## Interaction backlog — Scroll reveal

- [ ] Restore viewport-triggered fade-in with subtle upward movement for Home, Coding, About and Photography sections.
- [ ] Reference the original main branch components About.tsx, Resume.tsx, Photo.tsx and Contact.tsx, which use react-awesome-reveal Fade, triggerOnce and staggered delays.
- [ ] Evaluate existing react-awesome-reveal versus a lightweight IntersectionObserver implementation before choosing; no new dependency required by default.
- [ ] Prefer one-time reveals, 300–500 ms duration and short staggered delays; avoid delaying above-the-fold content.
- [ ] Respect prefers-reduced-motion, keep content accessible without animation or JavaScript, and avoid layout shifts. This is visual reveal, not lazy DOM rendering.
- [ ] Verify mobile and desktop scrolling before marking complete.

Theme control and hover micro-interactions have been implemented separately; browser validation remains pending. Scroll reveal is deferred, not implemented.

## Direction update — Coding & Photography

Confirmed personal-first direction. The branch already contains the new homepage, Coding and Photography routes, and legacy Work redirect. Photography currently uses a camera illustration and empty gallery; replace with owner-supplied photographs, never stock images presented as the owner's work. Keep existing theme and hover interactions. Writing is not required. Gallery, album design, lightbox and actual content remain pending. Build and browser validation remain pending.

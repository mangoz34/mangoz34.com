# mangoz34.com V2 — Design & Development Handoff

> For the next VS Code coding agent. This is the latest design-direction handoff, superseding conflicting older proposals in `docs/v2-refactor-plan.md`. Read the actual branch before editing. Design intent matters more than reproducing the exact illustrative mockups.

## 1. Repository and working state

- Repository: https://github.com/mangoz34/mangoz34.com
- Working branch: `refactor/v2`. Keep `main` intact until the owner approves a merge.
- Existing planning document: `docs/v2-refactor-plan.md` (updated for Coding & Photography in `8dbe942`).
- Last known homepage changes: `83f3e33` (alternating editorial sections), `5bcbe6c` (CSS and interactions). The owner may have newer local or remote changes; inspect `git status`, current branch and recent commits first. Do not reset or overwrite their work.
- Stack last observed: Next.js 15.4.6 App Router, React 19, TypeScript, Tailwind CSS 4, CSS custom properties, Geist and Geist Mono, react-icons. Existing legacy dependencies/components are still present. No framework upgrade is required for the current UI iteration.
- Build, lint, TypeScript and browser checks were not executed by the previous agent. The owner has viewed earlier iterations locally. Latest layout has not been independently visually verified.

```bash
# From an existing checkout, after checking for local changes:
git fetch origin
git switch refactor/v2
git pull --ff-only origin refactor/v2
npm ci
npm run dev
```

## 2. Product vision — personal first

Build a long-lived personal website with two equally important pillars: **Coding & Photography**. The owner enjoys software development and photography. The website should feel like someone's personal corner of the internet, with the editorial atmosphere of a personal blog, but without requiring written articles.

- Coding represents creating, building and solving problems.
- Photography represents observing, exploring and capturing moments.
- Professional experience is valuable but secondary; it belongs inside Coding or About rather than dominating the landing page.
- Writing, blogging infrastructure, MDX, a separate Life section, and a CMS are not currently requested. Do not build them speculatively.
- Formal copy, resume, project descriptions, photos and biographical details are not urgent. Make the structure work with honest temporary states and let the owner add content later.

Current working tagline: **Building things, capturing moments.**

### What the owner has approved or rejected

| Direction | Status |
|---|---|
| Minimal Editorial, spacious typography, neutral palette with mango accent | Approved |
| Light/dark/system theme with a sliding selector and system default | Requested and implemented |
| Subtle hover effects to make the site feel interactive | Requested and implemented |
| Homepage centered on Coding and Photography | Approved |
| Alternating open editorial image/text sections | Approved for trial; implemented |
| Homepage leading with Experience and Projects | Rejected: feels too much like a resume/portfolio |
| Two boxed feature cards with separate backgrounds, shadows and visible boundaries | Rejected: feels disconnected and dashboard-like |
| Scroll-triggered reveal from the old site | Requested for later, not yet implemented |
| Writing/blog posts | Not planned for now |

## 3. Visual design system

### Principles

Minimal Editorial rather than corporate portfolio or dashboard. Think generous whitespace, intentional typography, quiet visual hierarchy and a continuous canvas. Photography should eventually be the strongest visual material. Let layout and content establish hierarchy rather than enclosing everything in cards.

Avoid excessive rounded containers, heavy shadows, gradients, glassmorphism, pill labels everywhere, decorative borders, skill progress bars, template-like resume timelines, and animations applied indiscriminately. These are design recommendations, not a ban on functional containers such as photo viewers or controls.

### Existing tokens (verify against globals.css)

| Token | Light | Dark |
|---|---|---|
| Background | `#fafaf9` | `#111113` |
| Surface | `#ffffff` | `#1c1c1f` |
| Foreground | `#18181b` | `#f4f4f5` |
| Muted | `#62626b` | `#a1a1aa` |
| Line | `#e4e4e7` | `#27272a` |
| Accent | `#a65308` | `#fbbf24` |

The original conceptual accent was `#d97706`; the current darker light-mode accent is intentional for readability. Keep CSS tokens as the source of truth and verify contrast before changing them. Mango color is an accent, not a dominant background.

- Geist for body/headings; Geist Mono for code, dates and small editorial metadata.
- Existing shell is approximately 1000px wide with responsive side gutters. Prefer fluid sizing (`clamp`) and a readable text measure over arbitrary fixed heights.
- Large, confident headings; restrained secondary copy; thin divider lines; consistent vertical rhythm.
- Main content should share the same page background. Use local image framing only where it helps the work itself.
- Retain the small mango dot in the `mangoz34.` wordmark.

## 4. Information architecture

| Route | Role |
|---|---|
| `/` | Personal introduction and two editorial interest entrances |
| `/coding` | Selected projects, professional experience, technical interests; detailed content later |
| `/photography` | Original photographs, optional albums and photo browsing |
| `/about` | Personal background, interests, education and optional resume/contact links |
| `/work` | Existing compatibility redirect to `/coding` |

Optional later: `/coding/[slug]` for case studies and `/photography/[slug]` for albums, if actual content warrants separate routes. Do not create empty public routes just for completeness.

Header: brand linking home, Coding, Photography, About, theme switch. Footer: understated copyright and social/contact links. Keep navigation consistent across routes. Verify existing contact URLs before publishing; some were provisional in earlier implementation.

## 5. Homepage — current approved trial

Desktop composition (schematic, not pixel-perfect):

```text
mangoz34.                         Coding  Photography  About  [theme]
─────────────────────────────────────────────────────────────────────

MY LITTLE CORNER OF THE INTERNET
Hey, I'm Jerry.
Building things, capturing moments.
Short personal introduction
[GitHub] [LinkedIn] [Email]

─────────────────────────────────────────────────────────────────────
01 / CREATING                       while (curious) {
Coding.                               learn();
Things I build and problems            build();
I solve.                               explore();
Explore my work ↗                    }

─────────────────────────────────────────────────────────────────────
[Original photo / placeholder]     02 / OBSERVING
                                   Photography.
                                   The world through my lens.
                                   Explore my gallery ↗
─────────────────────────────────────────────────────────────────────
Short personal note / About link
Footer
```

Implementation last observed in `src/app/page.tsx` and `src/app/globals.css`:

- `editorial-interests`, `editorial-interest`, `editorial-reverse`, `editorial-copy`, `editorial-visual`, `editorial-code`, `editorial-photo`, `editorial-cta` classes.
- Two-column grid, second section visually reversed on desktop. Whole section is one semantic Next.js `Link`; do not introduce nested interactive controls.
- Shared canvas, no outer card border, background or floating shadow. Thin horizontal separator and generous padding.
- Heading size roughly 30–46px; section gap/padding responsive; visual area roughly 4:3.
- Coding visual is a playful code fragment on the shared canvas, not a dark terminal card. It is decorative, not a code editor.
- Photography currently uses a camera/viewfinder illustration. Replace with an owner-supplied photo when available. Never present stock/generated photos as the owner's photography.
- On small screens (currently <=650px), stack copy then visual for both sections; avoid horizontal overflow and preserve logical reading order.
- Preserve simple social icons, but ensure accessible names and focus states.

Next UI iteration: inspect the actual page at desktop/tablet/mobile widths and in both themes. Tune rhythm, alignment, proportions and hero spacing if needed. Do not revert to boxed feature cards. The design goal is two related expressions of the same personality, not two separate product dashboards.

## 6. Interaction design

### Theme switching

Current `src/components/layout/ThemeToggle.tsx` uses a three-position sliding control: sun / system / moon. Default is system (not light). The user's explicit selection persists in localStorage. System follows OS preference, including OS changes while the site is open. Selecting system removes the explicit HTML theme override. Current CSS uses `data-theme`, media queries and a sliding thumb. Keep the inline initialization or an equivalent safe solution to avoid a wrong-theme flash; verify hydration and no-JS behavior. No new package is necessary unless there is a clear reason.

### Hover and focus

- Header/footer links: subtle animated underline or accent color.
- Editorial sections: CTA arrow moves approximately 3px diagonally; visual element scales approximately 1.035; avoid lifting the entire section.
- Social icons: subtle movement/color change.
- Existing project cards and experience rows have restrained hover transitions; reconsider their visual density when designing Coding.
- Typical duration 150–250ms, easing smooth and restrained. Avoid layout shifts. Apply hover-only movement on devices with fine pointer/hover support.
- Keyboard focus must remain visible. Respect `prefers-reduced-motion`; animations are enhancement, not a prerequisite for accessing content.

### Scroll Reveal — deferred but explicitly requested

Old `main` used `react-awesome-reveal` and `Fade` in `src/components/About.tsx`, `Resume.tsx`, `Photo.tsx`, `Contact.tsx`, including patterns such as `<Fade triggerOnce delay={250}>`. Some sections staggered delays at 100/250/500ms.

The desired effect is content fading in with a subtle upward movement when it enters the viewport. This is **not** the same as lazy DOM rendering or lazy image loading.

- Prefer reusable viewport-reveal behavior using IntersectionObserver or the already-installed library after inspecting the dependency and implementation tradeoffs.
- Once per section by default; approximately 300–500ms, short stagger (e.g. 60–120ms) only when useful, modest movement (e.g. 8–16px). These values are suggestions, not locked specs.
- Hero/above-fold content must appear immediately. Do not delay reading or interaction.
- Content should remain available if JS fails or motion is disabled. Avoid hydration flicker, hidden focusable links and cumulative layout shift. Disconnect observers when appropriate.
- Keep this backlog item until the overall layouts are stable; then test on mobile and desktop.

## 7. Photography — next major functional area

The gallery is a core feature, not a decorative add-on to a resume. Prioritize a polished gallery experience before content-heavy professional pages. Owner's actual photographs are not yet supplied.

Recommended implementation plan:

1. Design a calm gallery landing page using the existing editorial header typography and common shell. When images exist, let them dominate the layout rather than surrounding each with UI chrome.
2. Create a typed photo metadata model, e.g. `id`, `src`, `width`, `height`, `alt`, optional `title`, `location`, `takenAt`, `albumId`. Optional EXIF may be added only when needed. Do not fabricate dates/locations.
3. Responsive masonry-like gallery preserving natural aspect ratios and logical reading/tab order. Consider simple CSS Grid with justified rows or carefully tested masonry; don't force a dependency or sacrifice accessibility just to mimic Pinterest. Avoid excessive cropping.
4. Gallery click opens a **lightbox** rather than navigating away from the page for every photo. Support next/previous, Escape, left/right keyboard arrows, close button, focus restoration, and accessible modal semantics. Use native dialog or a well-tested accessible abstraction. Handle scroll locking and backdrop cleanly. Touch/swipe can be added if useful; always provide visible controls.
5. Optional albums by city, trip, country or theme; make category decisions once there is a collection. Avoid premature filter controls.
6. Next.js Image or an equivalent optimized responsive image pipeline: explicit dimensions, accurate `sizes`, lazy-load below-fold images, prioritize only genuinely critical assets, avoid CLS, don't download full-res originals for every thumbnail. Preserve image quality. Consider privacy: remove GPS and other sensitive EXIF from public derivatives. Keep private originals out of the public repo if appropriate.
7. Until photos arrive, retain a minimal honest empty state or a clearly labeled local development-only fixture. Do not ship pretend photos or captions as real work.

Suggested future paths (adapt to actual needs):

```text
src/app/photography/page.tsx
src/components/photography/PhotoGallery.tsx
src/components/photography/PhotoLightbox.tsx
src/data/photos.ts
public/images/photography/
```

No database, upload dashboard, cloud storage or external photo service is necessary yet. Static typed data and local optimized assets are enough for an initial personal site. Revisit only if collection size or deployment constraints justify it.

## 8. Coding and About — structure first, content later

Coding: an editorial page for things the owner builds. Existing route has Projects first, Experience second. Preserve this order initially; consider technical interests/stack and optional case studies later. Avoid overly granular abstractions or charts for skill proficiency. Cards are permissible for actual project previews if they serve the content, but don't let them make the page feel like a SaaS dashboard.

About: human introduction, background, interests, optional education and contact/resume. Avoid duplicating Coding experience unnecessarily. Do not rewrite formal biography or expand resume details without need.

`src/data/portfolio.ts` currently provides shared project and experience data. Extract additional typed content modules only as genuine needs emerge. Existing content is provisional; dates, external links, graduation details, and employer-related metrics must be owner-verified before public release. Do not expose confidential work information.

## 9. Engineering approach and roadmap

### P0 — Stabilize current design
- [ ] Inspect actual checkout; compare current implementation to this handoff.
- [ ] Run baseline build, lint and typecheck. Inspect package scripts; if `next lint` is obsolete/incompatible, migrate to the appropriate ESLint CLI after checking current configuration. Do not conceal baseline errors.
- [ ] Test header navigation, direct routes, `/work` redirect, themes and homepage desktop/mobile layout.
- [ ] Refine the alternating editorial layout based on real browser screenshots, keeping the approved direction.

### P1 — Functional UI
- [ ] Establish gallery metadata model and responsive layout.
- [ ] Build accessible photo lightbox and navigation; test empty/single/multiple photo cases.
- [ ] Prepare optional album structure without requiring real content now.
- [ ] Refine Coding and About page layouts for visual consistency with Home.
- [ ] Extract reusable Header/Footer or section components where repetition actually exists. Keep Server Components by default; Client Components only for interactivity.

### P2 — Polish
- [ ] Implement scroll reveal (see section 6).
- [ ] Test motion preferences, keyboard accessibility, image loading, mobile navigation, dark-mode readability and interaction consistency.
- [ ] Custom 404, optionally reusing original cat artwork.
- [ ] Clean obsolete components, CSS and dependencies only after reference checks; do not delete owner assets indiscriminately.
- [ ] Add suitable metadata, Open Graph, sitemap, robots and CI; verify links and performance.

### Deferred — content and release
- [ ] Owner supplies final photos, project copy, resume and profile details.
- [ ] Decide albums, project case studies and deployment details based on real content.
- [ ] Review final site with owner, update README, open PR and merge/deploy only after approval.

Framework upgrades, Motion, next-themes, MDX and a larger design-system library are optional decisions, not mandatory deliverables. Earlier roadmap mentions them but current implementation deliberately uses existing dependencies and native CSS. Prioritize a cohesive result over changing the stack.

## 10. Validation and collaboration

- Use `npm ci`, `npm run build`, configured lint command, and `npx tsc --noEmit` (or existing typecheck script). Record actual results; do not claim tests were run when unavailable.
- Browser checks: widths around 375, 768, 1024 and 1440px; system/light/dark; reload after theme switch; keyboard traversal; reduced motion; direct route reload and history navigation; gallery keyboard/focus/scroll behavior when implemented.
- Check for hydration errors, unintended horizontal scroll, layout shift, broken links, stale CSS references and inaccessible contrast.
- Keep changes small and coherent. Use Conventional Commits, e.g. `feat: add accessible photography lightbox`, `style: refine editorial spacing`, `fix: resolve theme hydration flash`.
- No force pushes, resets, automatic merges or deployment without owner approval. Respect uncommitted local changes.
- Update the roadmap when design direction changes. Report files touched, decisions, limitations, and verification results. Ask for owner input when genuinely subjective design changes or personal content choices are necessary; otherwise use reasonable reversible defaults.

## 11. Suggested instruction to the next agent

Read this handoff and inspect the working branch. Continue the existing Minimal Editorial personal site, not a resume-first redesign. Preserve the approved alternating homepage, shared canvas, sliding system/light/dark theme control and subtle interactions. First validate and refine the existing UI; then implement the Photography gallery and accessible lightbox with content-independent structure. Keep formal content and writing out of scope for now. Defer scroll reveal until layouts are stable. Make small, reviewable changes and report actual tests and unresolved issues. Do not merge into main or deploy without approval.

# mangoz34.com implementation roadmap

Updated 2026-12-26 · Integration branch `plan/personal-site-next` · Candidate `feat/photo-sharing`

**Next up is [release review](#phase-5-release-readiness).** A visitor should be able to share a photo, recover from a failed request and return to the same place without losing context. Keep Home short, with Photography and Journal covers, Projects through Journal and the personal story on About.

This is the active backlog. The [PR sequence](v2-design-system-plan.md#implementation-order) covers five Mango UI changes and the first Photography feature. The [handoff](v2-agent-handoff.md) lists the code paths. Use the [verification log](development-status.md) for evidence. Phases 1 and 3 are integrated. Checked work in phases 2, 4 and 5 was verified locally on the candidate branch. Confirm the live Sites version separately.

## Delivery order

| Phase | Outcome | When to start |
| --- | --- | --- |
| [1. Mango UI](#phase-1-mango-ui) | Consistent actions and predictable recovery | Complete on the integration branch |
| [2. Photography](#phase-2-photography) | Reliable share previews and measured loading improvements | See the [before and after measurements](gallery-benchmark.md). |
| [3. Journal](#phase-3-journal) | Browse flights, shows and trips while keeping flight dates private | Implemented ahead of Phase 2. See the [current delivery plan](agy-plan.md) for trips and concert records. |
| [4. Admin](#phase-4-admin) | Safer edits and recoverable uploads | Local owner and recovery checks passed on disposable data. |
| [5. Release readiness](#phase-5-release-readiness) | Reproducible release and rollback | Run alongside phases 1–4. Apply the checklist to each release candidate. |

P0 covers release prerequisites. P1 is the next implementation work, P2 covers follow-ups and P3 covers experiments. A release can ship a verified subset. Future features do not block publication.

## Current architecture (`plan/personal-site-next`)

| Area | Current behavior | Where to edit |
| --- | --- | --- |
| Home | Photography cover first, Journal globe cover second, short intro and social links | `src/app/page.tsx`, `HomePhotographyCover.tsx`, `JournalCover.tsx` |
| Photography & Albums | Public gallery (`photography` collection), album shelf, standalone `/album/`, Masonry and Contact Sheet, shared lightbox and URL state | `src/components/photography/`, `src/app/photography/`, `src/app/album/` |
| Photo Map | Vector Monochrome Relief globe with zoom-tier clustering (`2.2×` / `4.5×`, 200 km same-country overview merge). Cluster hover previews cycle member frames under the primary cluster label. The city list keeps individual city names | `src/components/photography/PhotoMap.tsx`, `mapClusters.ts`, `src/components/globe/` |
| Journal & Projects | `/journal/` hosts the Flight Log globe, concert Live Archive and Projects shortcut. `/projects/` lists selected projects (Worker 308 redirects `/coding/` to `/projects/`, with a static redirect from `/work/`). `/oshikatsu/` hosts the standalone concert photo gallery | `src/app/journal/`, `src/app/projects/`, `src/app/oshikatsu/`, `src/components/oshikatsu/` |
| About & History | Seattle intro, experience, education, contact and résumé on `/about/`. Site history on `/versions/` | `src/app/about/`, `src/app/versions/`, `src/data/` |
| Owner management | Authenticated Worker admin UI for photos/albums/collections (`index.html`), flights (`flights.html`), draft/public shows (`shows.html`) and trips (`trips.html`) | `sites-worker/admin/`, `sites-worker/index.mjs` |
| Hosting & Storage | Next.js static export bundled into a Sites Worker. D1 (`drizzle/0000`–`0006`) stores photos, albums, album presentation, flights, shows and trips. R2 stores display/thumb variants | `sites-worker/build.mjs`, `drizzle/` |

## Verified baseline

The [original visitor plan](personal-site-next.md) and [concert handoff](oshikatsu-implementation-plan.md) preserve earlier use cases. Follow the current routes above. Keep the [confirmed cluster behavior](photo-map-preview-plan.md) when changing either globe.

- [x] Repeatable packaged-Worker gate (`npm run verify:release`) covering routes, assets, anonymous access, all 7 migrations (`0000`–`0006`), photo/album/flight/show/trip lifecycles, upload failure recovery, and globe/cluster tests. See [photo release checkpoint](photo-release-checkpoint.md).
- [x] CI workflow (`.github/workflows/ci.yml`) runs `npm ci`, `npx tsc --noEmit`, `npm run lint`, `npm run verify:release` on Node 22 and isolated Chromium checks on the static export for `main`, `refactor/v2`, and `plan/personal-site-next` without deploying.
- [x] Local Worker rollback rehearsal verified against an isolated build of `38028c4` with `PHOTO_ROLLBACK_WORKER` (68/68 on `c2bf26f`, 65/65 on `385517a`).
- [x] Isolated local preview verified in headless Chrome (`preview.mjs`, 8 local WebP fixtures) at 375 / 768 / 1440 px × light/dark/system, overview cluster preview keeping primary `"Tokyo"` caption on frame 5, cluster click-to-zoom, simulated touch pinch, city filtering, and lightbox open/switch/Escape focus & `scrollY` restoration.
- [x] Both gallery layouts share album filters, capture-date order and a viewer. Public photo and album links, Shuffle, city ↔ airport links, concert albums and show management already exist.
- [x] The [Mango UI contracts](design-system.md#shared-controls-and-verification) cover actions, switches, retry focus and viewer input. [Integration CI at `c6de618`](https://github.com/mangoz34/mangoz34.com/actions/runs/51856712766) passed 81 tests and the Chromium checks. It skipped the optional previous-Worker test. Hosted rollback remains open.

## Phase 1. Mango UI

- [x] **P1** Completed the [five-PR sequence](v2-design-system-plan.md#implementation-order). Shared copy feedback, Flight Log retry, native field styles and typography are covered by the isolated lab and [browser checks](../README.md#mango-ui-browser-checks).
- [x] **P1** Verified the complete visitor path with synthetic data. Choose a city and album, change layout, open a photo, copy its URL and use Back. Confirm the original selection, scroll position and focus. Opening the URL in a fresh session should show the same public photo without local preferences.

## Phase 2. Photography

- [x] **P1 · `feat/photo-sharing`** Add per-photo and per-album Open Graph previews. Reuse [the existing URL rules](../src/components/photography/galleryNavigation.ts). Resolve published records in the [Worker](../sites-worker/index.mjs) before returning HTML so previews work without JavaScript. Keep the current site metadata as fallback.
  - Verify the initial HTML for Photography, 推し活, an album and a photo inside an album. Use escaped titles, absolute public URLs and a public image. Test rename, missing ID, wrong collection, removed membership, draft and unpublish. A new anonymous request must never reveal a private title or image, even after an owner view. Document third-party cache limits.
- [x] **P1 · Gallery performance** Compare 100 and 1,000 synthetic photos under identical mobile and desktop conditions. Record response bytes, request count, first visible thumbnail, first full photo and next-photo latency. Measure cold and warm opens in Masonry and Contact Sheet before changing loading behavior.
- [x] **P1 · Viewer preload** Trial loading only adjacent photos in the current filtered or shuffled order. Stop on close or selection changes, respect data-saving preferences and avoid duplicate downloads. Keep the change only if measured navigation improves without delaying the first image. Consider pagination only if the measurements justify it.
- [x] **P2** Start with year, then camera and lens filters using public metadata. Missing values must leave photos discoverable. Test combined filters, zero matches, clearing and Shuffle. Keep capture-date order as the default.
- [x] **P2** Explore custom album ordering and descriptions with stable links and defaults for old records. Trial mobile swipe transitions separately. Retain caption scrolling, zoom, gesture thresholds and reduced motion.
- [x] **P3** Prototype camera and lens statistics only if public EXIF coverage supports useful counts. Report missing values and exclude GPS.

## Phase 3. Journal

- [x] **P2 · Flight statistics** [#18](https://github.com/mangoz34/mangoz34.com/pull/18) adds filtered distance estimates, unique airports, known carriers and models. Count repeated legs separately and airport-only visits as visits. Dates remain private.
- [x] **P2 · Live Archive** Both `/journal/#oshikatsu` and `/oshikatsu/` filter published shows by artist and year. Shows without photos or Instagram remain visible. Returning to a visible tab refreshes public associations.
- [x] **P2 · Travel timeline prototype** [Design Lab](../src/app/design/_lab/trip-preview.tsx) demonstrates manual ordering and withdrawal of sample legs and albums. City links work independently. Nothing infers a trip from connections, timestamps or EXIF.
- [ ] **Owner review before release** Confirm actual trip membership with Jerry. Use the owner editor to confirm ordering, airport visibility and linked albums. Keep the public flight response free of private IDs.

- [x] Extend concert browsing and owner search, then verify album withdrawal on both public surfaces.
- [x] Move album curation and trip editing from fixtures to isolated persistence per [B3–B4](agy-plan.md). No real trip assignments without owner review.

## Phase 4. Admin

The [photo editor](../sites-worker/admin/admin.js) already supports multi-select, bulk moves, visibility and location changes, single-file drop, upload status and Home and album covers. Keep single-photo upload, editable titles and optional EXIF.

- [x] **P2 · Batch editing** Show selected count, destination and changed fields before applying updates. Extend metadata editing only to agreed fields. Preserve untouched values, distinguish clear from unchanged and report partial failures by item. Retry only failed items.
- [x] **P2 · Upload and covers** Distinguish preparation, upload, completion and failure. Show recovery steps for interrupted uploads. Test a 36 MB image without EXIF, unsupported inputs and a lost response without duplicating a photo. Verify separate Home and album cover fallbacks after moving or withdrawing a cover.
- [x] **P2 · Owner UI** Reuse proven spacing, field and feedback conventions in the separate Worker admin assets. Keep owner code and data out of the public export. Check keyboard and narrow layouts for photos, flights and shows.
- [x] **P2 · Export and recovery** Design an owner-only export of D1 records and an R2 media inventory. Rehearse restoration on disposable bindings and reconcile IDs, media variants, covers and visibility. A manifest alone cannot restore image bytes. Keep real backups outside Git.

### Scope and storage

Use fixtures for proposals that need new fields. Document compatibility, migration, backup and rollback before changing persistent storage. Defer a CMS, writing platform, framework upgrades, new dependencies and cross-repository UI packaging until a concrete need and separate approval.

## Phase 5. Release readiness

Follow the [P0 release checklist](photo-release-checkpoint.md). Record each check against the candidate SHA.

- [x] Build from a clean checkout and run [the project checks](../AGENTS.md#verify-and-hand-off). Repeat the isolated local preview, previous-Worker test and relevant browser journeys. Record the environment and any skips.
- [ ] Check Safari and iOS on physical devices. Exercise touch gestures, trackpad input where available, clipboard fallback and large-image decoding.
- [x] Removed the legacy static Pages workflow on the candidate branch. The workflow on `main` remains untouched until integration.
- [ ] Provision an isolated hosted preview with non-production D1 and R2 bindings, apply migrations `0000`–`0006` in order, and verify gateway owner identity and anonymous boundaries (`/photo-admin/` 404, `/api/photo-admin/photos` 403, `/api/photo-admin/session` 200 `canManage=false`).
- [ ] Rehearse full owner lifecycles (disposable photo upload/publish/album/Home cover & per-collection album cover/unpublish, flight log, and shows) plus hosted Worker rollback on the preview bindings. Back up production data separately before schema changes.
- [ ] Review project links, dates, résumé, contact links, concert entries, alt text and public location precision with Jerry. Compare the candidate with the live Sites version and document any divergence.
- [ ] Record the candidate, current Sites version, migration state, recovery steps and observed rollback result. Request explicit approval before merging into `main`, publishing to Sites or touching production data.

### Branch maintenance

At `c6de618`, the integration history includes `test/p0-map-release`, `refactor/mango-gallery-controls`, `refactor/mango-actions-feedback`, `fix/mango-ui-review` and `docs/agent-guide`. Check each remote head for newer commits and open dependencies before retiring it. Preserve `plan/personal-site-next`, `main` and the historical `refactor/v2`. Branch cleanup can proceed separately.

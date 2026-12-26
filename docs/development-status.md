# Verification log · 2026-12-17

Sites v16 source `97703f49735e7be7c467a86fd59f767117ef610b` → GitHub `a5526c4` on refactor/v2. All 52 tracked application, asset, configuration and migration files compared byte-for-byte with the Sites checkout. Hosting identity stays with Sites. GitHub retains its own documentation, agent instructions and workflows.

## Passed locally

- Node 26.11.1, npm ci from offline cache, TypeScript no-emit check, Next lint and production build including the Worker. The initial build failed on out/CNAME. Removing the Pages-only public/CNAME restored the v16 file set and fixed packaging.
- In-process Worker requests returned 200 for /, /photography/, /coding/, /about/, /work/ and /resume.pdf. An unknown path returned 404. With no identity, the admin UI returned 404, the photo admin API returned 403 and the session returned canManage=false.
- The five routes matched live HTML text after removing scripts, tags and whitespace differences. The live résumé matched the PDF byte-for-byte. Public gallery and home-cover requests returned 200 with three photographs and a selected cover at check time.

## Still open

No browser screenshot comparison, authenticated edits, storage writes or migration against production were performed. Local Node differs from CI's Node 22. The legacy Pages workflow still targets main. See [P0](v2-refactor-plan.md) before any release. This sync did not change the live deployment.

## Local Masonry preview · 2026-12-17

The preview uses CSS columns and the existing photo order. Build, typecheck and lint passed. Browser checks with the three published JP photos confirmed one column at 390px, two at 760px and three at 1280px without horizontal overflow. Checked album selection, opening a photo, advancing and closing the lightbox. Larger albums and Contact Sheet remain untested. No deployment.

## Contact Sheet preview · 2026-12-17

Build, typecheck and lint passed. At 1280px the grid had five columns with 190px square thumbnails. At 375px it had three 109px squares and no horizontal overflow. Both drag directions retained the JP filter. Opening the second thumbnail selected the second photo in the shared viewer. Only three public photos were available for this check. No deployment.

## Published Sites v17 · 2026-12-17

Source 01bb692c573d4efcaefb1adf9969068899f9bdd5. Production build, TypeScript and lint passed. Verified both icon-only switches on https://mangoz34.com/photography/ with the three public photos. Checked Masonry, Contact Sheet, the Sony wordmark, Details and Photo mode. Storage and the admin workflow were unchanged.

## Photo Map local preview

Verified build, TypeScript, lint and a 375px map layout. Home markers link to filtered Gallery URLs. Checked Tokyo (2), Kamakura (1), Kumagaya (1), clearing the filter, browser Back and Contact Sheet persistence between city selections. The preview covers these three cities only. No production changes.

## World map local preview

Supersedes the Kanto preview. Verified no Photo Map on Home, Photography placement, OpenStreetMap tiles, dragging, world view, cluster expansion, city selection, fit-to-photos and 375px layout. The four public photos mapped to Tokyo, Kamakura and Kumagaya automatically. Build, lint, typecheck, admin syntax and three city index tests passed. Authenticated upload/edit and physical touch gestures remain untested. No production deployment.

## Published Sites v18 · 2026-12-17

Sites source `f4f84cdca2ceb0dd299a5a7527b80aef1cd658c4`. Verified the map on https://mangoz34.com/photography/#photo-map with four public photos and three cities. Selecting Tokyo returned two photos. The public gallery response matched the pre-release snapshot byte-for-byte. The anonymous admin route returned 404 as designed. No changes to storage or identity settings. Owner upload testing remains pending.

## Mango UI review branch · 2026-12-17

Based on Sites v18 sync `50611f3`. Extracted the first shared foundations;
reused one segmented control in theme and photo modes; added a development-only
`/design/` lab and a Worker smoke suite. No dependencies, production data,
hosting settings or release workflows changed.

- Node 24.24.0: production Next/Worker build, TypeScript, lint, three
  photo-place tests and three Worker smoke tests passed. The built Worker
  returns 404 for the design lab and does not expose anonymous owner routes.
- Chromium: compared Home, Photography, Coding and About against `50611f3`
  at 375, 768 and 1440px in both schemes with reduced motion. All 24
  full-page image pairs matched pixel-for-pixel (local fixtures, not live
  data). Checked the development route, theme persistence and system
  changes, empty/single/mixed gallery, album keyboard selection, layout
  pointer drag, lightbox arrow handling, Escape and focus restoration.
- Not run: Node 22 CI, physical touch/assistive-technology checks,
  authenticated uploads, storage writes, or live deployment.

## Astryx lab-only iteration · 2026-12-17

Continues `feat/mango-ui-astryx` at `72a1f15`; the gallery-recovery
branch is not part of this lab. The workbench now has a theme-aware contrast
readout, manual-activation content tabs, a native disclosure example and
the original Photography fixtures. This iteration changes only
`src/app/design/` and documentation; no production component or stylesheet
source, dependency, data, or deployment configuration changed.

- Node 22.24.0: baseline and candidate builds passed. Candidate TypeScript,
  lint and six Worker/city checks passed. The production build excludes
  the design route and lab content.
- Chromium at 375, 768 and 1440px: verified Light/Dark/System contrast refresh,
  disclosure, one tab stop, disabled-tab skipping, focus re-entry,
  Enter/Space activation, wraparound and empty fixture. Compared four
  public pages × three widths × two themes against the previous branch:
  all 24 screenshot pairs were pixel-identical with map tiles masked
  and photo/cover responses stubbed. Physical touch and screen-reader
  checks remain pending before promotion.

## Photo release checkpoint review branch · 2026-12-17

Independent of the earlier Mango UI pilot, based on `refactor/v2` at
`50611f3`. Added `npm run verify:release` and an isolated preview checklist.
With the old Worker, the two database failure cases reproduced orphaned
image variants and an error response after a committed upload. The new Worker
checks for the committed row before cleaning up; it retains the images when
that check is unavailable.

Node 22.24.0: Next/Worker build, standalone typecheck and lint passed.
All 10 tests passed (seven Worker and three city lookup cases). The Worker
suite applied the actual migrations to SQLite and checked the complete photo
lifecycle, authorization boundaries, routes/assets and injected failure cases.
No production storage, workflow, identity setting or deployment was changed.
Next: rehearse the owner photo lifecycle and rollback on separately bound
hosted preview storage, then decide how to retire the legacy Pages path.

## Gallery recovery and rollback rehearsal · 2026-12-17

Based on photo release checkpoint `aa21ffc`. Photography now distinguishes
loading, confirmed empty and failed requests, and retries without losing
available photos or changing the selected gallery layout. No schema change.

- Node 22.24.0: candidate and `50611f3` prior source both built. Candidate
  lint, TypeScript and all 11 tests passed. The rollback test switched
  candidate → prior → candidate over the same isolated fixture storage and
  verified public gallery, cover, image bytes and draft privacy.
- Chromium at 375, 768 and 1440px: checked initial loading, confirmed empty,
  offline and server failures, in-page retry, duplicate-retry prevention,
  local fixture retention, layout preservation and keyboard focus behavior.
- No hosted preview, hosted identity check, production data access, merge or
  deployment. Next release gate: repeat on separately bound hosted preview
  storage and confirm how the legacy Pages path will be retired.

## Integrated review · 2026-12-17

Combined the Astryx lab and gallery recovery branches. A delayed successful
retry could change the open image because new uploads precede local photos.
PhotoGallery now tracks selection by ID. A temporary React/jsdom check with
mocked map, image and feed reproduced the jump before the fix and verified
selection, arrow navigation and duplicate retry prevention afterwards.

Node 24.24.0 passed the production build, TypeScript, lint and 14 tests,
including rollback against 50611f3 and exclusion of the design route.
Chromium was unavailable for this combined run. Repeat the browser checks
and hosted storage rehearsal before publishing.

## Photo upload quality · 2026-12-17

Raised the source limit to 100 MB and aligned Worker dimension validation with
2560 px displays. Kept the existing payload budgets. Added dimension boundary
tests and signature checks for JPEG, PNG and WebP with missing or generic MIME.

Node 24 passed build, typecheck, lint and 15 tests including rollback against
1326507. Local Chromium with isolated storage accepted a generated 36 MiB PNG
in both WebP and forced JPEG output modes, accepted a no-EXIF WebP with missing
MIME, and rejected a 101 MiB file before encoding. Simulated oversized encoder
results triggered lower quality and then smaller dimensions. Physical Safari
and hosted upload checks remain pending. No production data was changed.

## Gallery capture order and masonry · 2026-12-17

The public gallery sorts by capture date after filtering. Contact Sheet and
the lightbox use that same list. Masonry computes positions from source
dimensions and measured grid width, preserving DOM order. The owner list,
photo records and cover selection are unchanged.

Node 24 passed the production build, typecheck, lint and 18 tests including
rollback against v19. Checked placement calculations for the four published
frames and mixed ratios at one, two and three columns. The managed preview
passed an unsupported --host argument to Next.js. Visual checks for resizing,
album selection and lightbox focus remain pending.

## Lightbox viewport fit · 2026-12-17

The viewer measures the available stage and wrapped caption instead of assuming
a fixed 230px allowance. The image scales proportionally. A very long caption
can scroll independently. Compact spacing preserves room on short screens.

Production build, TypeScript, lint and 18 tests passed with the v20 rollback
artifact. Chrome preview used synthetic images with public gallery dimensions
and metadata at 1363×936, 375×667 and 844×390. Portrait and landscape prints
and the photo-only view fit without vertical overflow. Physical Safari testing
remains open.

## Local About draft · 2026-12-17

Reworked About around the photo map and Discord bot. Build, typecheck and lint passed. Chrome screenshots before and after at 375, 768 and 1440px in light and dark with reduced motion confirmed the portrait loaded and no horizontal overflow. Exported résumé matched the source PDF. Static preview excludes live gallery data. Review the first-person copy and confirm the city links against live data before publication. No deployment.

## Published About · Sites v22 · 2026-12-17

Sites v21 was ahead of the local v18 baseline. Applied only the About page and its CSS to v21. Published source 4d020304310e12ecb68092c7ba8b66a912ce8fbb with existing access and bindings. Confirmed the portrait caption and Discord bot text at https://mangoz34.com/about/. Copy remains provisional. Synced intervening application changes into the local working tree.

## Mango UI · local follow-up

Extracted typography, layout, motion and shared PageIntro. Added spacing specimens to the development lab. No additional deployment. npm run verify:release, npx tsc --noEmit and npm run lint passed. All 18 tests passed with PHOTO_ROLLBACK_WORKER pointing to the v22 build, using isolated storage. The Worker returned 404 for the design lab.

Compared static v22 and candidate Home, Coding, About and Photography at 375, 768 and 1440px in both system color schemes with reduced motion. First run showed raster differences. All 24 PNG pairs matched with GPU disabled and image decoding awaited. Static checks exclude live photo data. On the 375px development lab verified theme keyboard selection, persistence and system mode, fixture counts 0/1/3, Contact Sheet, lightbox opening, ArrowRight and Escape with focus back on a thumbnail. Next review section headings and tab accessibility per the Mango UI plan.

## Local About copy and flight log · 2026-12-18

Applied the owner's Seattle introduction and photo map link. Build, typecheck and lint passed. The standalone globe was checked in an isolated Chrome profile at 1280 and 375px. Verified sample separation, adding an airport and a route, persistence across reload, and removal. Browser-local storage has no cross-device sync. No production changes. Review the prototype and agree on what travel information to share before integrating it into About.

## Sites v23 · 2026-12-18

Published e4fcceadf2cb57a76b661773eadd24d375f0b94e from the v22 Sites source. Seattle introduction, browser-local Flight log and Photo Map share the new globe design. No changes to D1, R2, owner tools or site access. Build, lint, TypeScript and all 18 isolated tests passed with the v22 rollback Worker. At 375px and 1280px on mangoz34.com, checked a local flight across reload, keyboard rotation, reset, Tokyo label selection (3 of 5 photos), clear, Back and Kumagaya list selection (1 photo). No horizontal overflow. Physical touch and cross-device record sync remain outside these checks. GitHub working copy retains the separate Mango UI refactor.

## Sites v24 · Globe zoom

Published d1b4a6429032f4b9730486cf610ceef37d8f9fdc from v23. Only Globe.tsx changed in Sites. Production build, typecheck, lint and 18 isolated tests passed including v23 rollback. Checked both globes locally and on mangoz34.com in Chrome at 375 and 1280px. Verified simulated pinch in and out, continued rotation, wheel, keyboard, 8× limit, reset, city filtering, clear and Back. Physical phones and Safari trackpads were not tested.

## Local globe composition after v24

Split the shared Globe into camera math, canvas rendering, a gesture hook, controls and page-specific composition. Decoupled label layout from selection and added five camera tests to release verification. No new dependency or deployment.

Build, TypeScript, lint and 23 tests passed including rollback against v24. Local Chrome tested 375px dark and 768/1440px light with reduced motion, simulated pinch, drag, wheel, keyboard, reset, flight persistence and city filters with the public gallery snapshot. Five section screenshots matched byte for byte. At 1440px the flight log had 110 pixels of raster variance within the zoom controls, with no differences on the globe. Physical touch and Safari remain unverified.

## Local smooth zoom after globe refactor

Production build, typecheck, lint and 25 tests passed including v24 rollback. A local headless Chrome run with GPU disabled drew 15 zoom steps instead of one for a -200 wheel delta. For 40 successive -14 wheel inputs the longest measured canvas draw interval fell from 49 to 18 ms on About and 50 to 23 ms on Photography. Both finished at 4.5722×. These measurements describe this run only.

Verified simulated pinch, rotation, reset, filters and keyboard at 375/768/1440px. Verified interrupting zoom with reverse input and Home, and toggling reduced motion at 1280px. All six globe images matched after reset, with minor raster differences outside the globe in three section captures. Physical devices and Safari remain untested. No deployment.

## Local globe inertia

Added follow and release motion for pinch and rotation, trackpad easing and a longer wheel response. Turned off redundant shadows after drawing the ocean. Build, lint, typecheck and all 27 tests passed. Chrome at 375px and 1280px verified both globes glide after a flick, stop on a new press, stay still after a held drag and continue zooming briefly after simulated pinch release. Physical phone and Safari trackpad feel still need hands-on review. Local only.

## Published Sites v25 · 2026-12-18

Published source 851453ab53430c6ce677fca01df8d122b64913f8 from v24 with the Mango UI foundations and shared inertial globe. Verified identical src trees, package.json and globe tests between Sites and the GitHub feature branch. The release build, typecheck, lint and 27 tests passed, including rollback against the v24 Worker. Hosting access and photo storage were unchanged.

Verified both globes on mangoz34.com in Chrome at 375px and 1280px. Dragging and releasing produced a glide, pressing stopped it, and holding still before releasing prevented drift. Simulated pinch continued briefly on release. Selecting Tokyo returned three frames and clearing restored all five. Physical phone and Safari trackpad checks remain open.

## Local Photo Map interaction update after v25

Added toggle-off city filters, three-second city previews, shared pin and label hit testing, and local wheel/touch handling. Build, typecheck, lint and all 28 tests passed with v25 as the rollback Worker. Checked Chrome at 1280px and simulated 375px using a public gallery snapshot and live thumbnails. Tokyo toggled between three and five photos on both the map and list. Verified thumbnail changes, keyboard preview, Escape, reduced motion and scrolling outside both globes. The mobile check used simulated touches. No publish or GitHub push.

## Published Sites v26 · 2026-12-18

Published source 0897c8f53e783d3eae6b3ba313cacce7a94d5503 from v25. The release build, typecheck, lint and 28 tests passed, including rollback against v25. The GitHub branch and Sites checkout had identical src trees and globe tests. No changes to hosting access or photo storage.

On mangoz34.com, Chrome verified thumbnail rotation after three seconds, toggle-off on both the Tokyo label and city button (three photos back to five), and scroll containment at both zoom limits and during simulated touch. Checked 1280px and simulated 375px layouts, keyboard preview, reduced motion and normal page scrolling outside both globes. Physical mobile hardware remains untested.

## Local Flight Log management after v26

Added the schema-only 0002_flights migration, owner flight editor and aggregate published routes. The build now bundles the airport index in the Worker. No sample flights or personal dates appear in the public response. Old browser records can be brought into the form individually on the same origin.

Build, typecheck, lint and 30 tests passed, including rollback against the v26 Worker. A local Chrome run used a disposable SQLite database and separate simulated owner and anonymous origins. Verified airport search, draft creation, publication, edit, withdrawal, deletion, anonymous admin denial, date exclusion, 375px and desktop layouts and refresh on a simulated visibility change. No test entries remain. Hosting identity and hosted D1 migration remain unverified. No deployment or GitHub push. Apply only the pending migration on release and verify the owner flow before entering real trips.

## Local flight details · 2026-12-19

Migration 0003 adds nullable flight number and aircraft fields after 0002. Flight details are entered manually. No third-party flight service is used.

## Published v27 · 2026-12-19

Sites source aac4c5f6b4c949f1539500ef18b103b6fe2c4a67 includes the manual Flight Log and migrations 0002 and 0003. Build, typecheck, lint and 31 tests passed including rollback against v26. Local Chrome verified manual entry, reload, publication, edit, withdrawal, deletion and guest visibility at desktop and simulated mobile widths. Hosted D1 now lists flights. On mangoz34.com the public route API and About returned 200 and the anonymous admin API returned 403. Authenticated production writes remain untested. No test records were sent to production.

## Local About · 推し活 · 2026-12-19

Added the jcphotographh profile at /about/#oshikatsu between Flight log and School. Build, TypeScript, lint and 31 tests passed. Chrome loaded the profile avatar and six images at 320, 375, 430, 768 and 1280px with no page overflow. Tested light and dark layouts. Instagram supplies the light embed and can restrict access. No deployment or push.

## Published v28 · 2026-12-19

Sites source 9aa2a430de3bd369f06c6b3b838d0e29dc605b3b adds 推し活 below Flight log without changing the hero introduction. Build, typecheck, lint and 31 tests passed. On mangoz34.com Chrome loaded the avatar and six Instagram images at 1280px and 375px without horizontal overflow. GitHub remains at v27.

## Local airline marks · 2026-12-19

The owner editor and public route list share 51 local airline marks. The public response now includes distinct two-character carrier codes from published legs only. Full flight numbers, dates, aircraft and drafts remain private. No database change. Check the upstream trademark notice before public release. Build, typecheck, lint and 31 tests passed. Local Chrome verified all PNGs, owner preview, public display, unknown-code fallback and removal on withdrawal. No deployment or push.

## Published v31 · 2026-12-19

Sites source a0c1f27b4596ef78c150a346aa94addf7f7e62cd preserved the v30 photo upload changes. Build, TypeScript, lint and 31 tests passed with v30 as the rollback target. At launch Chrome rendered 22 marks across 20 routes covering nine carriers at 1280px and simulated 375px. The live public API returned only airport details, counts and two-character carrier codes. No production records were edited. This release was published through Sites only.

## Local individual flight list after v31

About uses /api/flights?view=log for individual published legs in editor order. Repeated flights have independent selection and share globe geometry. Only a carrier prefix and a route reference are included per entry. Dates, numbers, aircraft and database IDs stay private. Build, typecheck, lint and 32 tests passed. Disposable SQLite and Chrome at 1280px and 375px verified duplicate selection, five complete rows, logos, counts and draft exclusion. No production changes. Preserve the hosted v30 photo uploader changes when applying the Flight Log diff to v31.

## Published v32 · 2026-12-19

Sites source 26d0eab8ead9a2b71adb47a49d591108a35f008d preserves v31 and the hosted photo upload fix. Build, TypeScript, lint and 32 tests passed. At release Chrome on mangoz34.com showed 23 individual flights and 23 marks across 20 routes at 1280px and 375px. Repeated legs selected independently, counts matched the aggregate API and each public entry contained only its route reference and carrier. No database changes or GitHub push.

## Flight number and aircraft layout after v32

Replaced the row sequence label with the full flight number above the aircraft model. On deployment this includes previously published legs. Airport-only visits, drafts, dates and database IDs expose no additional metadata. Updated the editor's publication notice. The aggregate API remains unchanged. Build, typecheck, lint and 32 tests passed including rollback against v32. Chrome verified three widths (320, 375 and 1280px), repeated selection, missing models and draft exclusion using temporary data. No deployment.

## Personal site preview · plan/personal-site-next · 2026-12-23 PST

Built from 38028c4. The earlier refactor/v2 and Sites v26 notes predate the flight log. No deployment or schema changes.

- Production build, TypeScript and lint passed. All 34 Node tests passed with PHOTO_ROLLBACK_WORKER pointing to a separate build of 38028c4.
- Chrome checked Home, Photography, Coding, About and Site history at 375, 768 and 1440 px with reduced motion, dark on mobile and light on larger screens. No horizontal overflow. Verified the administrator link on 4441 and visitor pages on 4442.
- Followed TPE → HND to three Tokyo photos, shuffled across rounds, went back one image, copied and reopened a clean link and returned to the selected flight. Tested JP album selection, Escape focus restoration, forward/back navigation and unavailable IDs.
- The workspace preview helper can opt into read-only visitor data via MANGO_PUBLIC_PREVIEW=1. Admin data stays local. No owner credentials go upstream. This helper lives outside the site repository.
- No concert dates supplied. Instagram was blocked in browser tests. Real-device gestures and the populated show list remain unverified. The history illustrations are reconstructions. Check content with Jerry before publishing.

## Second preview · plan/personal-site-next · 2026-12-23 PST

Source revision 548c0e9. Both the workspace and an isolated Git archive using the installed dependencies passed build, TypeScript, lint and all 45 tests with the rollback Worker from 38028c4. No schema changes or publication.

Chrome covered direct cover links, retry after a failed image, clipboard fallback, invalid IDs, gallery retry, a single frame, multi-touch and directional swipes, repeated Shuffle sessions, browser history, city links, airport filters and the site history viewer. The 72-frame layout check used repeated public photos in a browser-only fixture with an 80-character album name. No fixture was uploaded. The concert archive used a separate local render fixture to check empty data, optional links and descending dates. No real show data was added.

Physical-device Safari and the external Instagram embed remain unverified. The admin port uses isolated storage and the visitor preview reads the published gallery and flight list. Hosted release checks are still pending.

A 288-case browser sweep on 34bd270 checked six views across 16 widths and three theme settings for horizontal overflow, headings and unlabeled controls. No findings. On 548c0e9, two explicit Tokyo location jumps after manual rotation at 2.3× correctly returned to 1.0× centred on Tokyo.

## Oshikatsu LiveArchive · feat/oshikatsu-live-archive · 2026-12-23 PST

Branched from `origin/plan/personal-site-next` (`fbebb50`) in an isolated worktree without modifying the base branch or production data. `src/data/shows.ts` remains an empty array pending owner-approved public records.

- Extended the `Show` contract (`id`, `date`, `artist`, `venue`, optional `title`, `city`, `href`) and added pure validation/grouping helpers in `src/app/about/showArchive.ts` (calendar date checks without timezone shift, duplicate `id` rejection, and Instagram `/p/` and `/reel/` URL normalization).
- Updated `src/app/about/LiveArchive.tsx`, `src/app/about/page.tsx`, and `.live-archive` container-query rules (`@container (max-width: 440px)`) plus visible keyboard focus styles in `src/app/globals.css`.
- Added `scripts/show-archive.test.mjs` covering empty state, cross-year sorting, frozen-input immutability, same-day stability, leap-day/timezone checks, URL allowlist/rejection, React SSR escaping, and built `out/about/index.html` invariants; wired into `npm run verify:release`.
- Verified on Node 26.11.1: `npx tsc --noEmit`, `npm run lint`, and `npm run verify:release` passed (54/54 passed, 0 failed, 0 skipped with `PHOTO_ROLLBACK_WORKER` set to the local `plan/personal-site-next` Worker; 53 passed / 1 skipped without `PHOTO_ROLLBACK_WORKER`).
- Verified in offline headless Chromium across 44 viewport/theme combinations (320, 375, 390, 500, 501, 650, 651, 768, 700×320, 1280, 1440px × light/dark) for both empty production HTML and an isolated synthetic SSR fixture: 0 horizontal overflows, focus ring visible, and Instagram-blocked state keeps content and direct link readable.
- Added standalone `/oshikatsu/` Masonry gallery (`src/app/oshikatsu/page.tsx`, `src/components/oshikatsu/OshikatsuGallery.tsx`), `collection=oshikatsu` filtering in `sites-worker/index.mjs` (stored in `details` JSON without schema changes), `/photo-admin/` collection selector/sidebar view, and `/about/#oshikatsu` entry link.
- Extended `showArchive.ts` and `LiveArchive.tsx` to accept internal `/oshikatsu/?photo=<id>` and `/photography/?photo=<id>` deep links (opening in the same tab with `→`) alongside Instagram `/p/` and `/reel/` links, extracted shared `SectionHead` (`src/components/ui/SectionHead.tsx`) across Coding, Photography, Oshikatsu, and `/design/`, and updated `.github/workflows/ci.yml` to run `npm run verify:release` on `main`, `refactor/v2`, and `plan/personal-site-next` without altering `.github/workflows/deploy.yml`.
- All 55 tests passed with `PHOTO_ROLLBACK_WORKER` set to the local `plan/personal-site-next` Worker, plus `npx tsc --noEmit`, `npm run lint`, and `git diff --check`.
- Still unverified: Node 22 CI environment, live Instagram embed loading in an online browser, physical mobile Safari, and real owner-approved concert entries or uploaded concert photos. No merge or deployment.

## Oshikatsu photo navigation · 2026-12-24

Shared links retain the current gallery and strip browsing state. Home covers use the current collection from the public Worker response, with Photography as the fallback for older responses. Archive photo anchors use native navigation so a same-page link reopens the gallery without stale album filters. Verified TypeScript, lint, production build and 56 tests including rollback against the previous local Worker. No production deployment.

## Shows and standalone albums · 2026-12-24

Built on 2f12dee. Added migration 0004, public album identifiers, separate covers by collection, draft and public shows, owner controls and gallery pages. See README for migration and withdrawal procedures. Production build, TypeScript, lint, diff check and all 61 tests passed with the previous local Worker included. Tests cover mixed legacy albums, rename, hidden covers, private media, show dates, invalid associations, album deletion and URL sharing.

Local Chrome on 375px and 1280px verified a disposable upload, cover selection, draft visibility, public About and concert links, album sharing and a reopened single-photo link. Removed test data. Local SQLite and in-memory objects only. Hosted D1 migration, identity checks, R2 and release remain unverified. No deployment.

## Journal · 2026-12-24

The main navigation now has Photography, Journal and About. Journal collects the flight log and concert archive with a shortcut to Projects. The home cover uses the globe renderer and public flight data. Experience joins the portrait, education and contact on About. The Worker redirects old Coding links to Projects. Legacy About fragments and airport filters forward in the browser.

Verified the production build, TypeScript, lint and 62 tests with the pre-Journal Worker. Chrome checked the home cover, Journal, About, old airport and concert URLs and a Coding fragment at 375px dark and 1280px light. Local empty storage and blocked external embeds for these browser checks. No publication or hosting changes.

## Photo Map zoom-tier clustering & Monochrome Relief vector globe · 2026-12-25

Branched `feat/personal-site-next` from `origin/plan/personal-site-next` (`6be4b1c`).
- Added zoom-based clustering for the Photography globe in `src/components/photography/mapClusters.ts` (overview `< 2.2×` with `admin1` grouping and 200 km same-country distance merging; regional `2.2×–4.5×` showing Japanese prefectures and US/other cities; city `>= 4.5×` showing all cities), wired `onZoomChange` and smooth `target` pan/zoom in `Globe` and `useGlobeControls`, and kept the `.map-index` city list, `?place=` URLs, and Journal `FlightLog` unchanged.
- Replaced dot-matrix `src/components/globe/land.json` (146 KB) with simplified Natural Earth 50m vector coastline polygons (631 rings, 7,952 points, 102 KB) with orthographic front-hemisphere clipping in `renderGlobe.ts`, switched the shared globe (Photo Map, Journal Flight Log, and home `JournalCover`) to a frameless Monochrome Relief palette synced live to Light/Dark/System themes (`watchTheme`), and replaced hardcoded dark stage/cover colors in `globe.module.css` and `globals.css` with site tokens.
- Added the Conventional Commits rule to `AGENTS.md`.

Verified on Node v22.23.5: `npx tsc --noEmit`, `npm run lint`, `npm run build`, and `npm run verify:release` passed (64 passed, 0 failed, 1 skipped for `PHOTO_ROLLBACK_WORKER` not set; includes 3 new unit tests in `scripts/globe.test.mjs`, including animation-frame regression tests for both directions at `2.2×` and `4.5×` using exact `view.zoom` via `createTierTracker`). Known unverified items: visual/browser inspection of the vector coastline relief globe and 200 km overview cluster radius with live photo data in Light/Dark modes, mobile touch interactions, and rollback Worker test. Next step: PR #6 review and visual verification in browser.

## P0 Photo Map & release verification · test/p0-map-release · 2026-12-25

Branched `test/p0-map-release` from `origin/plan/personal-site-next` (`385517a`), preserving PR #6's confirmed Photo Map cluster caption design (tests and docs only; no product code, workflow, dependency, or production data changes).

- **P0 #1 (`scripts/globe.test.mjs`)**: Added 3 regression tests (21/21 passed) covering cluster primary labels and member frame ordering across overview/regional/city tiers (including overview Tokyo frames 1/5/7/8 under `"Tokyo"`), dense 20-pin label collision avoidance with unlabelled fallback dots remaining selectable, and canvas edge label clamping plus exact `hitTest` box/radius (`< 15 px`) and label-priority boundaries.
- **P0 #2 (docs reconciliation)**: Updated `docs/v2-refactor-plan.md`, `docs/v2-agent-handoff.md`, `docs/v2-design-system-plan.md`, and `docs/photo-release-checkpoint.md` to reflect current `plan/personal-site-next` routes (`/journal/`, `/projects/`, `/oshikatsu/`, `/album/`, `/versions/`), extracted `SectionHead` and shared `src/components/ui/` primitives, CI (`.github/workflows/ci.yml`), all 5 migrations (`drizzle/0000`–`0004`), owner admin surfaces (photos/albums, flights, shows), release restrictions, and remaining hosted preconditions.
- **P0 #3 (local build & gate on Node v22.23.5)**:
  - `npx tsc --noEmit`: passed.
  - `npm run lint`: passed.
  - `npm run verify:release` (includes `npm run build`): 67 passed, 0 failed, 1 skipped (`PHOTO_ROLLBACK_WORKER` not set in this run).
  - Independent rollback rehearsal: Codex verified `c2bf26f` on Node v26.11.1 (`npx tsc --noEmit`, `npm run lint`, and `npm run verify:release` with `PHOTO_ROLLBACK_WORKER` built from `38028c4`): **68/68 passed, 0 failed, 0 skipped** (and previously verified `385517a` against `38028c4` at 65/65 passed).
- **P0 #4 (isolated preview via workspace-root `preview.mjs`, sha256 `9f92199d...645ed`, `MANGO_PUBLIC_PREVIEW` unset, headless Google Chrome `158.0.8127.36` + Python Playwright `1.65.2`)**:
  - Seeded 8 synthetic 2×2 WebP fixtures via admin port `4441` (`Tokyo, JP` ×4, `Kamakura, JP` ×2, `Yokohama, JP` ×1, `Kumagaya, JP` ×1); verified visitor port `4442` served 8 public photos and returned `404` on `/photo-admin/`, with all external network requests aborted.
  - Swept 12 viewport × theme combinations (`375`, `768`, `1440` px × `light`, `dark`, `system` dark/light): 0 horizontal overflows, 0 page errors, theme tokens and globe canvas (`343×343`, `520×520`, `559×559`) rendered cleanly, and `.map-index` listed all 4 cities with exact counts.
  - Desktop (`1440×900`): hovered overview Tokyo cluster through frames `1 / 8` → `5 / 8` and confirmed caption remained `Tokyo`; clicked cluster to zoom `1.0×` → `3.5×` (regional tier), then `Zoom in` → `5.3×` (city tier).
  - Mobile (`375×812`, simulated touch): simulated two-finger `PointerEvent` (`pointerType: "touch"`) pinch-out zoomed `1.0×` → `5.5×`; selected `Tokyo, JP` (`/photography/?place=1850147#gallery`, 4 filtered thumbnails), opened first thumbnail (`Tokyo 4`) in `<dialog class="lightbox">`, advanced via `Next photograph` to `Tokyo 3`, pressed `Escape` to close, and confirmed `scrollY` stayed `294` → `294` with focus restored to `BUTTON` (`aria-label="View photograph: Tokyo 4"`).

**Still unverified / limitations**: physical mobile touchscreens and Safari/iOS trackpad gestures (browser checks above used headless Chrome with simulated pointer events), real high-resolution mixed-aspect photographs (synthetic 2×2 WebP fixtures only), hosted non-production D1/R2 preview with migrations `0000`–`0004`, gateway owner-identity check, hosted rollback rehearsal, and retirement/resolution of legacy `.github/workflows/deploy.yml` before any `main` merge. No merge, deployment, or live data access.

## Mango UI · Gallery layout and shared controls · refactor/mango-gallery-controls · 2026-12-25

Branched `refactor/mango-gallery-controls` from `origin/plan/personal-site-next` (`fee60fe`).
- Extracted controlled `GalleryLayoutSwitch` (`src/components/photography/GalleryLayoutSwitch.tsx`) wrapping `ModeSwitch` for Masonry / Contact Sheet and adopted it across all four consumers: `PhotographyGallery`, `AlbumView`, `OshikatsuGallery`, and `/design/` (`preview-gallery.tsx`), preserving callbacks, layout state, history persistence, conditional visibility, keyboard navigation, and pointer capture while keeping `PhotoLightbox` Details / Photo independent.
- Consolidated shared theme and mode switch dimensions, focus offset, and motion values into equivalent Mango UI foundation tokens (`--switch-size`, `--switch-pad`, `--switch-focus-offset`, `--switch-ease`, `--switch-mode-width`, `--switch-mode-motion`) in `src/styles/tokens.css` and `src/app/globals.css` with zero visual/color/breakpoint changes; documented the pattern and actual consumers in `docs/design-system.md`.
- Extracted pure testable helpers (`nextSegmentIndex` in `SegmentedControl.tsx` and `createModeSwitchDrag` in `ModeSwitch.tsx`), added `scripts/gallery-controls.test.mjs` (4 tests using TypeScript transpilation, React SSR `renderToStaticMarkup`, real component callback/keyboard invocation, and drag/threshold/cancel/lost-capture/click-suppression coverage), and wired it into `npm run verify:release`.

Verified on Node v22.23.5:
- `npx tsc --noEmit`: passed.
- `npm run lint`: passed.
- `npm run verify:release` (includes `npm run build` and `worker-smoke.test.mjs` confirming `/design/` remains excluded from the built Worker): **71 passed, 0 failed, 1 skipped** (`PHOTO_ROLLBACK_WORKER` not set).

Review at `74b2743` exercised the actual ModeSwitch callback mapping and pointer event handlers, including cancelled drags and suppressed trailing clicks. Typecheck, lint and the full release gate passed on Node 26.11.1 with the isolated `38028c4` Worker (72 passed, 0 skipped). Compared with `fee60fe`, 20 server-rendered cases across the four gallery consumers and ThemeToggle produced identical markup with fixture data and stubbed child content. All 28 switch and related focus rule groups matched after resolving light and dark token values and the equivalent thumb translation.

No browser preview was restarted for the refactor. Screenshot comparison, native pointer capture in the browser and physical touch/Safari remain unverified for these changes. No changes to Photo Map, schema, release workflows, dependencies, `main`, or hosting.

## Mango UI · Actions and gallery feedback · refactor/mango-actions-feedback · 2026-12-25

Branched `refactor/mango-actions-feedback` from `origin/plan/personal-site-next` (`3eb5e58`).
- Implemented native `Button` (`src/components/ui/Button.tsx`, default `type="button"`, `.gallery-retry` styling, ref forwarding, focusable `busy` state via `aria-disabled="true"`, duplicate-activation blocking) and `IconButton` (`src/components/ui/IconButton.tsx`, required `label`, `.lightbox-btn` styling, ref forwarding, busy guard); adopted across gallery/album/show retry actions, album copy link, and Lightbox Copy link, Previous, Next, and Close controls while preserving native links, heading focus after retry, keyboard shortcuts, and pointer behavior.
- Extracted shared `GalleryFeedback` (`src/components/photography/GalleryFeedback.tsx`, `resolveGalleryFeedback`) across `PhotographyGallery` and `OshikatsuGallery`, and `EmptyState` (`src/components/ui/EmptyState.tsx`) for confirmed empty collections in `PhotoGallery` while preserving the distinct unavailable deep-link notice (`Photo unavailable.`), mounted live regions, city resolution copy, and fallback photos.
- Added interactive `Button`/`IconButton` examples (`src/app/design/_lab/action-examples.tsx`) and interactive `Loading`/`Empty`/`Error`/`Retrying`/`Recovered` gallery feedback states in `src/app/design/preview-gallery.tsx` using production components and synthetic fixtures; `/design/` remains excluded from the built Worker.
- Extracted shared `scripts/tsx-harness.mjs` and added `scripts/gallery-feedback.test.mjs` (4 behavior tests covering `Button`/`IconButton` semantics and inactive callback blocking, `GalleryFeedback` states/retry, and `EmptyState`/unavailable notice), wired into `npm run verify:release`; updated `docs/design-system.md`.

Verified on Node v22.23.5:
- `npx tsc --noEmit`: passed.
- `npm run lint`: passed.
- `npm run verify:release` (includes `npm run build` and `worker-smoke.test.mjs` confirming `/design/` returns 404 in the built Worker): **75 passed, 0 failed, 1 skipped** (`PHOTO_ROLLBACK_WORKER` not set).

Isolated local preview verification (workspace-root `preview.mjs`, sha256 `9f92199d...645ed`, `MANGO_PUBLIC_PREVIEW` unset, headless Google Chrome `158.0.8127.36` + Python Playwright `1.65.2`, external requests aborted, 3 synthetic 2×2 WebP fixtures seeded via port `4441`):
- Empty & unavailable states: confirmed empty `/photography/` rendered `No photos yet.`; `/photography/?photo=missing-fixture-id` rendered `Photo unavailable.` inside `.gallery-empty`.
- Error, busy retry & focus recovery: simulated initial `500` on `/api/gallery` showed `Couldn’t load the photo gallery.`; clicking `Retry gallery` showed `Retrying photo gallery…` with `aria-disabled="true"` while keeping focus on the retry button; duplicate click while busy was blocked (total `/api/gallery` fetches = 2); upon recovery (3 thumbnails), status cleared and focus moved to `H2#gallery`.
- Desktop (`1440×900`, light) & Mobile (`375×812`, dark): 0 horizontal overflows, 0 page errors; Lightbox opened `Action Frame 2`, `Next photograph` → `Action Frame 3`, `Previous photograph` → `Action Frame 2`, `ArrowRight` → `Action Frame 3`, `Copy link` showed `Copied`, `Close photograph viewer` closed the dialog (`0` open) and restored focus to `BUTTON` (`View photograph: Action Frame 2`).

- **Review follow-up**: Deduplicated `Button` and `IconButton` shared native button prop/busy/click-guard logic into `src/components/ui/actionButton.ts` (`actionButtonProps`) preserving both public APIs, refs, classes, tags, and DOM; applied `busy` to all four `IconButton` examples in `src/app/design/_lab/action-examples.tsx` while keeping `Set idle` operable; expanded `scripts/gallery-feedback.test.mjs` to assert ref forwarding, `aria-disabled="false"` remaining active, and `busy`/inactive callback blocking for both `Button` and `IconButton`. Re-verified on Node v22.23.5: `npx tsc --noEmit`, `npm run lint`, and `npm run verify:release` passed (75 passed, 0 failed, 1 skipped for `PHOTO_ROLLBACK_WORKER` not set; preview server not restarted).

Unverified / limitations: physical mobile touchscreens, Safari/iOS trackpad/clipboard behavior, live `/design/` dev-server visual inspection, and `PHOTO_ROLLBACK_WORKER` rollback check remain unverified in this run. No changes to Photo Map, schema, release workflows, dependencies, `main`, or hosting.

### PR #9 independent review

At `b531d27`, Node 26.11.1 passed typecheck, lint and the complete release gate (76 passed, 0 skipped) with a separately built `f4f1b76` Worker for the local rollback rehearsal. This exercised isolated storage only.

Compared 72 server-rendered Photography and Oshikatsu cases against `3eb5e58` using stubbed photo data, map and image rendering. Output matched after normalizing attribute order and the decorative copy icon’s aria-hidden flag. The lab rendered all 15 fixture-size × feedback combinations and both busy and idle action states. These checks cover markup and state selection. The Chrome run above preceded the final shared button helper and covered the public pages only. Browser testing of the lab, physical devices and hosted rollback remain separate.

## Mango UI · Review follow-up · 2026-12-25

[PR #10](https://github.com/mangoz34/mangoz34.com/pull/10) targets `plan/personal-site-next` at `d51b57b`. The v2 reference remains available at `51def67`. The two histories were kept separate.

- The viewer ignores gestures on captions and buttons, cancels interrupted touches, and returns focus to Close when a new print removes a focused caption. It retains the existing zoom and direction thresholds, share controls, shuffle and map links.
- Album and city counts share CountedLabel. In an isolated server render of PhotoGallery with 1,000 frames assigned round-robin to 100 albums, reads of albumId fell from 105,050 to 1,000. This measures property reads, not elapsed time.
- Album shelves, album detail and show lists keep a busy retry action mounted. Each feature specifies where to return focus if the visitor stayed on Retry. The lab retains the gallery across populated feed states and has a Long metadata fixture.
- Named switch variants share their indicator, palette and input direction. Native actions use component styles. The updated handoff directs new branches to the integration branch.

At `29433d0`, Node 24.24.0 passed TypeScript, lint, build and 82/82 release tests using a separately built Worker from `1ad9c3f` for the isolated rollback. The [first Node 22 CI run](https://github.com/mangoz34/mangoz34.com/actions/runs/51855474618) passed 81 tests and skipped only the optional previous-Worker check. Chrome passed at 375, 768 and 1440 px with synthetic photos, long album labels, theme reload, keyboard and touch events, retry failure, success and focus retention. The follow-up extends browser coverage to bidirectional RTL dragging and empty show results.

The browser script intercepts all requests against the static export. It does not exercise a live Worker. The workspace preview launcher was unavailable. Repeat the full preview, physical touch and Safari checks separately before publication. No hosted data, migrations or deployment changes were made.

## Phase 1 · Copy and retry · 2026-12-25

Based on `4af131d`. The original browser suite passed once locally. Each viewport now starts in a clean context because the gallery intentionally restores filters from history. A separate journey checks city → album → Contact Sheet → copy → Back and a fresh recipient. The original intermittent two-photo result was not reproduced.

Local Node 24.24.0 passed the build and 84 tests with the isolated `1ad9c3f` rollback Worker. The new Chromium checks passed on the static export, including stale clipboard results, manual fallback and visibility refresh during retry. Typecheck and lint passed after simplifying the request token. CI verifies the final build. Physical Safari and hosted storage remain untested.

## Phase 1 · Native fields · 2026-12-25

After [#13](https://github.com/mangoz34/mangoz34.com/pull/13), the only public field implementations are the airport filter and the manual clipboard fallback. Kept both native. Chromium at 375 px exercised keyboard selection, an unusually long city name, copy-field selection, outlines and bounds. Typecheck, lint, build and all 84 isolated tests passed with rollback. Physical devices remain open.

## Phase 1 · Typography · 2026-12-25

After [#14](https://github.com/mangoz34/mangoz34.com/pull/14), shared metadata, tracking, spacing and year rules replaced repeated values. Compared the isolated export to the pre-phase build in the same Chromium 158 environment. The 45 PNGs matched byte for byte across five pages, three themes and three widths. Fixtures included a long Japanese act name and synthetic images. Contact Sheet checks cover year breaks, undated frames and missing EXIF. Tested 419–421, 649–651 and 799–801 px. Local typecheck, lint, build and 84 tests including rollback passed.

## Phase 1 · Design Lab · 2026-12-25

Based on `3d9304d` ([#15](https://github.com/mangoz34/mangoz34.com/pull/15)). In a disposable checkout with the preview page enabled, Chromium at 375 px verified delayed copy and target changes, denied clipboard and manual selection, success, repeated retry and empty recovery. A long album name and Contact Sheet selection survived gallery failure and retry. The simulated writer leaves the system clipboard untouched.

The ordinary build excluded the lab and the packaged Worker returned 404. Typecheck, lint, all 84 tests with rollback and the public browser suite passed. No hosted preview or production data was used.

## Phase 1 · Visual regression and handoff · 2026-12-25

Compared the pre-phase export (`4af131d`) with the application at `ced0173` ([#16](https://github.com/mangoz34/mangoz34.com/pull/16)) using [the visual runner](../README.md#visual-regression). Chromium 158.0.8127.0, a dark OS preference, reduced motion, fixed time and synthetic records produced 45 byte-identical PNGs on repeated comparisons. The baseline was also captured twice. Changing only the Home hero padding in a disposable export failed all nine Home comparisons. Reviewed the reference, current page and pixel diff, restored the test copy and confirmed it matched the original export. Missing inputs and existing output directories were rejected. No screenshots are committed.

Local Node 24.24.0 passed typecheck, lint and all 84 release tests with the previous Worker from `1ad9c3f`. The public Chromium interactions and separate Design Lab checks passed. PRs #13–#16 passed their Node 22 CI checks. The local visual comparison is separate from CI. The workspace preview launcher was unavailable. Physical Safari/iOS, assistive technology, hosted identity and storage checks remain open. No deployment or production writes. Next is [Phase 2](v2-refactor-plan.md#phase-2-photography).

## Phase 3 · Journal browsing · 2026-12-25

Started from `be33b27` before Phase 2 at Jerry’s request. Local typecheck, lint, release build and 87 tests including rollback passed. Chromium exercised repeated legs, a visit-only airport, combined artist/year filters on both routes, empty results, long Japanese text and withdrawn concert albums. Inspected populated Journal layouts at 375, 768 and 1440 px. All 45 previous screenshot cases matched, including the empty flight log and single-show fixture. The additional populated fixtures exercise the new controls. No production data, new dependencies, schema changes or deployment.

## Phase 3 · Curation and annual drafts · 2026-12-25

Based on `6eb4450` ([#18](https://github.com/mangoz34/mangoz34.com/pull/18)). The isolated Design Lab test added synthetic trip references in a chosen order, removed the album and a leg, checked that restoring the album did not reattach it and preserved the city link without a trip. The lab remains excluded from the export.

The packaged Worker returned 404 to anonymous requests for the review page and script, including after owner access. The owner fixture received both with private no-store headers. Chromium covered year selection, invalid and missing dates, empty categories, literal text, withdrawn records, partial fetch failure and empty feeds. All requests were reads. The admin browser test uses isolated assets and synthetic feeds. Inspected the draft and trip preview at 375 px. Typecheck, lint, release build, 88 tests including local rollback, the public interaction suite and 45 visual comparisons passed. No hosted launcher, physical devices, real annual copy or production trip data were used. Owner review is still required before publication.

## Phase 2 · Photography share previews · 2026-12-26

On `feat/photo-sharing` from `ce2938d`, the packaged Worker now uses the same public URL builders as the gallery. See [share previews](../README.md#photography-share-previews) for cache limits. The new regression failed on the base Worker with the generic site title. It verifies raw initial HTML without executing JavaScript, escaped titles, canonical links, image metadata and anonymous media access across both collections. Draft, wrong collection, missing ID, album rename, cover replacement, removed membership, owner view and withdrawal cases use disposable fixtures.

Node 22.24.0 typecheck, lint and release build passed with all 89 tests, including rollback against a separately built ce2938d Worker. No browser, hosted crawler, production data or deployment checks. Before release, check a fresh link on the isolated hosted preview. The next Photography task is the 100 and 1,000 photo performance baseline.

## Photography, admin and release review · 2026-12-26

Candidate `8600de2` on `feat/photo-sharing`, based on `ce2938d`. Clean local clone with Node 22.24.0, npm ci, typecheck, lint and release verification passed all 91 tests with no skips. The previous Worker was rebuilt from the successfully deployed Sites v35 source, `57f6eba`. The candidate → v35 → candidate test read the same isolated photo records and bytes, preserved unpublished visibility and resolved the Home cover. The five migration files and journal match the v35 checkout. Actual hosted migration state was not queried.

The candidate differs from v35 in Mango UI, Journal and annual drafts, gallery browsing, previews and owner tools. The static Pages deploy workflow was retired on the candidate only. No change was made to main, hosted code, schema or records. A read-only count of the public Photography feed found camera and lens labels on 10 of 10 photos, with 2 camera values and 4 lens values. The filter options display counts, including Unknown when present. No GPS data or raw records were saved.

[Performance observations](gallery-benchmark.md) cover 16 cases per build. Chrome 159 interaction and Design Lab suites passed. Separate GPU-backed sessions showed inconsistent rasterization outside the gallery. With the same software rendering flags on both builds, the visual comparison flagged nine expected Photography changes in 45 cases. The other 36 matched. The additional filtered-neighbor and save-data browser checks passed in the working checkout.

The isolated workspace launcher verified visitor 404, 403 and session boundaries, upload of a synthetic 36 MiB PNG without EXIF, unsupported file rejection, one successful POST despite a dropped reply, failed-only batch retry, private export and keyboard access across photo, flight and show editors. The manifest and separate media were restored into fresh local bindings. The local résumé route returned application/pdf. Physical Safari and iOS, a hosted isolated rehearsal, owner confirmation of personal details and real trip membership, and approval for release remain open.

## A1 · Retry reconciliation · 2026-12-26

The [collaboration plan](agy-plan.md) was recorded at `5b594eb`. agy supplied the admin change and browser regression in `69eeb91`. Codex reviewed the two files and reran typecheck, lint, the production build and all 91 release tests including the v35 Worker rollback on isolated storage. The owner suite passed against the rebuilt workspace preview. It simulated a second writer, checked the reduced confirmation count, cancellation and a failed read, and verified zero repeat POSTs once the other writer had completed the work. No hosted release or production edit.

## Concert archive, album curation and trips · 2026-12-26

AGY implemented the [delivery plan](agy-plan.md) on feat/photo-sharing. Codex reviewed the changes against the candidate and independently verified application commit `a611204` with Node 22.24.0, TypeScript, lint, the release build and all 95 tests with no skips. The latest Sites version was v35 with successful deployment status. The previous Worker was built from its separate `57f6eba` checkout. Rollback used synthetic local storage. The manifest restore included all nine tables and separate media. No hosted migration state was read or changed.

Chrome passed the intercepted browser suite, including 375, 768 and 1440 px gallery checks. The initial retry test had checked natural width before the new image loaded. A later intermittent failure reopened the previous frame. The final scenario waits for dialog close, history and animation frames before activating the next thumbnail. This does not establish behavior for a second keypress during that transition. Both concert pages reproduced a missing reset button after Stage disappeared and only Hall remained. The corrected build restored Hall through Reset filters on both pages.

On `38a3fb1`, the isolated workspace launcher passed owner-browser, including upload recovery and anonymous checks. At 375 px, a disposable SEA–HND trip was saved as a draft, published, withdrawn and deleted. The visitor response omitted the private date and flight key. The original leg survived. A test concert and trip shared the same public album link. Withdrawing its only photo removed the album and empty trip but kept the show without a link. The final album guard changes were verified in the browser fixture and release tests, including an omitted description and a list of over 100 albums.

Before publication, verify migration state, back up D1 and R2, rehearse on isolated hosted bindings, confirm real content and trip membership, and check physical Safari/iOS. No deployment, production data edit or merge to main.

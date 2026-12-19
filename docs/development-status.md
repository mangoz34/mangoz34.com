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

## Mango UI · section headings and browser checks · 2026-12-17

Based on `1ad9c3f`. Shared the section heading row in five places without
changing styles or adding app dependencies. Added a local browser check and
updated the [Mango UI plan](v2-design-system-plan.md). No deployment.

- Node 24.24.0. Production build via npm run verify:release, TypeScript
  no-emit and Next lint passed. The release command skipped optional rollback
  on the first run. Reran all four test files with PHOTO_ROLLBACK_WORKER
  pointing to a fresh build of 1ad9c3f. All 18 passed, including lab exclusion.
- Chromium 143, reduced motion, 900px viewport height. Coding and Photography
  full-page PNGs matched the base byte for byte at 375, 768 and 1440px in
  light and dark (12 pairs). Mocked an empty gallery, anonymous session and
  blank map tiles. External tiles failed to decode during initial capture.
- The browser script passed at all three widths. Checked manual activation
  and tab re-entry, explicit theme persistence and system changes, 0/1/3
  fixtures, album filtering, Contact Sheet, ArrowRight, touch emulation,
  Escape and focus return. A mocked 503 followed by success returned focus
  to the Gallery h2. Physical touch and screen reader review remain open.

## Mango UI · control variants · 2026-12-17

Based on `d4e500b`. Theme, gallery and viewer now share icon geometry
and selection positioning. Added GalleryLayoutSwitch, the three variant
specifications and a long-metadata fixture. No app dependency or deployment
changes.

- Node 24.24.0. npm run verify:release passed with the d4e500b Worker
  supplied for rollback (15 tests). Three additional Worker smoke tests,
  npx tsc --noEmit and npm run lint passed.
- Chromium 143, reduced motion at 375, 768 and 1440px in light and dark.
  All 24 full-page PNG pairs matched the base for Home, Coding, Photography
  and About. All 24 cropped pairs matched for Masonry, Contact Sheet,
  Details and Photo. Used local responses, blank map tiles and a local test
  image for the populated gallery controls.
- The browser script passed at the three widths, including pointer drag,
  indicator position and independent viewer selection. The long caption and
  portrait fit checks also ran at 844 × 390 and 320 × 450. These viewport
  checks leave actual browser zoom and physical devices unverified.
- Next, compare metadata type roles and wrapping per the UI plan.

## Metadata and filter rows

2026-12-19

Started from refactor/v2 at `0cbf770`. Inventory and synthetic albums at
`20ca75c`. [Initial zoom run](https://github.com/mangoz34/mangoz34.com/actions/runs/50487999965)
and [shared labels](https://github.com/mangoz34/mangoz34.com/actions/runs/50488189799)
passed on GitHub-hosted Ubuntu with Node 22. TypeScript, lint, build and
production preview exclusion passed. Chromium tested 375, 768 and 1440px
with reduced motion, plus tab zoom at 960px and 480px effective width in
both themes. Section dates and totals stayed at 12px/19.8px. The standalone
album sample previously inherited the body line height. The lab now uses
the same normal line height as the button. Contact dates stayed 11px/16.5px
and 10px/15px. The viewer kept its separate print styles.

[Public page comparison](https://github.com/mangoz34/mangoz34.com/actions/runs/50488315453)
at `46b9d06` matched all 24 PNG pairs against `0cbf770`. Home, Coding,
Photography and About used mock anonymous responses at 375, 768 and 1440px
in light and dark. Empty photography and blank tiles isolate the page shell.
These PNGs do not cover a populated gallery.

[Mixed gallery and rollback](https://github.com/mangoz34/mangoz34.com/actions/runs/50488471381)
at `082386b` used 24 synthetic frames and a mock city index on Photography.
At all three widths and in both themes, keyboard selection retained a
12-frame album across Contact Sheet and Masonry. Viewer navigation and
focus return passed. A city change reset the album to one frame, and clearing
the filter restored 24. Counts now use one pass over the photo set followed
by catalog order. Unassigned photos remain under All.

The final code run passed typecheck, lint, production build, lab exclusion,
3 Worker smoke tests and all 16 release, city and layout tests (0 skipped).
The reference Worker read the candidate fixture data during rollback.
All 24 static comparisons matched again. No deployment, owner uploads,
live storage or private coordinates were involved. Physical Safari,
VoiceOver and hosted migration checks remain open. See the
[next review](v2-design-system-plan.md#next-review).

## Viewer gestures and position

Started from `61df1bd` on `feat/mango-ui-viewer-gestures`. The old viewer
used horizontal distance alone and treated caption clicks as backdrop clicks.
The dialog now owns its arrow shortcuts and ignores modified keys. The print
keeps taps inside, and the stage only accepts a single horizontal swipe.
The [first GitHub run](https://github.com/mangoz34/mangoz34.com/actions/runs/50541267714)
passed all 19 Node tests, Chromium checks and 24 static page comparisons.

The follow-up adds a dialog description and live position within the filtered
set. It preserves the visible counter. The new comparisons use an anonymous
mock response to open the same synthetic print on both builds. The reference
for screenshots and the isolated rollback rehearsal is this branch's parent,
`61df1bd`.

[Final code checks](https://github.com/mangoz34/mangoz34.com/actions/runs/50541592704)
at `4d1d054` on 2026-12-19 passed TypeScript, lint, build, production lab
exclusion, 3 Worker smoke tests and 16 release, city and layout tests with
zero skips. Chromium checked 375, 768 and 1440px, the separate 100% and
200% zoom script, gesture cancellation and the 47/48px boundary, filtered
position, display shortcuts, caption taps and focus return. All 36 PNG
pairs matched in light and dark, including 12 populated viewer comparisons.

Playwright WebKit 27.2 on Linux passed mobile emulation at 390 × 844 and
844 × 390 in both themes. Tests tapped the caption, changed display mode,
advanced through wraparound and verified focus after closing. Confirm actual
speech, scrolling, pinch zoom and VoiceOver gestures on iPhone before drawing
device conclusions. The hosted preview and production storage were untouched.

## PR 4 · focus after replacing a caption

[Review reproduction](https://github.com/mangoz34/mangoz34.com/pull/4#discussion_r4990058992)
covered Chrome dropping focus to the body when a keyed figure removed its
focused caption. In `dbcf672` the open dialog restores focus to Close after
the print changes only if focus has left the dialog. The existing display
and navigation controls keep focus when they remain mounted.

The Chromium test opens the first Long metadata print at 320 × 320, confirms
caption overflow, then focuses that caption. Two page-level ArrowRight
presses reach 02 / 03 and 03 / 03 without refocusing. It also checks that
Previous retains focus during reverse navigation and Escape returns to the
opening thumbnail.

The first attempt passed the caption check but the city test could not
find the Sample 13 dialog. The [same commit on rerun](https://github.com/mangoz34/mangoz34.com/actions/runs/50544524273/attempts/2)
passed TypeScript, lint, production build, Chromium, WebKit, all 19 Node
tests including rollback, and 36 screenshot pairs. The city failure did
not reproduce. If it recurs, capture the layout and focused element around
the Sample 13 activation. Physical assistive technology checks remain open.

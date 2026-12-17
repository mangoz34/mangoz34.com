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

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

# Verification log · 2026-12-17

Sites v16 source `97703f49735e7be7c467a86fd59f767117ef610b` → GitHub `a5526c4` on refactor/v2. All 52 tracked application, asset, configuration and migration files compared byte-for-byte with the Sites checkout. Hosting identity stays with Sites. GitHub retains its own documentation, agent instructions and workflows.

## Passed locally

- Node 26.11.1, npm ci from offline cache, TypeScript no-emit check, Next lint and production build including the Worker. The initial build failed on out/CNAME. Removing the Pages-only public/CNAME restored the v16 file set and fixed packaging.
- In-process Worker requests returned 200 for /, /photography/, /coding/, /about/, /work/ and /resume.pdf. An unknown path returned 404. With no identity, the admin UI returned 404, the photo admin API returned 403 and the session returned canManage=false.
- The five routes matched live HTML text after removing scripts, tags and whitespace differences. The live résumé matched the PDF byte-for-byte. Public gallery and home-cover requests returned 200 with three photographs and a selected cover at check time.

## Still open

No browser screenshot comparison, authenticated edits, storage writes or migration against production were performed. Local Node differs from CI's Node 22. The legacy Pages workflow still targets main. See [P0](v2-refactor-plan.md) before any release. This sync did not change the live deployment.

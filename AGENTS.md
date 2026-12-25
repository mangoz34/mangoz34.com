# Working on mangoz34.com

Codex, Antigravity and other contributors share this guide. Keep durable rules here, plans in `docs/` and test results in the [verification log](docs/development-status.md).

## Start from the right checkout

1. Run `git rev-parse --show-toplevel`, `git status -sb` and `git log -3 --oneline`. Check workspace instructions. Preserve uncommitted work and other contributors’ commits.
2. Unless Jerry specifies another base, run `git fetch origin` and branch from `origin/plan/personal-site-next`. Set the PR base explicitly to `plan/personal-site-next`. GitHub defaults to `main`. Keep `refactor/v2` for historical reference.
3. Read the [roadmap](docs/v2-refactor-plan.md), [handoff](docs/v2-agent-handoff.md) and latest relevant verification notes. Trace the affected code and tests. Flag stale instructions and follow Jerry’s latest decision.

## Follow the change through the system

| Area | Start here | Preserve |
| --- | --- | --- |
| Public pages | `src/app/`, `src/data/` | Short Home intro, alternating Photography and Journal covers, Projects via Journal, personal history on About. Use verified owner content only. |
| Gallery and viewer | `src/components/photography/`, `src/app/album/` | Preserve capture-date order, stable album links, scoped shuffle and the current photo ID across retries. Check Back, Escape and focus restoration. |
| Photo Map and Flight Log | [Map decisions](docs/photo-map-preview-plan.md), `src/components/globe/` | Keep the primary cluster name while member photos cycle. Keep individual names in the city list. Test both globes when changing shared code. |
| Worker and owner tools | [Runtime](README.md#runtime), `sites-worker/`, `drizzle/` | Check both public and owner callers. The Worker serves APIs, media and admin pages alongside the Next.js export. Edit source, never generated `out/` or `dist/` files. |

## Build Mango UI in three layers

Follow the [Mango UI contracts](docs/design-system.md) and [UI plan](docs/v2-design-system-plan.md). Use Astryx as a design reference within Next.js App Router, React, TypeScript and CSS. Get owner approval for new dependencies, an Astryx fork, framework upgrades, a CMS, new databases or content expansion. Preserve third-party notices.

- **Foundations** live in `src/styles/` and load through `src/app/globals.css`. Preserve Minimal Editorial with semantic tokens, Geist and Geist Mono, whitespace, fine rules and restrained mango accents. Default to System and persist theme choices.
- **Components** in `src/components/ui/` own native semantics, accessible names, focus, busy behavior and named variants. Use `Button` or `IconButton` for actions, links for navigation and `SegmentedControl` for modes. Keep page-specific fetches, URLs and selectors out of shared controls.
- **Patterns** compose these controls in features. The feature owns data, selection, history and recovery targets. For example, `useRetry` keeps the action focusable while the feature retries its request. Restore focus only if the visitor stayed on Retry.

Prefer server components. Isolate browser APIs and interactive state in client components. Extract shared behavior only after seeing it in multiple features. Test candidates with synthetic fixtures in `src/app/design/`. Keep the lab out of public imports and the release bundle. Preserve image dimensions, alt text and safe loading.

## Protect owner data

- Use isolated storage and synthetic records for tests. Keep credentials, owner identity, database dumps and private media out of Git. Preserve the trusted Sites identity check and test anonymous access separately.
- Keep drafts, flight dates and internal album keys private. Scope photos, counts and covers to their collection. Use public city-level locations only. Never read EXIF GPS or send photos or locations to an external geocoder.
- Keep D1 records and R2 media compatible with existing data. Check the migration journal before applying changes. Never replay migrations blindly. A Worker rollback does not restore data.

## Verify and hand off

Check [package scripts](package.json) and [CI](.github/workflows/ci.yml). Match CI with a current Node 22 patch (22.13 or later). Run `npm ci` for a fresh checkout or a changed lockfile.

```sh
npx tsc --noEmit
npm run lint
npm run verify:release
```

- Add a regression case for a bug. The release command builds the export and Worker and runs isolated tests. Set `PHOTO_ROLLBACK_WORKER` to a separately built, trusted previous Worker for rollback coverage. Otherwise report that case as skipped.
- For UI changes, run `python scripts/mango-ui-browser.py` after the build. This Playwright check uses Chromium and synthetic responses. Compare affected screens at 375, 768 and 1440 px in Light, Dark and System. Check keyboard focus, touch, reduced motion, loading, empty results and error recovery.
- For a full local preview, run only `node preview.mjs` from the workspace root. Verify the launcher serves this checkout with isolated data on owner port 4441 and visitor port 4442. If unavailable, report the gap and continue with isolated tests. Do not start a substitute server.
- Use focused Conventional Commits. Update the relevant docs and verification log for behavior changes. Hand off the branch, commit, PR, checks run, skips, risks and next step. Distinguish simulated input from physical devices and local tests from hosted checks.
- When taking over a PR, fetch the latest head, review the diff against its actual base and verify CI for that commit. Recheck changes pushed after review before merging.

## Keep review and publication separate

Merge only into the agreed target. Merging a PR does not authorize publication. Explicit owner approval is required for merging to `main`, deploying to Sites or touching production data. Before a release, reconcile with live Sites and follow the [release checklist](docs/photo-release-checkpoint.md). Resolve the [legacy Pages workflow](.github/workflows/deploy.yml) before merging to `main`. It uploads only static files and cannot serve the Worker.

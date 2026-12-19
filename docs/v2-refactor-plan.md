# mangoz34.com roadmap

Updated 2026-12-17 · [Live site](https://mangoz34.com) · Sites v22 · GitHub baseline `53e7dcd`

Jerry's homepage gives photography and coding equal weight. Keep the short introduction, photography cover, code sample and About link. Let visitors browse photographs without signing in and find projects before employment history. The next milestone is a reliable photo publishing workflow and a site ready to lose its “currently being refactored” notice.

See [the verification log](development-status.md) for the v22 About release and subsequent local Mango UI changes.

## What shipped in v18

| Area | v18 behavior | Where to edit |
| --- | --- | --- |
| Home | Photography first, selected cover with camera fallback, Coding second | `src/app/page.tsx`, `HomePhotographyCover.tsx` |
| Photography | Uploaded and local photos, album filters, Masonry and Contact Sheet, lightbox with optional metadata | `src/components/photography/`, `src/data/photos.ts` |
| Photo Map | Zoomable world map below Photography, grouped city markers and gallery links. Upload, edit and bulk location hints use the same local index | `PhotoMap.tsx`, `public/photo-places.js`, `scripts/build-cities.py` |
| Coding and About | Projects, experience, interests, tools, education, contact and résumé. Legacy /work points to /coding | `src/app/`, `src/data/portfolio.ts`, `src/data/site.ts` |
| Photo management | Owner UI for uploads, metadata, visibility, albums, bulk changes and cover selection | `sites-worker/admin/`, `sites-worker/index.mjs` |
| Hosting | Next.js static export bundled into a Sites Worker. D1 stores records and settings. R2 stores image variants | `sites-worker/build.mjs`, `drizzle/` |

GitHub revision `005821e` contains a separate design experiment. Its map, token file and /design preview remain separate. The new mode switch serves both the gallery and the lightbox. Preserve that revision as a reference. Keep the live album controls and lightbox working as gallery layouts return.

## P0 · Make each release reproducible

- [x] Add a repeatable packaged-Worker gate for routes, assets, anonymous access,
  migrated storage, the photo lifecycle and upload failure recovery. See the
  [photo release checkpoint](photo-release-checkpoint.md).
- [ ] Resolve the legacy GitHub Pages workflow before merging to main. It
  uploads only out/ and cannot serve the photo API. Evaluate the
  [Mango UI branch check](photo-release-checkpoint.md#branch-check)
  before adding a shared CI gate.
- [ ] Create an isolated preview with an empty D1 database and R2 bucket. Apply migrations in order. Verify owner identity through the hosting layer. Check anonymous visitors cannot read drafts or change photos.
- [ ] Exercise the full photo lifecycle in the hosted preview with a disposable image. Upload a draft, assign an album, publish, set the cover, rename the album and unpublish. Verify the public gallery, direct media URL and cover after each change. Repeat with no published images.
- [ ] Record the Git commit, Sites version and migration state for each release. The checkpoint can replay a locally built prior Worker on the candidate’s fixture storage; repeat the rollback rehearsal in a hosted preview. Back up data separately before schema changes.

**Exit when** a clean checkout builds, preview passes the lifecycle and access checks, and a previous version can be restored without losing photos.

## P1 · Finish the visitor experience

- [ ] Check the published Masonry and Contact Sheet layouts with a larger mixed-orientation album.
  The [browser fixture](design-system.md#counts-and-dates) covers 24 synthetic
  frames on the review branch. Repeat the check with approved content.
- [x] Restore Contact Sheet as the alternate layout on the live site. Show titles, locations and dates in Contact Sheet. Share album filters, photo order and the lightbox across both modes.

- [x] Distinguish loading, an empty library and a failed gallery request. The review branch keeps local photos usable and retries without reloading the page.
- [ ] Check 375px, 768px and desktop layouts in light, dark and system modes. Verify the cover crop, long album names, single-photo layout, keyboard and swipe navigation, focus restoration and reduced motion. See the [UI plan](v2-design-system-plan.md).
- [ ] Review project links, dates, résumé, contact links, alt text and public location precision with Jerry. Verify the legacy route, sitemap, robots and custom 404. Remove the refactor notice only after review.

**Exit when** visitors can reach a project, browse an album and return from the lightbox on mobile and desktop with no broken links or inaccessible controls.

## P2 · Expand only where useful

Measure gallery loading as the library grows before introducing pagination. Verify the published map with a new owner upload and check the city hint before saving. Keep writing, a CMS, framework migration and new design dependencies outside the current milestone.

## Release decision

Use refactor/v2 for review. Require separate approval for a main merge or publication. Compare the candidate with the current live version again before release. If Sites has advanced, reconcile changes first. See [verification notes](development-status.md) for outstanding checks.

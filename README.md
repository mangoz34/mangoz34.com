# mangoz34.com

[Jerry Chung's personal site](https://mangoz34.com) · [Roadmap](docs/v2-refactor-plan.md) · [Verification](docs/development-status.md)

Use Node.js 22 as in CI and npm.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. Next.js serves the UI only. The home cover falls back to a camera and Photography can show a load error without the Worker.

```sh
npx tsc --noEmit
npm run lint
npm run build
```

The build exports Next.js to `out/` and bundles those assets and the photo, show and flight admin UIs into `dist/server/index.js`. Serve the Worker for the complete experience. Static hosting alone omits gallery, flights, cover, media and admin endpoints.

## Photo release checkpoint

```sh
npm run verify:release
```

This builds and calls the actual Worker with SQLite in memory (the real migration
SQL) and an in-memory object store. It starts with no photos and uses a generated
2×2 fixture to exercise the owner API and confirm what a public visitor can see.
No account, Cloudflare credentials, or network access is needed once dependencies
are installed. Use a current Node 22 patch release (22.13+ for built-in SQLite).

This verifies the application contract, not the hosted identity gateway or
Cloudflare binding semantics. Before release follow the
[isolated hosted-preview checklist](docs/photo-release-checkpoint.md).

## Mango UI browser checks

After building, run `python scripts/mango-ui-browser.py` with Python Playwright
and Chromium. Set `CHROMIUM_PATH` to use an installed Chrome executable.
The script intercepts requests and serves synthetic fixtures and files from
`out/` in the browser. It opens no server and needs no owner session.
See the [interaction contracts](docs/design-system.md#shared-controls-and-verification).

To exercise the Design Lab, use a disposable checkout with the same dependencies.
In that copy only, rename `src/app/design/page.preview.tsx` to `page.tsx` in
the same directory and run `npx next build`. From the normal checkout, run
`python scripts/mango-ui-browser.py --lab-out ../lab-check/out` with the path to
that temporary export. Discard the copy after testing. Keep the normal release
build and its check for an absent `/design/` route separate.

### Visual regression

Build the reviewed base and candidate in separate checkouts. Use the same
Playwright, Chromium build, OS and installed fonts for both passes. From the
candidate checkout, choose fresh directories outside both exports.

```sh
python scripts/mango-visual.py --out ../reviewed-base/out --capture ../baseline
# Inspect the baseline before comparing.
python scripts/mango-visual.py --compare ../baseline --results ../actual
python scripts/mango-visual.py --compare ../baseline --results ../repeat
```

The 45 full-page PNGs cover Home, Photography, Journal, Projects and About
at 375, 768 and 1440 px with Light, Dark and System (dark OS preference).
The runner fixes time, locale, motion and synthetic API responses, waits for
fonts and images and blocks external requests. Use `--page home` on both
commands to narrow a run. A missing reference or any changed pixel fails
the comparison. Inspect the baseline, current PNG and pink `*.diff.png`
together before accepting a new baseline. Keep these local outputs outside
Git. CI runs the interaction suite independently of this manual comparison.

## Runtime

- Bind D1 as `DB` and R2 as `BUCKET`. For a fresh database apply `drizzle/0000_photographs.sql`, `drizzle/0001_albums.sql`, `drizzle/0002_flights.sql`, `drizzle/0003_flight_details.sql` and `drizzle/0004_show_albums.sql` in order. Never replay migrations blindly against existing data.
- Configure `PHOTO_ADMIN_EMAIL` through the hosting environment. The owner check relies on authenticated Sites identity headers. Only run behind a trusted gateway that strips client-supplied identity headers and injects verified values.
- Keep the Sites project configuration in the managed checkout. GitHub includes application source and schema. Uploaded images and database contents stay in storage.
- The candidate retires the static Pages workflow. Keep it out of the release. Target `plan/personal-site-next` for review. Publication to Sites is a separate step.

## Albums and shows

For an existing D1 database through 0003, back up the database, verify the migration journal and apply only [0004](drizzle/0004_show_albums.sql) before serving this Worker. Check an existing album and its public photos in both collections. The migration preserves original membership and adds columns and tables for album identifiers, covers and shows. The Worker assigns missing public identifiers in batches of up to 100 on album listing or owner import. Keep the added tables and columns if rolling back the Worker. Older builds cannot manage shows or enforce collection-specific album membership.

1. Open `/photo-admin/`, create a Photography or 推し活 album, then upload into it or move matching photos there. A star marks concert albums. The name becomes public with the first published photograph. Choose a published member in the inspector to set the album cover. Cancel that choice to return to automatic selection.
2. Open `/photo-admin/shows.html`. Supply the local date, artist and venue. Optionally add a title, city, Instagram post and one concert album. Save a draft first or explicitly publish the date and show. An album can be linked from multiple shows. Deleting a show keeps its photos. Only empty, unlinked albums can be deleted.
3. Check `/journal/#oshikatsu` and `/oshikatsu/` as a visitor. A published show without public photos remains readable. To withdraw photos, make them private separately. Removing a show does not hide public photos. Existing static records in `src/data/shows.ts` remain independent.
4. Use **Copy album link** on the album page. Album names can change without breaking shared URLs. Both Photography and 推し活 list their own public albums. Existing mixed albums are filtered separately, including cover selection and counts.

## Flight log

Open `/photo-admin/flights.html` as the site owner. Enter an IATA code or search by city. Each leg is a separate record. Leave the destination blank for an airport visit. Dates stay private. Drafts remain private until explicitly published. Existing browser-only entries on the same origin are available to the owner for manual review and entry. They are never bulk uploaded.

The Worker stores records in the existing D1 binding and serves the ordered public log from `/api/flights?view=log`. Each entry points to a route in the same response. The original `/api/flights` endpoint retains aggregate totals. The build bundles the airport dictionary once in the Worker for search, validation and public coordinates. This feature does not write objects to R2.

Flight numbers and aircraft models are optional. Publishing a leg makes both fields visible on Journal, including for previously published flights. Dates and drafts remain private. Enter the two-character airline code and one to four digits together, or leave both fields empty. Aircraft models are entered manually.

The airline prefix selects the logo for each published leg. The local name index in `src/data/airlines.json` matches files in `public/airlines`. Unknown codes are shown as text. Marks come from [spydogenesis/airlines-logo, 200x200_v2](https://github.com/spydogenesis/airlines-logo/tree/8c5f1ae3d25538bd1b649a7ad85b902528c612b6/airlines-logo/200x200_v2). The marks belong to their respective airlines. Review the source notice and individual airline usage guidelines before publication.

## Journal and annual drafts

Journal statistics follow the active airport filter. Distance is a great-circle estimate
rounded after summing individual legs. Airport visits do not add flight distance.
Artist and year filters on Journal and 推し活 combine and can be reset individually.

From the owner library, open **年度回顧** (`/photo-admin/review.html`). Select a year
to preview public shows and counts of public photographs by collection. The page
uses the public capture day shown by Contact Sheet. It skips undated items, empty
categories and all flights. Reload after changing visibility. A failed request
clears the preview. Nothing is saved or published. Review any proposed copy with
Jerry before publishing through a separate process.

The [isolated Design Lab](#mango-ui-browser-checks) includes a travel timeline at
`/design/#trip-preview`. Add sample legs and an album in the desired order,
then withdraw or restore items. Its album URL is a synthetic fixture. No trip
associations exist in the public API or database.

### Photography share previews

The Worker resolves public Photography and 推し活 photo links, album links and photos inside albums before sending HTML. The gallery and Worker use the same URL builders in `src/components/photography/galleryLinks.mjs`. Album links use a stable public ID. Renaming an album changes its preview title without changing its URL. Album previews use the selected published cover or the newest remaining public member in that collection.

Inspect the initial HTML on a fresh request without JavaScript. Missing, withdrawn, mismatched or moved records should give the ordinary page metadata, including for an owner opening a draft link. Check both the preview image and the page anonymously. Third-party services may retain previously fetched titles and images after withdrawal. Their caches cannot be cleared by this Worker.

### Private library recovery

Use the owner photo editor's 匯出私人資料 section to download the JSON manifest. It includes private dates, drafts and internal IDs. Keep it in private storage outside Git. The export reads six D1 tables together, then inventories photo objects. Pause edits while taking a backup. A missing variant or orphan needs investigation. The local launcher's head-only inventory reports `scannedBucket=false` and cannot find orphans.

Back up the actual R2 objects separately with their original keys and content types. To rehearse, use empty disposable bindings at the same migration level, restore albums before photographs, then photo settings, album covers, flights and live shows. Restore both image variants, compare the exported rows, keys and sizes, and check public and owner responses. The isolated test in `scripts/photo-release.test.mjs` demonstrates this sequence. There is no production restore endpoint. Worker rollback leaves the records and objects in place.

For local tests, use the workspace launcher from the parent directory and run `python scripts/owner-browser.py` here with Playwright, Pillow and Chrome. This test requires a fresh empty local photo library. It writes only synthetic photos on the isolated preview. Run `python scripts/gallery-benchmark.py` after building to reproduce the [gallery measurements](docs/gallery-benchmark.md).

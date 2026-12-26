# Photo release checkpoint

Updated 2026-12-26 · Use this gate on review branches targeting `plan/personal-site-next` (or `refactor/v2`). The local verification target is the same packaged Worker (`dist/server/index.js`) that serves the static portfolio, photos, flights, and shows.

## 1. Verify locally

Run `npm ci`, `npx tsc --noEmit`, `npm run lint`, and `npm run verify:release` on a current Node 22 patch release (22.13+). CI (`.github/workflows/ci.yml`) runs this same gate on `main`, `refactor/v2`, and `plan/personal-site-next`.

The release suite applies all 7 migrations in `drizzle/meta/_journal.json` (`0000_photographs`, `0001_albums`, `0002_flights`, `0003_flight_details`, `0004_show_albums`, `0005_album_presentation`, `0006_trips`) in order to a clean in-memory SQLite database with isolated in-memory object storage. It verifies public routes (Home, Photography, Journal, Projects, About, Oshikatsu, Album, and redirects), `/design/` exclusion, anonymous 403/404 boundaries, draft privacy, gallery/cover/collection isolation, album rename, flight log and show lifecycles, upload failure recovery, and globe/cluster behavior. It calls no production endpoint and contains no owner photographs or credentials.

### Local rollback rehearsal

Build the previously released source in a separate clean checkout, then run the candidate gate with the previous bundled Worker:

```sh
PHOTO_ROLLBACK_WORKER=/path/to/previous-checkout/dist/server/index.js npm run verify:release
```

The optional test switches from candidate to previous and back against the same isolated database and in-memory media, checking public gallery, cover, image bytes, and draft visibility each time. Use a trusted build of the prior source; this command imports the file you point it at. Without the variable, the rollback case is skipped. It does not swap a hosted deployment.

## 2. Hosted preconditions (separately approved preview)

- Provision distinct D1 and R2 bindings and verify their IDs are not production. Apply all 7 migration files (`0000`–`0006`) in order and configure owner identity through the same gateway policy as production. Record the preview identifier and schema state; never commit secrets or owner email addresses.
- Start logged out. Confirm public routes (`/`, `/photography/`, `/journal/`, `/projects/`, `/about/`, `/oshikatsu/`, `/album/`) and assets load, `/coding/` returns a Worker 308 redirect to `/projects/` while `/work/` redirects via Next.js static redirect, `/design/` returns `404`, anonymous `/photo-admin/` returns `404`, `/api/photo-admin/photos` returns `403`, `/api/photo-admin/session` returns `200` with `canManage=false`, and draft media is unavailable. Sign in as the configured owner only after these checks pass.
- Exercise owner workflows with disposable data:
  - Photos & albums: upload a draft, assign an album, publish, set the site-wide Home cover and per-collection album cover, rename the album, and unpublish; verify public gallery, direct media URL, and cover responses in a logged-out session after each change.
  - Flights & shows: create, publish, edit, withdraw, and delete a test flight and a test show; note that published shows intentionally expose their `date` and `id`, while flight private dates and internal database IDs, unpublished/draft shows, and `albumKey` must never leak publicly.
  - Confirm separate album order and descriptions in each collection after refresh. Withdraw the last public member and verify both the list and detail hide the album.
  - Save a draft trip with two legs on the same route and a public album. Confirm only the selected legs appear after publication. Withdraw each source and check the empty trip disappears. Delete the trip and confirm sources remain. Check that no private flight date, flight ID or internal album key is returned.
  - Check both former review assets return 404 for owners and visitors. Verify concert search and reset after the matching show is withdrawn.
- When upgrading from 0004, verify the journal and back up D1 and R2 first. Apply only missing migrations, in order. Restore the nine export tables in the [documented order](../README.md#private-library-recovery) and verify both media variants. Keep the new tables during a Worker rollback.
- Rehearse restoring the previous Worker artifact against the preview schema. Keep data backups separate from a deployment rollback.

## 3. Release decision

Record the exact commit, Sites version, migration state (`0000`–`0006`), and observed rollback outcome before asking for release approval. The candidate removes the legacy Pages workflow. Keep it absent when integrating because Pages cannot serve Worker APIs. The existing workflow on main is unaffected until that separate merge.

## Upload failure recovery

The Worker writes both image variants before inserting the database row. If
the insert errors, it looks for the generated photo ID on the same database
binding, which is not using a replica session. A row found there means the
upload succeeded. If there is no row, the Worker attempts to clean up the
unreferenced variants. If the lookup is unavailable, it leaves both variants
in place rather than risking a broken photograph. If an upload reports an
error during a database outage, check the owner gallery before retrying.
This is request-level recovery, not a scheduled orphan sweeper.

## Browser upload checks

- Try a 36 MB photo without EXIF. Confirm preview and private upload. Only the
  display and thumbnail should leave the browser. Test both WebP and JPEG.
- Try a file over 100 MB. Expect a size error before decoding or sending data.
- Check portrait and landscape images. Smaller originals should never be enlarged.
  Check a high-detail photo against the 4 MiB display and 512 KiB thumbnail caps.
- Check a large source on iOS Safari before release. The compressed file size
  does not predict the memory needed to decode it.

# Photo release checkpoint

Use this gate on review branches based on `refactor/v2`. The local verification
target is the same packaged Worker that serves the static portfolio and photos.

## 1. Verify locally

Run `npm ci`, `npx tsc --noEmit`, `npm run lint` and `npm run verify:release`
on a current Node 22 patch release. The test applies both migrations in order
to a clean in-memory SQLite database and uses isolated in-memory object storage.
It verifies draft visibility, gallery and cover behavior, album rename,
unpublishing, and upload failure recovery through the Worker API. It calls no
production endpoint and contains no uploaded owner photographs or credentials.

### Local rollback rehearsal

Build the previously released source in a separate clean checkout. Then run
the candidate gate with the previous bundled file:

```sh
PHOTO_ROLLBACK_WORKER=/path/to/previous-checkout/dist/server/index.js npm run verify:release
```

The optional test switches from candidate to previous and back against the
same isolated database and in-memory media, checking public gallery, cover,
image bytes and draft visibility each time. Use a trusted build of the prior
source; this command imports the file you point it at. Without the variable,
the rollback case is skipped. It does not swap a hosted deployment.

### Branch check

The [Mango UI review workflow](../.github/workflows/mango-ui-review.yml)
runs on code pushes to `feat/mango-ui-viewer-gestures` with read-only repository
access. Documentation-only pushes skip it. The job builds the candidate,
runs the Worker smoke tests and browser checks, then builds the pinned
`61df1bd` reference in a separate directory. It runs the Node tests from
`verify:release` against the existing build with `PHOTO_ROLLBACK_WORKER`
pointing at that reference. The same reference supplies the static page
comparisons. No hosted storage or deployment credentials are required.

For release verification, select the actual previous release as the
rollback reference. The branch pin represents the starting point of
this UI review. Hosted identity, persistence and migration checks remain
part of the preview rehearsal.

## 2. Rehearse in a separately approved hosted preview

- Provision distinct D1 and R2 bindings and verify their IDs are not production.
  Apply the two migration files and configure owner identity through the same
  gateway policy as production. Record the preview identifier and schema state;
  do not put secrets or owner email addresses in Git.
- Start logged out. Confirm the four public routes and assets load, the gallery
  is empty, the anonymous owner route is unavailable and media for drafts is
  unavailable. Sign in with the configured owner only after the preview is
  confirmed.
- Upload a disposable image as a draft, assign an album, publish, set the Home
  cover, rename the album, and unpublish. At each change check the public
  gallery, direct media URL and cover in a logged-out session. Verify the
  uploader shows the expected title and the city hint if a location is present.
- Rehearse restoring the previous Worker artifact against the preview schema.
  Keep data backups separate from a deployment rollback.

## 3. Release decision

Record the exact commit, Sites version, migration state and observed rollback
outcome before asking for release approval. Do not use the legacy Pages
deployment for the photo release: it serves only the static export. This
checkpoint does not change or disable that workflow, merge anything, or deploy.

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

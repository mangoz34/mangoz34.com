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

The build exports Next.js to `out/` and bundles those assets and the photo and flight admin UIs into `dist/server/index.js`. Serve the Worker for the complete experience. Static hosting alone omits gallery, flights, cover, media and admin endpoints.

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

## Runtime

- Bind D1 as `DB` and R2 as `BUCKET`. For a fresh database apply `drizzle/0000_photographs.sql`, `drizzle/0001_albums.sql`, `drizzle/0002_flights.sql` and `drizzle/0003_flight_details.sql` in order. Never replay migrations blindly against existing data.
- Configure `PHOTO_ADMIN_EMAIL` through the hosting environment. The owner check relies on authenticated Sites identity headers. Only run behind a trusted gateway that strips client-supplied identity headers and injects verified values.
- Keep the Sites project configuration in the managed checkout. GitHub includes application source and schema. Uploaded images and database contents stay in storage.
- The existing Pages workflow publishes only static files. Review it before any merge to main. GitHub changes on refactor/v2 do not publish to Sites.

## Flight log

Open `/photo-admin/flights.html` as the site owner. Enter an IATA code or search by city. Each leg is a separate record. Leave the destination blank for an airport visit. Dates stay private. Drafts remain private until explicitly published. Existing browser-only entries on the same origin are available to the owner for manual review and entry. They are never bulk uploaded.

The Worker stores records in the existing D1 binding and serves the ordered public log from `/api/flights?view=log`. Each entry points to a route in the same response. The original `/api/flights` endpoint retains aggregate totals. The build bundles the airport dictionary once in the Worker for search, validation and public coordinates. This feature does not write objects to R2.

Flight numbers and aircraft models are optional. Publishing a leg makes both fields visible on About, including for previously published flights. Dates and drafts remain private. Enter the two-character airline code and one to four digits together, or leave both fields empty. Aircraft models are entered manually.

The airline prefix selects the logo for each published leg. The local name index in `src/data/airlines.json` matches files in `public/airlines`. Unknown codes are shown as text. Marks come from [spydogenesis/airlines-logo, 200x200_v2](https://github.com/spydogenesis/airlines-logo/tree/8c5f1ae3d25538bd1b649a7ad85b902528c612b6/airlines-logo/200x200_v2). The marks belong to their respective airlines. Review the source notice and individual airline usage guidelines before publication.

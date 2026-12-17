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

The build exports Next.js to `out/` and bundles those assets and the photo admin UI into `dist/server/index.js`. Serve the Worker for the complete experience. Static hosting alone omits gallery, cover, media and admin endpoints.

## Runtime

- Bind D1 as `DB` and R2 as `BUCKET`. For a fresh database apply `drizzle/0000_photographs.sql` then `drizzle/0001_albums.sql`. Never replay migrations blindly against existing data.
- Configure `PHOTO_ADMIN_EMAIL` through the hosting environment. The owner check relies on authenticated Sites identity headers. Only run behind a trusted gateway that strips client-supplied identity headers and injects verified values.
- Keep the Sites project configuration in the managed checkout. GitHub includes application source and schema. Uploaded images and database contents stay in storage.
- The existing Pages workflow publishes only static files. Review it before any merge to main. GitHub changes on refactor/v2 do not publish to Sites.

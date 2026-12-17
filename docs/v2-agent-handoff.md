# Development handoff

Read [current priorities](v2-refactor-plan.md) and [verification notes](development-status.md) before editing. Work on refactor/v2. Keep the existing Sites publication separate from GitHub changes.

- Start with the Worker smoke tests in P0. See the [README](../README.md) for runtime boundaries. Use isolated storage for write tests.
- For content changes, check both src/data and the route components. Home contains its own social links. Check the PDF linked from About separately.
- For photography, trace PhotographyGallery → PhotoGallery → PhotoLightbox. The public albumId currently uses the album name. The owner API also exposes a stable albumKey. Check rename behavior before changing either contract.
- Preserve the personal, editorial direction and equal emphasis on photography and coding. Follow [Mango UI](design-system.md). Consult Git history for earlier experiments.
- Record checks and remaining risks in development-status.md. Keep hosting identity, credentials, private photo data and production exports out of commits.

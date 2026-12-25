# Mango UI reference

The CSS entry point is `src/app/globals.css`. Local Geist and Geist Mono files load through `src/app/layout.tsx`. The default follows the system. Explicit light and dark choices persist in local storage under `theme`.

| Variable | Light | Dark |
| --- | --- | --- |
| --bg | #fafaf9 | #111113 |
| --surface | #ffffff | #1c1c1f |
| --fg | #18181b | #f4f4f5 |
| --muted | #62626b | #a1a1aa |
| --line | #e4e4e7 | #27272a |
| --accent | #a65308 | #fbbf24 |

Use the 1000px shell, generous whitespace, fine dividers and restrained accent. Preserve the alternating homepage layout and immediate access to introductory content. Use Reveal for optional motion and respect reduced motion.

Photography uses Masonry by default. Each photograph goes into the shortest column at its natural aspect ratio, breaking ties from left to right. Masonry shows no captions. Masonry, Contact Sheet and the lightbox share descending capture-date order. Missing or invalid dates come last. Ties keep the feed order (most recent uploads first). Titles, locations and dates remain in the lightbox and appear under Contact Sheet thumbnails. Use three columns above 800px, two at 421–800px and one at 420px or below. A single image stays within 780px. Album buttons filter the grid. Keep image dimensions, alt text and a visible focus target. The lightbox supports keyboard and touch navigation. See the [UI checklist](v2-design-system-plan.md).

The lightbox uses a white print border and a caption below the image. Group date and place on the left, camera and lens on the right, with exposure settings below. Let narrow prints wrap the groups. Clicking outside the image closes the viewer except for navigation controls and text selection.
Fit the print to the available stage after measuring the actual caption and border. Keep the entire image visible in both modes. Only exceptionally tall captions may scroll within their own area.

The top switch offers Details (default) and Photo. Photo removes the white mat and the full caption, including EXIF. Keep the selected mode across image changes within the gallery. Swiping the switch changes the mode, while swiping the stage changes the photo. Use the supplied transparent Sony wordmark only for Sony cameras.

The icon-only Gallery and lightbox switches retain accessible labels and title hints, share ModeSwitch and keep independent selections. Contact Sheet crops only thumbnails to squares, five across above 650px and three across at smaller widths. Keep album selection and original photo orientation in the viewer across layout changes.

## Photo Map · Shared globe

The map sits below the Photography gallery at `/photography/#photo-map`. The globe centers on the selected city or the city with the most photos. Nearby labels use leader lines. Selecting a label or list item filters the gallery. Changing cities resets the album and preserves the layout. The URL uses a GeoNames ID. The keyboard-accessible list includes cities on the hidden hemisphere.

To reduce visual density on the Photo Map globe without altering the city list, `src/components/photography/mapClusters.ts` groups pins by zoom tier: below `2.2×` (overview) cities group by GeoNames `admin1` region and nearby regions within the same country (≤ 200 km) merge under the most-photographed anchor; at `2.2×–4.5×` (regional) Japan shows prefectures while the US and other countries expand to individual cities; at `4.5×` and above all pins show individual cities. Clicking a cluster smoothly pans and zooms to the next tier (`3.5×` or `5.5×`), while clicking a leaf city filters the gallery as before. Hovering a cluster previews photos across its member cities, and selecting a city from the list highlights its containing cluster at coarser zoom tiers.

The owner forms and public gallery share `public/photo-places.js`. Enter a city and country, e.g. Tokyo, JP or Seattle, WA, US. Comma-separated place names and some local aliases work too. Confirm the city shown by the form. Blank, unknown and ambiguous locations stay off the map, while photos remain in the gallery. City centers use rounded coordinates. Never read EXIF GPS. No photos or location strings are sent to an external geocoder.

The local index adapts [GeoNames](https://download.geonames.org/export/dump/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Rebuild with `python3 scripts/build-cities.py DIRECTORY` containing cities15000.zip, countryInfo.txt and admin1CodesASCII.txt. The build excludes PPLX subdivisions, selects aliases and rounds coordinates. Run `node --test scripts/photo-places.test.mjs` after refreshing it.

## Mango UI · Astryx-inspired pilot

[Astryx](https://github.com/meta/astryx) is a reference for organization and
component contracts, not a runtime dependency. The site keeps its Minimal
Editorial styling. No Astryx code was copied.

- **Foundations:** `src/styles/tokens.css` owns the semantic palette, shell
  sizing, shared focus ring and fast motion duration. Keep existing variable
  names stable. Both system and explicit theme selectors resolve to the same
  palette. Page and feature styling remains in `globals.css`.
- **Components:** `SegmentedControl` in `src/components/ui/` renders labeled
  native buttons with a single pressed value. Tab visits native buttons;
  Enter/Space activates; Left/Right selects the adjacent option; Home/End
  selects an endpoint. Select a component variant with the existing CSS
  class in the caller. Use this for switching modes, not for tabs with panels
  or for arbitrary multi-select filters.
- **Patterns:** the site theme, gallery layout and lightbox display share the
  control. Each retains its own selection and appearance. The photo adapter
  owns drag behavior; dragging on the stage still changes the photo. Escape
  returns focus to the original thumbnail.

Run `npm run dev` and open `/design/` to try the actual theme and gallery
components against empty, single and mixed synthetic fixtures. The route is
not part of production static export. It needs no account, storage or real
photographs. A local release check is
`npm run build && node --test scripts/worker-smoke.test.mjs`.

### Lab catalog · review only

The preview is arranged around the [Astryx foundations/components/patterns
model](https://github.com/meta/astryx), using existing Mango UI code rather than
copying Astryx packages or styles.

| Item | State | Use when |
| --- | --- | --- |
| Semantic palette and typography | Implemented on the review branch | Shared visual rules. Start here rather than inventing per-feature colors. |
| Segmented control | Implemented on the review branch | A choice changes one mode, such as theme or gallery layout; it does not identify a content panel. |
| Content Tabs | Lab candidate | One label opens one panel. Use the [manual-activation model](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/examples/tabs-manual/): a single Tab stop, arrows/Home/End to move focus, Enter/Space to select. Disabled options are skipped. Do not use this for album filters. |
| Disclosure | Native lab example | Inline, optional explanatory content. Prefer details/summary until a real need justifies a floating control. |
| Photo gallery/Lightbox pattern | Real component fixture | Check empty, single or mixed photos in the real viewer without any location or camera data from the live library. |

The Foundations lab measures the current semantic palette against the
[4.5:1 normal-text reference](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html).
It checks only supported opaque color pairs, not full accessibility compliance.
Use Light, Dark or System and check at least one narrow layout; test keyboard
focus, reduced motion, and zoom before promoting a candidate. For tab sets
with multiple rows at small widths, the keyboard follows reading order.

Lab-only implementations live alongside the preview under
`src/app/design/`. Do not import them into public routes or change the public
site to make a sample look right. Move a candidate into the shared UI only
after it has a real use case and independent verification.


## Gallery feedback

Loading, an empty published library and an unavailable gallery feed are
different states. While loading, announce progress only if no photographs are
ready or a location is resolving. The empty-library message appears only
after a successful response. On failure, keep available local photos and give
visitors a native, keyboard-operable retry. Retry the feed without remounting
the gallery or resetting its layout. If the Retry button still has keyboard
focus when it disappears, move focus to the Gallery heading, not the top of
the page. Keep feedback in the editorial text flow rather than a modal.

Keep the open lightbox on the same photo ID when a retry prepends uploads.
To check this, open a local fixture while Retry is pending, resolve the feed
with one upload, then verify the local image stays open and Left opens the upload.

## Owner photo upload

The file picker accepts up to 100 MB (100 × 1024² bytes). Size errors show the
selected size and limit. Browser resizing requests high-quality smoothing.
Display images start at a maximum long edge of 2560 px and quality 0.92.
Thumbnails start at 800 px and 0.82. Both use WebP with JPEG fallback.
When a variant exceeds its byte budget, retry at lower quality, then reduce
dimensions. Always resample from the decoded original. Existing uploads keep
their current sizes.

The About page pairs a captioned portrait with a first-person introduction. Experience, school and contact follow the same two-column alignment. At 650px and below, the caption sits beside the smaller portrait and each section stacks.

## Mango UI foundations and page introductions

- **Foundations** live in `src/styles/`. Import tokens before typography, layout and motion. Keep the Tailwind import in globals.css only. Use the spacing scale for matching gaps and preserve fluid sizing. Reveal motion runs only when the visitor allows animation. Shared switch dimensions, focus offset, and motion values (`--switch-size`, `--switch-pad`, `--switch-focus-offset`, `--switch-ease`, `--switch-mode-width`, `--switch-mode-motion`) live in `src/styles/tokens.css` and are consumed by both `.theme-switch` and `.mode-switch` without changing existing sizes, theme-specific colors, contrast, reduced motion, or breakpoints.
- **Components** include `SegmentedControl`, `SectionHead` (`src/components/ui/SectionHead.tsx`), `Button` (`src/components/ui/Button.tsx`), `IconButton` (`src/components/ui/IconButton.tsx`), `EmptyState` (`src/components/ui/EmptyState.tsx`), `ModeSwitch`, and `GalleryLayoutSwitch` (`src/components/photography/GalleryLayoutSwitch.tsx`). `Button` provides the understated native text action (`.gallery-retry`) with safe `type="button"`, ref forwarding, focusable `busy` state (`aria-disabled="true"`), and duplicate-activation blocking (used for gallery, album, and show retries and album copy link). `IconButton` provides the native icon-only action (`.lightbox-btn`) with a required accessible `label`, ref forwarding, and busy guard (used for Lightbox Copy link, Previous, Next, and Close). Pass a group label, options with unique string values, accessible labels and content, a selected value and an onChange handler to `SegmentedControl` for mutually exclusive modes (keeping filters as independent buttons). Use `SectionHead` for repeated `.section-head` rows (Projects sections, Photography and Oshikatsu galleries, and `/design/` patterns) while keeping per-section controls or counts as children.
- **Patterns** include `PageIntro`, `GalleryLayoutSwitch`, and `GalleryFeedback` (`src/components/photography/GalleryFeedback.tsx`). Pass eyebrow, title, lead and description strings once per page for the shared Projects and Photography hierarchy (`PageIntro` owns the h1 and immediate Reveal; Home and About retain their own introductions). `GalleryLayoutSwitch` wraps `ModeSwitch` with the controlled Masonry / Contact Sheet options and is shared by `PhotographyGallery`, `AlbumView`, `OshikatsuGallery`, and `/design/` (`preview-gallery.tsx`), while `PhotoLightbox` keeps its Details / Photo `ModeSwitch` independent. `GalleryFeedback` shares the mounted `role="status"` live region and focusable retry action across `PhotographyGallery` and `OshikatsuGallery`, while `PhotoGallery` renders `EmptyState` for confirmed empty collections and keeps the distinct unavailable deep-link notice.
- **Development** uses `npm run dev` and `/design/` for color, type, spacing, contrast, candidate tabs, interactive `Button`/`IconButton` examples, and interactive `Loading`/`Empty`/`Error`/`Retrying`/`Recovered` gallery feedback states against synthetic fixtures. Production excludes preview routes via next.config.ts. After building, run `node --test scripts/worker-smoke.test.mjs` to check that boundary.

The flight log under `prototypes/flights` is an offline experiment. The globe uses orthographic projection with pointer and keyboard rotation. The public Journal and Photography sections share the renderer in src/components/globe. The Journal page lists published routes from the Worker. List each published entry in editor order. Draw one arc per ordered airport pair. Airport visits add pins without increasing flight counts. The public map has loading, empty, error and retry states. Owner management shares the Photo Library navigation and uses a private-by-default form. The land dots and airport index come from the Natural Earth and OurAirports inputs documented in prototypes/flights/README.md.

Both globes support 1×–8× magnification. Drag or use the arrow keys to rotate. Pinch or scroll over the globe to zoom near the pointer. Keyboard users can focus the canvas and press +, − or Home. The three buttons remain available. The same city-center and airport locations are used at every zoom level.

### Shared globe composition

Mango UI follows [Astryx’s composition guidance](https://github.com/meta/astryx) using the existing React stack. The globe is local code.

- Foundations in `src/components/globe/camera.ts` handle spherical coordinates, projection, focus, rotation and zoom. No browser or React state is required. Run `node --experimental-strip-types --test scripts/globe.test.mjs` to check them.
- `renderGlobe.ts` draws a scene and returns the actual label rectangles for hit testing. The base grid and Natural Earth 50m vector land rings (`src/components/globe/land.json`) are projected once per module and clipped to the front hemisphere per frame. Both globes and the home Journal cover use a frameless Monochrome Relief palette synced live to Light/Dark/System themes (`watchTheme`), reserving the Mango accent for active routes and highlighted pins/labels.
- `useGlobeControls` owns the view, keyboard and pointer gestures. `GlobeControls` renders the zoom and reset buttons. `Globe` connects them to the canvas.
- The FlightLog and PhotoMap patterns own their records, filters and selection. Pass a descriptive label, pins and a label layout to Globe. Use compact labels for short codes and offset labels for nearby cities. Both can take an onSelect handler. Optional focus is a pin. Without one, activeRoute centers the corresponding route by index. Keep a keyboard-accessible list for canvas labels.

Globe zoom uses a single requestAnimationFrame loop per active globe. Wheel, trackpad, keyboard and button zoom use a 92 ms time constant. Drag and pinch follow input with a 36 ms time constant, then coast on release with a 125 ms time constant. Movement remaining at release determines the extra distance. A fresh press, reset or changed focus stops the glide. Reduced motion skips easing. The zoom range and city selection behavior are unchanged.

Photo Map uses the same hit areas for pointer previews and city selection. A second selection of the active city clears it. Hover a pin, label or city button, or focus the button with the keyboard, for a thumbnail. Multiple images cycle every three seconds unless reduced motion is requested. The preview ignores pointer events. Both globe stages contain wheel and touch gestures even at zoom limits. Outside the stages, page scrolling is unchanged.

Flight editor · Keep the two-character carrier and one to four flight digits side by side. Use text inputs to preserve leading zeros. Only an explicit save persists the form. Keep dates and drafts private. Explain that published flight numbers and models appear on Journal.

Journal · The 推し活 section follows Flight log and uses the existing About columns. Keep a direct account link outside the lazy Instagram profile iframe for visitors blocking embeds. Instagram controls the profile colors and content. Recheck the frame height when the provider changes its grid.

Live archive · Static show records live in `src/data/shows.ts` with stable lowercase-hyphen `id`, local calendar `date` (`YYYY-MM-DD`), required `artist` and `venue`, and optional `title`, `city`, and `href` (Instagram `/p/` or `/reel/` external URLs, or internal `/oshikatsu/?photo=<id>` and `/photography/?photo=<id>` deep links). `src/app/journal/showArchive.ts` validates and groups entries descending by year and date while preserving same-day source order and stripping extraneous parameters. External links open in a new tab (`↗`), while internal photo links navigate in the same tab (`→`). `LiveArchive` returns `null` when empty and switches to a two-column date-plus-stack layout at `@container (max-width: 440px)` inside `.oshi-preview`. Only add entries Jerry has explicitly approved for publication; reuse `id` when editing, remove `href` if a post becomes unavailable, and delete the entry and rebuild to withdraw it.

Oshikatsu gallery · `/oshikatsu/` reuses `PhotoGallery` (Masonry, Contact Sheet, album filters, Shuffle, and `PhotoLightbox`) inside the 1000px shell without adding a main navigation item; `/journal/#oshikatsu` links directly to it. Photos are separated via `details.collection` (`"photography"` by default, `"oshikatsu"` for concert photos) with no D1 schema migration. `GET /api/gallery` serves photography only, while `GET /api/gallery?collection=oshikatsu` serves published concert photos. `/photo-admin/` exposes collection filtering, upload selection, and inspector editing.

Flight log · Display one 28px carrier mark per flight. Right-align the flight number above the aircraft model. Omit missing values and keep repeated trips selectable. Fall back to two-letter or alphanumeric codes. The editor previews the entered code and name. Do not infer an operating carrier from a codeshare.

## Personal site preview

The brand is the home link. On small screens, the theme switch shares the first row with it and the three section links sit below. Home uses one sentence, a Seattle clock and a snippet from galleryLayout.ts. Keep the dynamic cover and alternating sections. Site history uses labeled sketches based on source revisions, not screenshots.

Shuffle follows the visible city and album. The viewer owns one browser history entry. Copy link produces a clean public photo URL without the viewing context. Flight links identify cities only. The show listing stays hidden until public records are available in src/data/shows.ts.

## Second visitor preview

Home has two photography targets. The cover opens that photograph, while the text opens the whole gallery. The Journal cover uses the flight globe with public routes. The gallery code excerpt lives in the Projects walkthrough. The walkthrough uses public thumbnails and the actual packing algorithm. It stays hidden with fewer than four frames.

Keep year headings in Contact Sheet only. On portrait phones, the viewer puts navigation below the photograph. A photo location explicitly resets the globe to its city. The map shortcut preserves a manually rotated view. Airport filters work in both directions and only show connected pins. The airport list remains usable from the keyboard.

### Album and show navigation

Photography and 推し活 use the same AlbumShelf before their complete galleries. Preserve the 4:3 thumbnail crop, plain text album name, count and responsive three-to-two column grid. Hide empty shelves. AlbumView reuses the gallery mode switch and photo lightbox. Shared photo links keep the album context. On Journal and 推し活 the artist and count link to the public concert album, with a separate Instagram link when available. Without a public album, retain the plain show row or the original post link.

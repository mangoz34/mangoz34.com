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

Mango UI follows the [Astryx principles](https://github.com/meta/astryx/blob/6c4a6e224a200143290b5449942bd7aa013a291f/packages/cli/assets/docs/principles.doc.mjs) within the existing Next.js and CSS stack. No Astryx packages are required.

- Foundations in `src/styles/` define the palette, typography, spacing, layout and motion.
- Components in `src/components/ui/` own native control behavior, semantic styles and named variants.
- Patterns compose controls for a task. Each feature owns its data, selection, URL and history.

The development-only `/design/` lab uses synthetic fixtures. The Worker smoke tests check that the release excludes the lab.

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

## Shared controls and verification

### Controlled choices

Use `SegmentedControl` for a single mode. Supply a group label, uniquely valued options with accessible names, the current value and an onChange handler. Tab visits native buttons. Enter or Space activates a button. Left and Right select adjacent options. Home and End select endpoints. Drag and keyboard follow the same reading direction.

| Variant | Use | Cell | Owner |
| --- | --- | --- | --- |
| theme | Light, System, Dark | 36 × 36 | ThemeToggle |
| surface | Masonry, Contact Sheet | 48 × 36 | PhotographyGallery, AlbumView, OshikatsuGallery and the lab |
| overlay | Details, Photo | 48 × 36 | PhotoLightbox |
| omitted | Text choices in the lab | Intrinsic | Caller |

`src/styles/segmented-control.css` uses the switch dimensions, motion and overlay palette in `tokens.css`. The indicated option follows its index. Parent selectors position the group. The gallery and viewer keep independent selections. Album and city filters use native pressed buttons with `CountedLabel`. The album totals count the visible dataset once and retain catalog order. All includes unassigned photos.

### Actions and recovery

`Button` and `IconButton` use `src/styles/actions.css`. Both default to a native button, forward refs and keep a busy action focusable while blocking duplicate activation. Give every icon action an accessible label. Use links for navigation.

`GalleryFeedback` keeps a status region mounted for Photography and concert galleries. `EmptyState` distinguishes an empty collection from an unavailable shared photo. AlbumShelf, AlbumView and ShowList own their requests and use `useRetry` for the button and recovery. A second failure keeps focus on Retry. On success, move focus only when the visitor stayed on Retry. Prefer the recovered heading and fall back to Gallery when an empty section disappears.

`PageIntro` owns the h1 and immediate Reveal on Projects and Photography. `SectionHead` renders a heading beside any controls and counts. Give a recovery heading a stable id and tabIndex of -1.

### Viewer input

A single finger must travel at least 48 CSS pixels horizontally and at least 1.5 times its vertical travel. Ignore gestures starting on captions and buttons. Cancel on a second touch, a changed identifier, zoom, cancellation or print replacement. The display switch handles its own arrows. Leave modified keys, composition and the copy fallback input alone. Preserve focus on persistent controls. When a new print replaces a focused caption, restore focus to Close. Announce the position within the filtered or shuffled set once.

### Checks

The lab offers Empty, Single, Mixed and Long metadata fixtures. With a populated fixture, select an album, choose Error, retry and verify that the selected album survives. Only changing fixtures resets the gallery key.

After building, `python scripts/mango-ui-browser.py` checks the static export with synthetic responses. It covers 375, 768 and 1440 px, theme persistence, indicator alignment, album filtering, navigation, focus recovery and simulated touch. Browser emulation leaves physical touch and Safari checks open.

## Journal and map patterns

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

The brand is the home link. On small screens, the theme switch shares the first row with it and the three section links sit below. Home uses a short introduction and a Seattle clock. Projects includes the gallery algorithm snippet. Keep the dynamic cover and alternating sections. Site history uses labeled sketches based on source revisions, not screenshots.

Shuffle follows the visible city and album. The viewer owns one browser history entry. Copy link produces a clean public photo URL without the viewing context. Flight links identify cities only. The show listing stays hidden until public records are available from the public shows endpoint or src/data/shows.ts.

## Second visitor preview

Home has two photography targets. The cover opens that photograph, while the text opens the whole gallery. The Journal cover uses the flight globe with public routes. The gallery code excerpt lives in the Projects walkthrough. The walkthrough uses public thumbnails and the actual packing algorithm. It stays hidden with fewer than four frames.

Keep year headings in Contact Sheet only. On portrait phones, the viewer puts navigation below the photograph. A photo location explicitly resets the globe to its city. The map shortcut preserves a manually rotated view. Airport filters work in both directions and only show connected pins. The airport list remains usable from the keyboard.

### Album and show navigation

Photography and 推し活 use the same AlbumShelf before their complete galleries. Preserve the 4:3 thumbnail crop, plain text album name, count and responsive three-to-two column grid. Hide empty shelves. AlbumView reuses the gallery mode switch and photo lightbox. Shared photo links keep the album context. On Journal and 推し活 the artist and count link to the public concert album, with a separate Instagram link when available. Without a public album, retain the plain show row or the original post link.

### Copy and flight recovery

`CopyAction` receives a stable target and a function that builds the public URL at activation. The feature chooses the text or icon action. A busy trigger stays mounted. Successful writes announce Copied for two seconds. If writing fails, offer a read-only field and select its text on focus. A delayed result cannot replace another photo's feedback. Keep focus where the visitor moved it.

Flight Log retains its loaded routes on refresh errors. Its retry action uses the same focus contract as albums. A visibility refresh yields to an in-flight retry and never moves focus to the heading. The flight feature owns cancellation, airport filters and selection.

### Native fields

Use the native airport select and one read-only field inside CopyAction. Apply `ui-field` for minimum size, palette, keyboard outline and disabled treatment. Keep width constraints in the consuming layout. The overlay overrides the focus color. Neither control currently needs a wrapper. The separate owner editor keeps its own assets.

### Editorial type

Use the shared metadata size for dates, indexes, label counts and the viewer counter. Live Archive and Contact Sheet share a monospaced year treatment with distinct sizes. Keep the smaller contact captions and viewer fit rules in the gallery. The Journal intro and About portrait have different content structures from PageIntro. Reuse SectionHead when headings have adjacent controls.

### Journal browsing

Compute flight statistics from the filtered public rows. Each flight contributes its great-circle distance in kilometres, including repeated legs. Airport-only visits contribute to visits and unique airports. Count distinct known carriers and aircraft labels only. Keep flight dates out of this view.

Both show archives use native artist and year filters. Offer each control only when its dimension has more than one choice. Keep all choices available when combining filters and announce the result count. Refresh on returning to a visible tab and use only current public album links. Keep standalone shows accessible after an album is withdrawn.

### Photography filters and viewer

Year, camera and lens use the native field treatment. Offer fields with multiple options, including an explicit Unknown choice. Counts describe the whole current location. The live result count reflects the intersection with the selected album and other fields. Clear filters preserves the album and place. Shuffle uses only those results. Sharing carries the photo and public album context, never private filter state.

On a successful single-finger swipe, the incoming print travels 12 px over 140 ms. Reduced motion removes this transition. Caption scrolling, multi-touch, zoom and existing gesture thresholds still take precedence. Album reordering and descriptions in the Design Lab use disposable examples with stable public links. Existing albums retain their original ordering and blank optional descriptions.

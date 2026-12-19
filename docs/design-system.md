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

## Photo Map · Sites v18

The map sits below the Photography gallery at `/photography/#photo-map`. Fit all public cities initially. World view zooms out. A cluster expands to cities, and a city selects matching photos in the gallery. Changing cities resets the album and preserves the layout. The URL uses a GeoNames ID. The text list works without map tiles.

The owner forms and public gallery share `public/photo-places.js`. Enter a city and country, e.g. Tokyo, JP or Seattle, WA, US. Comma-separated place names and some local aliases work too. Confirm the city shown by the form. Blank, unknown and ambiguous locations stay off the map, while photos remain in the gallery. City centers use rounded coordinates. Never read EXIF GPS. Tiles are requested directly by the browser and expose the viewed area to the provider. No photos or location strings are sent to an external geocoder.

Use [Leaflet](https://leafletjs.com/) with [OpenStreetMap attribution and tile policy](https://operations.osmfoundation.org/policies/tiles/). The local index adapts [GeoNames](https://download.geonames.org/export/dump/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Rebuild with `python3 scripts/build-cities.py DIRECTORY` containing cities15000.zip, countryInfo.txt and admin1CodesASCII.txt. The build excludes PPLX subdivisions, selects aliases and rounds coordinates. Run `node --test scripts/photo-places.test.mjs` after refreshing it.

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
  selects an endpoint. Choose an icon treatment with the [variant prop](#segmented-control-variants). Use this for switching modes, not for tabs with panels
  or for arbitrary multi-select filters.
- **Patterns:** the site theme, gallery layout and lightbox display share the
  control. Each retains its own selection and appearance. The photo adapter
  owns drag behavior; dragging on the stage still changes the photo. Escape
  returns focus to the original thumbnail.

Run `npm run dev` and open `/design/` to try the actual theme and gallery
components against empty, single, mixed and long-metadata synthetic fixtures. The route is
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

The About page pairs a captioned portrait with a first-person introduction. School and contact follow the same two-column alignment. At 650px and below, the caption sits beside the smaller portrait and each section stacks.

## Mango UI foundations and page introductions

- **Foundations** live in `src/styles/`. Import tokens before typography, layout and motion. Keep the Tailwind import in globals.css only. Use the spacing scale for matching gaps and preserve fluid sizing. Reveal motion runs only when the visitor allows animation.
- **Components** include SegmentedControl. Pass a group label, options with unique string values, accessible labels and content, a selected value and an onChange handler. Use it for mutually exclusive modes. The buttons expose pressed state and support Home, End and horizontal arrows. Keep filters as independent buttons.
- **Patterns** include PageIntro. Pass eyebrow, title, lead and description strings once per page for the shared Coding and Photography hierarchy. It owns the h1 and immediate Reveal. Home and About retain their own introductions.
- **Development** uses `npm run dev` and `/design/` for color, type, spacing, contrast, candidate tabs and local gallery fixtures. Production excludes preview routes via next.config.ts. After building, run `node --test scripts/worker-smoke.test.mjs` to check that boundary.

### SectionHeading

Use `src/components/ui/SectionHeading.tsx` for an existing section row
under the page h1. Pass a string `title` and an optional `id` for an anchor
or aria-labelledby. Children follow the h2 as direct siblings. Coding passes
a count, Photo Map passes its actions, and Gallery adds its layout switch
and frame count. Use `className="gallery-heading"` for the gallery layout.
A `headingRef` makes the h2 programmatically focusable outside the Tab order
so Gallery can restore focus after retry. The caller decides when to focus.
Keep standalone headings and the About grid in their existing markup.

### Browser checks

With `npm run dev` on port 3000, run `python scripts/mango-ui-browser.py`
in an environment with Python Playwright and its Chromium browser available.
Set `CHROMIUM_PATH` for an existing Chromium executable. This optional check
uses the local lab and mocked API responses. It runs separately from
`npm run verify:release` and requires no app package changes.

### Segmented control variants

The caller owns `value` and handles `onChange`. Supply a group label and
options with unique string values, readable labels and content. Keep the
selected value in the options. The indicator follows the selected option’s
position, so changing the order requires no new CSS.

| Variant | Use | Cell | Selected state |
| --- | --- | --- | --- |
| `theme` | Header preference | 36 × 36 | Accent icon on a tinted circle |
| `surface` | Gallery layout | 48 × 36 | Page background color on a foreground fill |
| `overlay` | Viewer display | 48 × 36 | Dark icon on a light fill over a fixed dark track |
| Omitted | Text choices in the lab | Content width | Caller supplies styles, no sliding indicator |

Use `GalleryLayoutSwitch` with `value="masonry"` or `value="contact"` in
both the preview and the gallery. Keep drag handling in `ModeSwitch`.
Only the layout belongs to the gallery. Hiding viewer details must preserve
that layout, the current album and the open image.

Edit shared dimensions and semantic colors in `src/styles/tokens.css`.
The three icon variants share a 3px inset and a 1px border. Their total
height is 44px. Keep track, indicator and icon rules in
`src/styles/segmented-control.css`. Page CSS positions the group.

In `/design/`, choose **Long metadata**, switch to Contact Sheet and open
the portrait. Toggle Photo and Details, then resize the window. Keep the
image and print inside the stage. Allow the caption to scroll vertically
when needed. The example uses synthetic values and inline illustrations.

### Counts and dates

Use the **Counts and dates** specimens in `/design/#metadata-roles` to compare
the live classes. The examples use synthetic totals. The body line height
is 1.65 and Geist Mono supplies the figures.

| Context | Type | Alignment and wrapping |
| --- | --- | --- |
| Coding project total, Gallery total, experience date | `.date`, 12px, inherited line height | Align on the heading or row baseline. Allow a line break at spaces. |
| Album button | `CountedLabel` with `variant="album"`, 11px count, normal line height | First baseline, 6px gap. The selected count inherits the button weight. |
| Map index | `CountedLabel` with `variant="city"`, 12px count, normal line height | Center the label and count with an 8px gap. The pin stays outside the pair. |
| Contact sheet date | `.photo-sub`, 11px/1.5, 10px through 650px | Keep below the title and place. The lightbox print uses its own rules. |

Pass plain text as `label` and the visible total as `count`. The native button
owns focus, activation and `aria-pressed`. Both strings contribute to its
accessible name. The label can break inside a word. Reserve the count width
and keep the label direction isolated. Use the full city and country name.
The parent controls the available width and space between buttons.

Album buttons wrap with 8px between rows and 20px between columns. The 12px
below the text belongs to each button so the underline stays on its row.
Try **Long metadata** in Contact Sheet. Select each name with Space, confirm
the count and visible frames agree, then return to All and open the portrait.

The gallery counts albums in one pass over the current set, then displays
nonempty filters in catalog order. **All** includes unassigned frames.
Changing the city recalculates totals. The gallery heading reports the
city total even when a narrower album is selected.

With the dev server on port 3000 and Python Playwright installed, run
`python scripts/mango-ui-browser.py` and `python scripts/mango-ui-zoom.py`.
Install the full browser with `python -m playwright install chromium`.
The zoom check uses a disposable Chromium profile and a temporary extension
to change tab zoom. It checks the actual viewport width at both settings.
For static pages, `python scripts/mango-ui-compare.py BASE_OUT CANDIDATE_OUT`
compares anonymous exports with empty data and blank map tiles. It saves
different PNG pairs under `diffs/` for review.

### Viewer input

In `/design/`, choose **Mixed** and open the first illustration. Close has
initial focus. Left and Right cycle through the filtered set. In the Photo
display switch, those keys change the display while keeping the image.
Modified keys are left to the browser. Escape or Close returns focus to
the original thumbnail, even after viewing a different frame. When a photo
change removes a focused caption, focus returns to Close so the next arrow
key still reaches the dialog. Persistent controls keep their focus.

With multiple frames the dialog name comes from the title or alt text.
Its description and a polite status give the position within the current
selection. One frame needs neither a position nor navigation buttons.
The visible zero-padded counter is hidden from assistive technology to
avoid reading both representations.

Use **Long metadata** to try selecting text and scrolling a caption. Tapping
the print keeps it open. Tap outside the print to dismiss it. A swipe on
the stage needs one uninterrupted touch, at least 48 CSS pixels of horizontal
travel and more horizontal than vertical movement. Gestures starting on the
caption or controls are ignored. The browser retains scrolling and pinch zoom.

The Chromium checks cover keyboard routing, short and diagonal gestures,
cancellation, multiple touches, position and focus. The export comparison
also opens a synthetic portrait in Details and Photo. For mobile WebKit
emulation, install the Playwright WebKit browser and run
`python scripts/mango-ui-webkit.py` against the same development lab.
Check actual speech, pinch zoom and scrolling separately on a device.

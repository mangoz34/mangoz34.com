# Mango UI reference

The shipped styles live in `src/app/globals.css`. Local Geist and Geist Mono files load through `src/app/layout.tsx`. The default follows the system. Explicit light and dark choices persist in local storage under `theme`.

| Variable | Light | Dark |
| --- | --- | --- |
| --bg | #fafaf9 | #111113 |
| --surface | #ffffff | #1c1c1f |
| --fg | #18181b | #f4f4f5 |
| --muted | #62626b | #a1a1aa |
| --line | #e4e4e7 | #27272a |
| --accent | #a65308 | #fbbf24 |

Use the 1000px shell, generous whitespace, fine dividers and restrained accent. Preserve the alternating homepage layout and immediate access to introductory content. Use Reveal for optional motion and respect reduced motion.

Photography uses Masonry by default. Photos flow down each column at their natural aspect ratio, with no visible captions. Titles, locations and dates remain in the lightbox and appear under Contact Sheet thumbnails. Use three columns above 800px, two at 421–800px and one at 420px or below. A single image stays within 780px. Album buttons filter the grid. Keep image dimensions, alt text and a visible focus target. The lightbox supports keyboard and touch navigation. See the [UI checklist](v2-design-system-plan.md).

The lightbox uses a white print border and a caption below the image. Group date and place on the left, camera and lens on the right, with exposure settings below. Let narrow prints wrap the groups. Clicking outside the image closes the viewer except for navigation controls and text selection.

The top switch offers Details (default) and Photo. Photo removes the white mat and the full caption, including EXIF. Keep the selected mode across image changes within the gallery. Swiping the switch changes the mode, while swiping the stage changes the photo. Use the supplied transparent Sony wordmark only for Sony cameras.

The icon-only Gallery and lightbox switches retain accessible labels and title hints, share ModeSwitch and keep independent selections. Contact Sheet crops only thumbnails to squares, five across above 650px and three across at smaller widths. Keep album selection and original photo orientation in the viewer across layout changes.

## Photo Map · Sites v18

The map sits below the Photography gallery at `/photography/#photo-map`. Fit all public cities initially. World view zooms out. A cluster expands to cities, and a city selects matching photos in the gallery. Changing cities resets the album and preserves the layout. The URL uses a GeoNames ID. The text list works without map tiles.

The owner forms and public gallery share `public/photo-places.js`. Enter a city and country, e.g. Tokyo, JP or Seattle, WA, US. Comma-separated place names and some local aliases work too. Confirm the city shown by the form. Blank, unknown and ambiguous locations stay off the map, while photos remain in the gallery. City centers use rounded coordinates. Never read EXIF GPS. Tiles are requested directly by the browser and expose the viewed area to the provider. No photos or location strings are sent to an external geocoder.

Use [Leaflet](https://leafletjs.com/) with [OpenStreetMap attribution and tile policy](https://operations.osmfoundation.org/policies/tiles/). The local index adapts [GeoNames](https://download.geonames.org/export/dump/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Rebuild with `python3 scripts/build-cities.py DIRECTORY` containing cities15000.zip, countryInfo.txt and admin1CodesASCII.txt. The build excludes PPLX subdivisions, selects aliases and rounds coordinates. Run `node --test scripts/photo-places.test.mjs` after refreshing it.


## Gallery feedback

Loading, an empty published library and an unavailable gallery feed are
different states. While loading, announce progress only if no photographs are
ready or a location is resolving. The empty-library message appears only
after a successful response. On failure, keep available local photos and give
visitors a native, keyboard-operable retry. Retry the feed without remounting
the gallery or resetting its layout. If the Retry button still has keyboard
focus when it disappears, move focus to the Gallery heading, not the top of
the page. Keep feedback in the editorial text flow rather than a modal.

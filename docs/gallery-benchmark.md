# Photography performance trial

The same Chromium 159 process configuration measured the export at `8dc93af` and a clean build of `8600de2` on macOS. Run `python scripts/gallery-benchmark.py` after a public build. Set `CHROMIUM_PATH` to Chrome when needed. Each row is one observation. The numbers describe an isolated scheduling experiment with synthetic SVGs, not field performance on a phone.

The page loads a synthetic gallery in a fresh browser context, then repeats in the same tab. Intercepted media have 80 ms of artificial latency on the cold run. The warm run omits that delay for previously requested media. Both use private no-store responses. JSON bytes exclude transport headers and compression. Requests count thumbnails and display images through 150 ms after the first step. Thumbnail time starts at navigation. Full and next times start at the respective click and end when the image reports a valid intrinsic width. The viewer stays on the first frame for 250 ms before advancing. The arrow separates the baseline from the candidate. All times are in milliseconds.

| Width | Frames | Layout | Run | JSON bytes | Media requests | Thumbnail | Full | Next |
| ---: | ---: | --- | --- | ---: | ---: | ---: | ---: | ---: |
| 375 | 100 | masonry | cold | 11372 | 8 → 10 | 213 → 210 | 100 → 100 | 115 → 15 |
| 375 | 100 | masonry | warm | 11372 | 8 → 10 | 89 → 87 | 14 → 5 | 17 → 13 |
| 375 | 100 | contact | cold | 11372 | 41 → 43 | 200 → 185 | 101 → 101 | 116 → 15 |
| 375 | 100 | contact | warm | 11372 | 41 → 43 | 117 → 116 | 21 → 7 | 33 → 15 |
| 375 | 1000 | masonry | cold | 117572 | 8 → 10 | 239 → 245 | 98 → 100 | 116 → 14 |
| 375 | 1000 | masonry | warm | 117572 | 8 → 10 | 144 → 118 | 13 → 15 | 23 → 26 |
| 375 | 1000 | contact | cold | 117572 | 41 → 43 | 228 → 225 | 96 → 100 | 114 → 26 |
| 375 | 1000 | contact | warm | 117572 | 41 → 43 | 135 → 164 | 17 → 16 | 31 → 24 |
| 1440 | 100 | masonry | cold | 11372 | 20 → 22 | 192 → 192 | 101 → 100 | 115 → 15 |
| 1440 | 100 | masonry | warm | 11372 | 20 → 22 | 120 → 101 | 20 → 23 | 31 → 16 |
| 1440 | 100 | contact | cold | 11372 | 37 → 39 | 190 → 187 | 119 → 99 | 116 → 15 |
| 1440 | 100 | contact | warm | 11372 | 37 → 39 | 108 → 106 | 9 → 16 | 17 → 15 |
| 1440 | 1000 | masonry | cold | 117572 | 20 → 22 | 241 → 234 | 101 → 95 | 118 → 27 |
| 1440 | 1000 | masonry | warm | 117572 | 20 → 22 | 168 → 158 | 16 → 16 | 28 → 24 |
| 1440 | 1000 | contact | cold | 117572 | 37 → 39 | 222 → 220 | 99 → 101 | 113 → 30 |
| 1440 | 1000 | contact | warm | 117572 | 37 → 39 | 161 → 158 | 16 → 17 | 28 → 20 |

The candidate requests four distinct full images over the two selections, including both neighbors of the first photo and the new neighbor after advancing. The baseline requests two. The median cold first-full time was 101 ms before and 100 ms after. The cold next step improved across all eight cases. A small grid alone does not predict media cost. Contact Sheet can fetch more thumbnails on the smaller screen. These fixtures provide no reason to add pagination yet.

The viewer waits until the current display loads. It uses the filtered order, never guesses a future shuffle round, skips data-saving mode and drops unfinished preloads on change or close. The browser suite checks filtered neighbors and data saving. The benchmark rejects repeat display requests in this journey. A longer session can fetch an image again after the browser discards it.

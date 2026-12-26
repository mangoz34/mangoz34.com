"""Compare a static export with an explicit, reviewed local baseline. No web server."""
import argparse
import base64
import os
import sys
import runpy
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

fixtures = runpy.run_path(str(Path(__file__).with_name("mango-ui-browser.py")))
ORIGIN = fixtures["ORIGIN"]
PAGES = {"home": ".home-photography-cover", "photography": ".photo-trigger",
         "journal": ".live-archive", "projects": "#gallery-layout", "about": ".about-portrait"}
WIDTHS = (375, 768, 1440)
THEMES = ("light", "dark", "system")
PHOTOS = [dict(fixtures["FRAMES"][0], id=f"sample-{i}", title="Sample photograph " + str(i),
               takenAt=f"{2026-i//2}-01-01", albumId="Sample", caption="")
          for i in range(5)]
SHOW = dict(id="example", date="2026-01-15", venue="Sample Hall", artist="長いグループ名の表示テスト" * 3)


def capture(browser, root, output, widths, themes, pages):
    # Reuse the same restricted file handler for both builds.
    serve = fixtures["respond"]

    def respond(route):
        url = route.request.url
        if url.startswith(ORIGIN + "/api/"):
            return route.fulfill(json=dict(photos=PHOTOS, photo=PHOTOS[0], albums=[], shows=[SHOW],
                                           canManage=False, routes=[], entries=[]))
        if url.startswith(ORIGIN + "/images/profile/"):
            return route.fulfill(content_type="image/svg+xml", body=(
                '<svg xmlns="http://www.w3.org/2000/svg" width="799" height="800">'
                '<rect width="100%" height="100%" fill="#579"/></svg>'))
        if url.startswith("https://www.instagram.com/"):
            return route.fulfill(content_type="text/html", body="<body>Offline fixture</body>")
        return serve(route, root=root)

    for name in pages:
        errors = []
        page = browser.new_page(reduced_motion="reduce", service_workers="block",
                                color_scheme="dark", timezone_id="America/Los_Angeles", locale="en-US")
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.route("**/*", respond)
        page.clock.set_fixed_time("2026-01-01T12:00:00Z")
        page.set_default_timeout(10000)
        page.set_viewport_size({"width": widths[0], "height": 900})
        page.goto(ORIGIN + ("/" if name == "home" else f"/{name}/"), wait_until="networkidle")
        page.locator(PAGES[name]).first.wait_for()
        page.evaluate("""async () => {
          for (const img of document.images) img.loading = 'eager';
          await Promise.all([...document.images].map(img => img.decode()));
          await document.fonts.ready;
        }""")
        for width in widths:
            page.set_viewport_size({"width": width, "height": 900})
            for theme in themes:
                toggle = page.get_by_role("button", name=theme.title() + " theme", exact=True)
                toggle.press("Enter")
                expect(toggle).to_have_attribute("aria-pressed", "true")
                page.evaluate("""async () => {
                    document.activeElement.blur();
                    scrollTo(0, 0);
                    for(let i=0;i<4;i++) await new Promise(requestAnimationFrame);
                }""")
                path = output / f"{name}-{width}-{theme}.png"
                page.screenshot(path=path, full_page=True, animations="disabled", caret="hide")
                yield path
        if errors:
            raise RuntimeError(f"{name} page errors: {errors}")
        page.close()
        print(name, "captured", flush=True)


def difference(page, reference, current):
    """Use Chromium to compare decoded pixels without adding an image dependency."""
    sources = [base64.b64encode(data).decode() for data in (reference, current)]
    result = page.evaluate("""async sources => {
        const images = await Promise.all(sources.map(async data => {
            const image = new Image();
            image.src = "data:image/png;base64," + data;
            await image.decode();
            return image;
        }));
        const canvas = document.createElement("canvas");
        const w = canvas.width = Math.max(...images.map(i => i.width));
        const h = canvas.height = Math.max(...images.map(i => i.height));
        const ctx = canvas.getContext("2d", {willReadFrequently: true});
        const [expected, actual] = images.map(image => {
            ctx.clearRect(0, 0, w, h);
            ctx.drawImage(image, 0, 0);
            return ctx.getImageData(0, 0, w, h);
        });
        const a = expected.data, b = actual.data;
        let changes = 0;
        for (let i = 0; i < a.length; i += 4) {
            if (a[i] !== b[i] || a[i+1] !== b[i+1] || a[i+2] !== b[i+2] || a[i+3] !== b[i+3]) {
                changes++;
                a[i] = 255; a[i+1] = 0; a[i+2] = 120;
            } else {
                a[i] = a[i+1] = a[i+2] = 160 + a[i] / 3;
            }
            a[i+3] = 255;
        }
        if (!changes && images.every(i => i.width === w && i.height === h)) return null;
        ctx.putImageData(expected, 0, 0);
        return canvas.toDataURL().split(",")[1];
    }""", sources)
    return base64.b64decode(result) if result else None


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=Path("out"), help="Static export to test")
    parser.add_argument("--page", choices=PAGES, help="Limit the run to one page")
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--capture", type=Path, help="New directory for baseline review")
    mode.add_argument("--compare", type=Path, help="Previously reviewed baseline")
    parser.add_argument("--results", type=Path, help="New directory for actual images and diffs")
    args = parser.parse_args()
    if bool(args.compare) != bool(args.results):
        parser.error("Use --compare and --results together")
    root = args.out.resolve()
    if not (root / "index.html").is_file() or (root / "design").exists():
        parser.error("Expected a public export without the Design Lab")
    pages = [args.page] if args.page else PAGES
    if args.compare:
        for name in pages:
            for width in WIDTHS:
                for theme in THEMES:
                    expected = args.compare / f"{name}-{width}-{theme}.png"
                    if not expected.is_file():
                        parser.error(f"Missing baseline {expected}")
    output = args.capture or args.results
    if output.exists() or output.resolve().is_relative_to(root):
        parser.error("Choose a new output directory outside the static export")
    output.mkdir(parents=True)
    failures = total = 0
    with sync_playwright() as pw:
        # Keep text antialiasing reproducible between separate macOS Chrome processes.
        flags = ["--disable-gpu", "--disable-lcd-text", "--font-render-hinting=none"] if sys.platform == "darwin" else []
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=flags)
        print("Chromium", browser.version, flush=True)
        comparer = browser.new_page() if args.compare else None
        for path in capture(browser, root, output, WIDTHS, THEMES, pages):
            total += 1
            if not comparer:
                continue
            previous = (args.compare / path.name).read_bytes()
            current = path.read_bytes()
            if previous == current:
                continue
            diff = difference(comparer, previous, current)
            if diff:
                failures += 1
                path.with_suffix(".diff.png").write_bytes(diff)
                print("Changed", path.name, flush=True)
        browser.close()
    print(f"{total} screenshots in {output}")
    if failures:
        raise SystemExit(f"{failures} visual differences")


if __name__ == "__main__":
    main()

"""Compare two local static exports using deterministic anonymous responses."""
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from sys import argv
from threading import Thread

from playwright.sync_api import expect, sync_playwright


class StaticHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


@contextmanager
def serve(directory):
    if not (Path(directory) / "index.html").is_file():
        raise ValueError(f"Missing static export in {directory}")
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(StaticHandler, directory=directory)) as server:
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            yield f"http://127.0.0.1:{server.server_port}"
        finally:
            server.shutdown()
            thread.join()


def capture(page, url, path):
    page.goto(url + path, wait_until="networkidle")
    if path == "/photography/":
        expect(page.locator(".gallery-empty")).to_be_visible()
        page.locator(".world-canvas").scroll_into_view_if_needed()
        expect(page.locator(".leaflet-container")).to_be_visible()
        expect(page.locator(".leaflet-tile-loaded").first).to_be_visible()
        page.evaluate("window.scrollTo({top: 0, behavior: 'instant'})")
    page.evaluate("document.fonts.ready")
    return page.screenshot(full_page=True, animations="disabled")


def capture_viewer(page, url):
    page.goto(url + "/photography/")
    page.locator(".photo-trigger").first.press("Enter")
    dialog = page.get_by_role("dialog", name="Sample print")
    expect(dialog).to_be_visible()
    page.evaluate("document.fonts.ready")
    page.locator(".lightbox-image").evaluate("image => image.decode()")
    images = {}
    for mode in ("Details", "Photo"):
        if mode == "Photo":
            page.get_by_role("button", name="Photo", exact=True).press("Enter")
            expect(page.locator(".lightbox-caption")).to_have_count(0)
        else:
            expect(page.locator(".lightbox-caption")).to_be_visible()
        # Let the print's ResizeObserver settle before capturing either mode.
        page.evaluate("new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))")
        images[mode.lower()] = dialog.screenshot(animations="disabled")
    return images


def compare(name, baseline, candidate):
    if baseline != candidate:
        differences.append(name)
        Path("diffs").mkdir(exist_ok=True)
        Path(f"diffs/{name}-before.png").write_bytes(baseline)
        Path(f"diffs/{name}-after.png").write_bytes(candidate)
    print(name, "matched" if baseline == candidate else "changed", flush=True)


sample = {
    "title": "Sample print", "alt": "Solid teal rectangle",
    "src": "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%20400%20600'%3E%3Crect%20width='400'%20height='600'%20fill='teal'/%3E%3C/svg%3E",
    "width": 400, "height": 600, "takenAt": "2026-01-01",
    "caption": "A synthetic portrait with a caption that wraps on a narrow display.",
}


with serve(argv[1]) as before, serve(argv[2]) as after, sync_playwright() as pw:
    browser = pw.chromium.launch()
    differences = []
    for width in (375, 768, 1440):
        for theme in ("light", "dark"):
            page = browser.new_page(viewport={"width": width, "height": 900},
                                    color_scheme=theme, reduced_motion="reduce")
            page.route("**/api/**", lambda route: route.fulfill(json={
                "photos": [], "canManage": False, "photo": None,
            }))
            page.route("https://tile.openstreetmap.org/**", lambda route: route.fulfill(
                content_type="image/svg+xml",
                body='<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"/>'))
            for path in ("/", "/coding/", "/photography/", "/about/"):
                baseline = capture(page, before, path)
                candidate = capture(page, after, path)
                name = f"{path.strip('/') or 'home'}-{width}-{theme}"
                compare(name, baseline, candidate)
            page.route("**/api/gallery", lambda route: route.fulfill(json={"photos": [
                {**sample, "id": "one"}, {**sample, "id": "two", "title": "Second print"},
            ]}))
            reference = capture_viewer(page, before)
            result = capture_viewer(page, after)
            for mode in reference:
                compare(f"viewer-{mode}-{width}-{theme}", reference[mode], result[mode])
            page.close()
    browser.close()
    assert not differences, differences

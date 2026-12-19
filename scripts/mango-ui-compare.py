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
                if baseline != candidate:
                    differences.append(name)
                    Path("diffs").mkdir(exist_ok=True)
                    Path(f"diffs/{name}-before.png").write_bytes(baseline)
                    Path(f"diffs/{name}-after.png").write_bytes(candidate)
                print(name, "matched" if baseline == candidate else "changed", flush=True)
            page.close()
    browser.close()
    assert not differences, differences

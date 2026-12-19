"""Measure the local Mango UI lab at native Chromium tab zoom in an isolated profile."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright

from mango_ui_checks import check_albums, check_print


def measure(page):
    page.evaluate("document.fonts.ready")
    return page.locator('[aria-labelledby="metadata-roles"] dd').evaluate_all("""rows =>
        rows.map(row => {
            const sample = row.querySelector('.label-count') || row.querySelector('span:last-child');
            const style = getComputedStyle(sample);
            return [row.previousElementSibling.textContent, style.fontFamily,
                    style.fontSize, style.lineHeight, getComputedStyle(sample.closest(".counted-label") || row.parentElement).alignItems];
        })""")


def check(page, worker):
    page.goto("http://127.0.0.1:3000/design/")
    page.locator("details tbody").wait_for(state="attached")
    page.get_by_role("button", name="Long metadata").click()
    page.get_by_role("button", name="Contact Sheet").click()
    initial = page.evaluate("innerWidth")
    for factor in (1, 2):
        actual = worker.evaluate("""async factor => {
            const [tab] = await chrome.tabs.query({active: true, currentWindow: true});
            await chrome.tabs.setZoom(tab.id, factor);
            return chrome.tabs.getZoom(tab.id);
        }""", factor)
        assert actual == factor
        page.wait_for_function("width => Math.abs(innerWidth - width) <= 1", arg=initial / factor)
        for theme in ("light", "dark"):
            page.emulate_media(color_scheme=theme)
            expect(page.locator("html")).to_have_css("color-scheme", theme)
            rows = measure(page)
            print(f"{factor * 100}% {theme} {page.evaluate('innerWidth')}px", rows, flush=True)
            assert len(rows) == 5
            assert rows[0][1:] == rows[1][1:]
            assert [row[2] for row in rows] == ["12px", "12px", "11px", "12px", "11px" if initial / factor > 650 else "10px"]
            assert all(row[1] == rows[0][1] for row in rows)
            assert [row[3] for row in rows[2:4]] == ["normal", "normal"]
            assert [row[4] for row in rows[2:4]] == ["baseline", "center"]
            check_albums(page)
            photo = page.locator(".photo-trigger").nth(1)
            photo.press("Enter")
            expect(page.locator(".lightbox-settings")).to_contain_text("ISO 1600")
            check_print(page)
            page.keyboard.press("Escape")
            expect(photo).to_be_focused()


with TemporaryDirectory() as directory, sync_playwright() as pw:
    # A temporary extension can call tabs.setZoom without host permissions.
    # Device scale or pinch emulation alone would leave layout width unchanged.
    extension = Path(directory) / "zoom"
    extension.mkdir()
    (extension / "manifest.json").write_text(json.dumps({
        "manifest_version": 3, "name": "Lab zoom", "version": "1.0",
        "background": {"service_worker": "zoom.js"},
    }))
    (extension / "zoom.js").write_text("chrome.runtime.onInstalled.addListener(() => {});")
    context = pw.chromium.launch_persistent_context(
        str(Path(directory) / "profile"), channel="chromium", headless=True, no_viewport=True,
        reduced_motion="reduce", args=["--window-size=960,840",
            f"--disable-extensions-except={extension}", f"--load-extension={extension}"],
    )
    try:
        worker = context.service_workers[0] if context.service_workers else context.wait_for_event("serviceworker")
        check(context.pages[0], worker)
    finally:
        context.close()

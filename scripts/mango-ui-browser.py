"""Optional local browser checks. Start npm run dev first. No live photo access."""
import os

from playwright.sync_api import expect, sync_playwright

BASE = "http://127.0.0.1:3000"


def check_lab(page):
    page.goto(BASE + "/design/")
    # The palette is measured only after hydration.
    page.locator("details tbody").wait_for(state="attached")

    def button(name):
        return page.get_by_role("button", name=name, exact=True)

    button("System theme").press("ArrowRight")
    expect(button("Dark theme")).to_have_attribute("aria-pressed", "true")
    page.reload()
    expect(button("Dark theme")).to_have_attribute("aria-pressed", "true")
    button("System theme").click()
    expect(page.locator("html")).not_to_have_attribute("data-theme", "dark")
    for scheme in ("light", "dark", "light"):
        page.emulate_media(color_scheme=scheme)
        expect(page.locator("html")).to_have_css("color-scheme", scheme)

    overview = page.get_by_role("tab", name="Overview")
    notes = page.get_by_role("tab", name="Keyboard notes")
    usage = page.get_by_role("tab", name="Usage")
    expect(page.get_by_role("tab", name="Unavailable")).to_be_disabled()
    overview.press("ArrowRight")
    expect(notes).to_be_focused()
    expect(overview).to_have_attribute("aria-selected", "true")
    page.keyboard.press("Enter")
    panel = page.get_by_role("tabpanel")
    expect(panel).to_have_count(1)
    expect(panel).to_have_accessible_name("Keyboard notes")
    page.keyboard.press("End")
    expect(usage).to_be_focused()
    page.keyboard.press("Space")
    expect(panel).to_have_accessible_name("Usage")
    page.keyboard.press("Home")
    expect(overview).to_be_focused()
    page.keyboard.press("Tab")
    expect(panel).to_be_focused()
    page.keyboard.press("Shift+Tab")
    expect(usage).to_be_focused()

    photos = page.locator(".photo-trigger")
    for label, count in [("Empty", 0), ("Single", 1), ("Mixed", 3)]:
        button(label).click()
        expect(photos).to_have_count(count)
    page.get_by_role("button", name="Vertical 1").press("Enter")
    expect(photos).to_have_count(1)
    page.get_by_role("button", name="All 3").click()
    expect(photos).to_have_count(3)
    button("Contact Sheet").click()
    expect(page.locator(".photo-grid")).to_have_attribute("data-layout", "contact")
    photos.first.press("Enter")
    dialog = page.get_by_role("dialog")
    expect(dialog).to_have_accessible_name("Horizontal study")
    page.keyboard.press("ArrowRight")
    expect(dialog).to_have_accessible_name("Vertical study")

    # Send a left swipe through Chromium's touch input pipeline.
    session = page.context.new_cdp_session(page)
    box = page.locator(".lightbox-stage").bounding_box()
    for kind, fraction in [("touchStart", .7), ("touchMove", .3), ("touchEnd", None)]:
        points = [] if fraction is None else [
            {"x": box["x"] + box["width"] * fraction, "y": box["y"] + box["height"] / 2}
        ]
        session.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": points})
    expect(dialog).to_have_accessible_name("Wide study")
    page.keyboard.press("Escape")
    expect(dialog).to_be_hidden()
    expect(photos.first).to_be_focused()


def check_retry(page):
    page.route("https://tile.openstreetmap.org/**", lambda route: route.abort())
    page.route("**/api/photo-admin/session", lambda route: route.fulfill(json={"canManage": False}))
    page.route("**/api/gallery", lambda route: route.fulfill(status=503))
    page.goto(BASE + "/photography/")
    retry = page.get_by_role("button", name="Retry gallery")
    expect(retry).to_be_visible()
    page.route("**/api/gallery", lambda route: route.fulfill(json={"photos": []}))
    retry.press("Enter")
    expect(page.locator("h2#gallery")).to_be_focused()
    expect(page.locator(".gallery-empty")).to_be_visible()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
    for width in (375, 768, 1440):
        page = browser.new_page(viewport={"width": width, "height": 900},
                                has_touch=True, reduced_motion="reduce", color_scheme="light")
        check_lab(page)
        check_retry(page)
        page.close()
        print(f"{width}px passed")
    browser.close()

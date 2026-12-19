"""Optional local browser checks. Start npm run dev first. No live photo access."""
import gzip
import json
import os

from playwright.sync_api import expect, sync_playwright

from mango_ui_checks import check_albums, check_print

BASE = "http://127.0.0.1:3000"


def check_indicator(page, variant):
    group = page.locator(f'[data-segments="{variant}"]')
    selected = group.locator('[aria-pressed="true"]')
    expect(selected).to_have_count(1)
    marker = group.locator(".segment-indicator").bounding_box()
    target = selected.bounding_box()
    assert all(abs(marker[key] - target[key]) < 1 for key in target), (variant, marker, target)


def touch_sequence(target, gesture):
    target.evaluate("""async (el, gesture) => {
        const point = (identifier, clientX, clientY) =>
            new Touch({identifier, target: el, clientX, clientY});
        const start = point(1, 180, 210);
        const other = point(2, 210, 210);
        function send(type, touches, changedTouches) {
            el.dispatchEvent(new TouchEvent(type, {bubbles: true, touches, changedTouches}));
        }
        send('touchstart', [start], [start]);
        if (gesture === 'second') {
            send('touchstart', [start, other], [other]);
            send('touchend', [start], [other]);
        }
        if (gesture === 'cancel') send('touchcancel', [], [start]);
        const x = gesture === 'short' ? 133 : gesture === 'threshold' ? 132 : 100;
        const y = gesture === 'vertical' ? 70 : gesture === 'diagonal' ? 130 : 210;
        send('touchend', [], [point(gesture === 'mismatch' ? 2 : 1, x, y)]);
        await new Promise(requestAnimationFrame);
    }""", gesture)


def check_viewer_input(dialog):
    close = dialog.get_by_role("button", name="Close photograph viewer")
    expect(close).to_be_focused()
    for key in ("Shift+ArrowRight", "Control+ArrowLeft", "Meta+ArrowRight"):
        close.press(key)
        expect(dialog).to_have_accessible_name("Horizontal study")

    details = dialog.get_by_role("button", name="Details", exact=True)
    photo = dialog.get_by_role("button", name="Photo", exact=True)
    details.press("ArrowRight")
    expect(photo).to_be_focused()
    expect(photo).to_have_attribute("aria-pressed", "true")
    expect(dialog).to_have_accessible_name("Horizontal study")
    photo.press("ArrowLeft")
    expect(details).to_be_focused()
    expect(details).to_have_attribute("aria-pressed", "true")
    expect(dialog).to_have_accessible_name("Horizontal study")

    # Reproduce exact distances and cancelled sequences independently of
    # Chromium's scroll heuristics. The CDP swipe below checks native input.
    image = dialog.locator(".lightbox-image")
    for gesture in ("short", "vertical", "diagonal", "cancel", "second", "mismatch"):
        touch_sequence(image, gesture)
        expect(dialog).to_have_accessible_name("Horizontal study")
    touch_sequence(image, "threshold")
    expect(dialog).to_have_accessible_name("Vertical study")
    close.press("ArrowLeft")
    expect(dialog).to_have_accessible_name("Horizontal study")
    close.press("ArrowLeft")
    expect(dialog).to_have_accessible_name("Wide study")
    close.press("ArrowRight")
    expect(dialog).to_have_accessible_name("Horizontal study")


def check_caption_navigation(page, dialog, opener):
    original = page.viewport_size
    page.set_viewport_size({"width": 320, "height": 320})
    opener.press("Enter")
    counter = dialog.locator(".lightbox-counter")
    expect(counter).to_have_text("01 / 03")
    caption = dialog.locator("figcaption")
    expect(caption).to_be_visible()
    assert caption.evaluate("el => el.scrollHeight > el.clientHeight")
    caption.focus()
    expect(caption).to_be_focused()

    # Use the real focus for both key presses. Locator.press would refocus.
    close = dialog.get_by_role("button", name="Close photograph viewer")
    for expected in ("02 / 03", "03 / 03"):
        page.keyboard.press("ArrowRight")
        expect(counter).to_have_text(expected)
        expect(close).to_be_focused()
    expect(dialog).to_have_accessible_description("Photograph 3 of 3")

    previous = dialog.get_by_role("button", name="Previous photograph")
    previous.focus()
    page.keyboard.press("ArrowLeft")
    expect(counter).to_have_text("02 / 03")
    expect(previous).to_be_focused()
    page.keyboard.press("Escape")
    expect(opener).to_be_focused()
    page.set_viewport_size(original)


def check_lab(page):
    page.goto(BASE + "/design/")
    # The palette is measured only after hydration.
    page.locator("details tbody").wait_for(state="attached")

    def button(name):
        return page.get_by_role("button", name=name, exact=True)

    button("System theme").press("ArrowRight")
    expect(button("Dark theme")).to_have_attribute("aria-pressed", "true")
    check_indicator(page, "theme")
    page.reload()
    expect(button("Dark theme")).to_have_attribute("aria-pressed", "true")
    button("System theme").click()
    expect(page.locator("html")).not_to_have_attribute("data-theme", "dark")
    check_indicator(page, "theme")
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
    check_indicator(page, "surface")
    button("Masonry").drag_to(button("Contact Sheet"))
    expect(button("Contact Sheet")).to_have_attribute("aria-pressed", "true")
    check_indicator(page, "surface")
    expect(page.locator(".photo-grid")).to_have_attribute("data-layout", "contact")
    photos.first.press("Enter")
    dialog = page.get_by_role("dialog")
    expect(dialog).to_have_accessible_name("Horizontal study")
    expect(dialog).to_have_accessible_description("Photograph 1 of 3")
    position = dialog.get_by_role("status")
    expect(position).to_have_text("Photograph 1 of 3")
    check_viewer_input(dialog)
    page.keyboard.press("ArrowRight")
    expect(dialog).to_have_accessible_name("Vertical study")

    expect(position).to_have_text("Photograph 2 of 3")

    # Send a left swipe through Chromium's touch input pipeline.
    session = page.context.new_cdp_session(page)
    box = page.locator(".lightbox-stage").bounding_box()
    for kind, fraction in [("touchStart", .7), ("touchMove", .3), ("touchEnd", None)]:
        points = [] if fraction is None else [
            {"x": box["x"] + box["width"] * fraction, "y": box["y"] + box["height"] / 2}
        ]
        session.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": points})
    expect(dialog).to_have_accessible_name("Wide study")
    expect(dialog).to_have_accessible_description("Photograph 3 of 3")
    session.detach()
    page.keyboard.press("Escape")
    expect(dialog).to_be_hidden()
    expect(photos.first).to_be_focused()

    button("Long metadata").click()
    expect(page.locator(".photo-title")).to_have_count(3)
    check_albums(page)
    check_caption_navigation(page, dialog, photos.first)
    photos.nth(1).click()
    expect(page.locator(".lightbox-settings")).to_contain_text("ISO 1600")
    caption = dialog.locator(".lightbox-caption")
    caption.locator("strong").first.click()
    touch_sequence(caption, "threshold")
    expect(dialog).to_be_visible()
    expect(dialog.locator(".lightbox-counter")).to_have_text("02 / 03")
    check_indicator(page, "overlay")
    button("Photo").click()
    check_indicator(page, "overlay")
    expect(page.locator(".lightbox-caption")).to_have_count(0)
    button("Details").click()
    original = page.viewport_size
    for size in (original, {"width": 844, "height": 390}, {"width": 320, "height": 450}):
        page.set_viewport_size(size)
        check_print(page)
    page.set_viewport_size(original)
    page.keyboard.press("Escape")
    expect(button("Contact Sheet")).to_have_attribute("aria-pressed", "true")
    button("Single").click()
    photos.first.press("Enter")
    expect(dialog).to_have_accessible_name("Horizontal study")
    expect(dialog.get_by_role("status")).to_have_count(0)
    expect(dialog).to_have_accessible_description("")
    expect(dialog.get_by_role("button", name="Previous photograph")).to_have_count(0)
    expect(dialog.get_by_role("button", name="Next photograph")).to_have_count(0)
    page.keyboard.press("ArrowLeft")
    expect(dialog).to_have_accessible_name("Horizontal study")
    dialog.get_by_role("button", name="Close photograph viewer").click()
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


def check_city_filter(page):
    # Isolate city resolution and tile loading from external services.
    city = "NorthBankOfTheRiverWithAnUninterruptedName"
    index = {"countries": {"XX": "Example"}, "regions": {},
             "cities": [[42, city, "XX", "", 0, 0, []]]}
    page.route("**/photo-cities.gz", lambda route: route.fulfill(
        body=gzip.compress(json.dumps(index).encode()), content_type="application/gzip"))
    page.route("https://tile.openstreetmap.org/**", lambda route: route.abort())
    page.route("**/api/photo-admin/session", lambda route: route.fulfill(json={"canManage": False}))
    photos = []
    for i in range(24):
        width, height = [(900, 600), (600, 900), (800, 800)][i % 3]
        photos.append({
            "alt": "Synthetic sample", "id": str(i), "title": f"Sample {i + 1}",
            "width": width, "height": height, "location": city if i == 0 else "",
            "albumId": "試作" if i < 12 else "Studies",
            "src": f"data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%20{width}%20{height}'/%3E",
        })
    page.route("**/api/gallery", lambda route: route.fulfill(json={"photos": photos}))
    page.goto(BASE + "/photography/")
    heading = page.locator("h2#gallery")
    count = page.locator(".gallery-heading-actions .date")
    button = page.get_by_role("button", name=f"{city}, XX 1", exact=True)
    expect(button).to_be_visible()
    expect(count).to_have_text("24 frames")
    for scheme in ("dark", "light"):
        page.emulate_media(color_scheme=scheme)
        expect(page.locator("html")).to_have_css("color-scheme", scheme)
        expect(button).to_have_attribute("aria-pressed", "false")
        assert button.evaluate("""button =>
            button.scrollWidth <= button.clientWidth &&
            button.getBoundingClientRect().right <= button.parentElement.getBoundingClientRect().right + 1
        """)
        album = page.get_by_role("button", name="Studies 12", exact=True)
        album.press("Enter")
        triggers = page.locator(".photo-trigger")
        expect(triggers).to_have_count(12)
        for layout in ("Contact Sheet", "Masonry"):
            page.get_by_role("button", name=layout, exact=True).press("Enter")
            expect(album).to_have_attribute("aria-pressed", "true")
            expect(triggers).to_have_count(12)
            expect(triggers.first).to_have_accessible_name("View photograph: Sample 13")
            triggers.first.press("Enter")
            dialog = page.get_by_role("dialog")
            expect(dialog).to_have_accessible_name("Sample 13")
            page.keyboard.press("ArrowRight")
            expect(dialog).to_have_accessible_name("Sample 14")
            expect(dialog).to_have_accessible_description("Photograph 2 of 12")
            page.keyboard.press("Escape")
            expect(triggers.first).to_be_focused()
        button.press("Enter")
        expect(button).to_have_attribute("aria-pressed", "true")
        expect(heading).to_be_focused()
        expect(count).to_have_text("1 frame")
        expect(triggers).to_have_count(1)
        expect(album).to_have_count(0)
        expect(page.get_by_role("button", name="試作 1", exact=True)).to_be_visible()
        clear = page.get_by_role("button", name="Clear location filter")
        expect(clear).to_contain_text(city)
        assert clear.evaluate("el => el.scrollWidth <= el.clientWidth")
        clear.press("Space")
        expect(heading).to_be_focused()
        expect(count).to_have_text("24 frames")
        expect(triggers).to_have_count(24)
        expect(page.get_by_role("button", name="試作 12", exact=True)).to_be_visible()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
    for width in (375, 768, 1440):
        page = browser.new_page(viewport={"width": width, "height": 900},
                                has_touch=True, reduced_motion="reduce", color_scheme="light")
        check_lab(page)
        check_retry(page)
        check_city_filter(page)
        page.close()
        print(f"{width}px passed")
    browser.close()

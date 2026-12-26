"""Test the real static export in Chromium with all requests intercepted, no server."""
import argparse
import os
import sys
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

OUT = Path("out").resolve()
ORIGIN = "https://mango.test"
ALBUM = "0123456789abcdef01234567"
IMAGE = ("data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20"
         "viewBox='0%200%20400%20600'%3E%3Crect%20width='400'%20height='600'"
         "%20fill='teal'/%3E%3C/svg%3E")
FRAMES = [
    dict(id=f"fixture-{i}", title=f"Frame {i}", alt="Test rectangle",
         width=400, height=600, src=IMAGE, caption="Long print caption. " * 55,
         albumId="VeryLongUnbrokenName" * 4 if i < 3 else "Other")
    for i in range(1, 4)
]


def respond(route, *, root=OUT):
    url = urlsplit(route.request.url)
    if url.netloc != "mango.test":
        return route.abort()
    if url.path.startswith("/api/"):
        return route.fulfill(json={"photos": FRAMES, "albums": [], "shows": [], "trips": [],
                                   "canManage": False, "name": "Sample album"})
    path = (root / url.path.lstrip("/")).resolve()
    if path.is_dir():
        path = path / "index.html"
    if root not in path.parents or not path.is_file():
        return route.fulfill(status=404, body="")
    route.fulfill(path=path)


def button(page, name):
    return page.get_by_role("button", name=name, exact=True)


def check_indicator(page, variant):
    group = page.locator(f'[data-segments="{variant}"]')
    marker = group.locator(".segment-indicator").bounding_box()
    selected = group.locator('[aria-pressed="true"]').bounding_box()
    assert marker and selected and all(abs(marker[k] - selected[k]) < 1 for k in marker), (
        variant, marker, selected)


def check_rtl_drag(page):
    switch = page.locator('[data-segments="surface"]')
    switch.evaluate("el => el.dir = 'rtl'")
    masonry = button(page, "Masonry")
    contact = button(page, "Contact Sheet")
    check_indicator(page, "surface")
    for start, end in [(masonry, contact), (contact, masonry)]:
        start.scroll_into_view_if_needed()
        first, second = start.bounding_box(), end.bounding_box()
        y = first["y"] + first["height"] / 2
        page.mouse.move(first["x"] + first["width"] / 2, y)
        page.mouse.down()
        page.mouse.move(second["x"] + second["width"] / 2, y, steps=5)
        page.mouse.up()
        expect(end).to_have_attribute("aria-pressed", "true")
        check_indicator(page, "surface")
    switch.evaluate("el => el.removeAttribute('dir')")


def swipe(target):
    target.evaluate("""async el => {
        for (const [type, clientX] of [['touchstart',180], ['touchend',100]]) {
            const point = new Touch({identifier: 1, target: el, clientX, clientY: 100});
            el.dispatchEvent(new TouchEvent(type, {bubbles:true, changedTouches:[point],
                touches:type === 'touchstart' ? [point] : []}));
        }
        await new Promise(requestAnimationFrame);
    }""")


def check_gallery(page, width):
    page.set_viewport_size({"width": width, "height": 720})
    page.goto(ORIGIN + "/photography/")
    expect(page.locator(".photo-trigger")).to_have_count(3)
    page.evaluate("document.fonts.ready")
    for theme in ("Light", "Dark", "System"):
        toggle = button(page, theme + " theme")
        toggle.press("Enter")
        expect(toggle).to_have_attribute("aria-pressed", "true")
        check_indicator(page, "theme")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    button(page, "Dark theme").press("Enter")
    page.reload()
    expect(button(page, "Dark theme")).to_have_attribute("aria-pressed", "true")
    button(page, "System theme").press("Enter")
    check_rtl_drag(page)
    button(page, "Masonry").press("ArrowRight")
    expect(button(page, "Contact Sheet")).to_have_attribute("aria-pressed", "true")
    check_indicator(page, "surface")
    page.locator(".album-tab").nth(1).press("Space")
    expect(page.locator(".photo-trigger")).to_have_count(2)
    opener = page.locator(".photo-trigger").first
    opener.press("Enter")
    dialog = page.get_by_role("dialog")
    expect(dialog).to_have_accessible_description("Photograph 1 of 2")
    button(page, "Details").press("ArrowRight")
    expect(button(page, "Photo")).to_be_focused()
    check_indicator(page, "overlay")
    button(page, "Photo").press("ArrowLeft")
    caption = dialog.locator("figcaption")
    expect(caption).to_be_visible()
    for target in (caption, button(page, "Next photograph")):
        swipe(target)
        expect(dialog).to_have_accessible_name("Frame 1")
    assert caption.evaluate("el => el.scrollHeight > el.clientHeight")
    caption.focus()
    expect(caption).to_be_focused()
    page.keyboard.press("ArrowRight")
    expect(dialog).to_have_accessible_name("Frame 2")
    expect(button(page, "Close photograph viewer")).to_be_focused()
    swipe(dialog.locator(".lightbox-image"))
    expect(dialog).to_have_accessible_name("Frame 1")
    page.keyboard.press("Escape")
    expect(opener).to_be_focused()
    expect(button(page, "Contact Sheet")).to_have_attribute("aria-pressed", "true")


def check_retry(page, path, endpoint, label, target, data, move_away=False):
    calls = []
    pending = []

    def delay(route):
        calls.append(route.request.url)
        if len(calls) == 1:
            route.fulfill(status=500, body="")
        else:
            pending.append(route)

    page.route(ORIGIN + endpoint, delay)
    page.goto(ORIGIN + path)
    retry = button(page, label)
    for success in (False, True):
        with page.expect_request(ORIGIN + endpoint):
            retry.press("Enter")
        expect(retry).to_be_focused()
        expect(retry).to_have_attribute("aria-disabled", "true")
        page.keyboard.press("Enter")
        if success and move_away:
            button(page, "System theme").focus()
        assert len(pending) == 1
        if success:
            pending.pop().fulfill(json=data)
            expect(retry).to_have_count(0)
            expect(button(page, "System theme") if move_away else page.locator(target)).to_be_focused()
        else:
            pending.pop().fulfill(status=500, body="")
            expect(retry).to_be_enabled()
            expect(retry).to_be_focused()
    assert len(calls) == 3
    page.unroute(ORIGIN + endpoint, delay)


def check_gallery_breakpoints(page):
    photos = [dict(f, takenAt=date, title="Long title " * 9) for f, date in
              zip(FRAMES, ("2026-05-12", "2025-05-11", None))]
    page.route(ORIGIN + "/api/gallery", lambda route: route.fulfill(json={"photos": photos}))
    page.goto(ORIGIN + "/photography/")
    grid = page.locator(".photo-grid")
    expect(page.locator(".photo-trigger")).to_have_count(3)
    for width in (419, 420, 421, 649, 650, 651, 799, 800, 801):
        page.set_viewport_size({"width": width, "height": 812})
        button(page, "Masonry").press("Enter")
        columns = grid.evaluate("el => getComputedStyle(el).getPropertyValue('--columns')")
        assert int(columns) == (1 if width <= 420 else 2 if width <= 800 else 3)
        button(page, "Contact Sheet").press("Enter")
        expect(page.locator(".sheet-year")).to_have_count(3)
        years = page.locator(".sheet-year").all_text_contents()
        assert all(s.startswith(year) for s, year in zip(years, ("2026", "2025", "Undated")))
        tracks = grid.evaluate("el => getComputedStyle(el).gridTemplateColumns.split(' ').length")
        assert tracks == (3 if width <= 650 else 5)
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.unroute(ORIGIN + "/api/gallery")


def check_field(field):
    assert field.evaluate("""el => {
        const bounds = el.getBoundingClientRect();
        return bounds.left >= 0 && bounds.right <= innerWidth && bounds.height >= 40 &&
               getComputedStyle(el).outlineStyle !== 'none' &&
               document.documentElement.scrollWidth <= innerWidth;
    }""")


def check_photo_filters(page):
    frames = [dict(FRAMES[0], id=str(i), title=f"Frame {i}", takenAt="2025-01-01",
                   exif={"camera": "A", "lens": "Prime"}) for i in range(2)]
    frames += [dict(FRAMES[1], takenAt="2024-02-01", exif={"camera": "B", "lens": "Zoom"}), FRAMES[2]]
    page.route(ORIGIN + "/api/gallery", lambda route: route.fulfill(json={"photos": frames}))
    page.goto(ORIGIN + "/photography/")
    fields = page.locator(".photo-filters")
    for label, value in (("Year", "=2025"), ("Camera", "=A"), ("Lens", "=Prime")):
        fields.get_by_label(label).select_option(value)
    expect(page.locator(".photo-trigger")).to_have_count(2)
    button(page, "Shuffle").click()
    for _ in range(4):
        expect(page.locator("dialog[open]")).to_be_visible()
        assert "?photo=0" in page.url or "?photo=1" in page.url
        page.keyboard.press("ArrowRight")
    page.keyboard.press("Escape")
    fields.get_by_label("Lens").select_option("=Zoom")
    expect(fields).to_contain_text("No matches")
    button(page, "Clear filters").click()
    expect(page.locator(".photo-trigger")).to_have_count(4)
    fields.get_by_label("Camera").select_option("=")
    expect(page.locator(".photo-trigger")).to_have_count(1)
    page.unroute(ORIGIN + "/api/gallery")


def check_adjacent(page, save_data):
    page.add_init_script("Object.defineProperty(navigator, 'connection', {value:{saveData:" +
                         str(save_data).lower() + "}})")
    frames = [dict(id=str(i), src=f"/photo-media/{i}/display", thumbnailSrc=IMAGE,
                   width=400, height=600, alt="Frame", exif=dict(camera="B" if i % 2 else "A"))
              for i in range(8)]
    requests = []

    def display(route):
        requests.append(route.request.url.split("/")[-2])
        route.fulfill(content_type="image/svg+xml",
                      body='<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600"/>')

    page.route(ORIGIN + "/api/gallery", lambda route: route.fulfill(json=dict(photos=frames)))
    page.route(ORIGIN + "/photo-media/**", display)
    page.goto(ORIGIN + "/photography/")
    page.locator(".photo-filters").get_by_label("Camera").select_option("=A")
    page.locator(".photo-trigger").first.click()
    expect(page.locator(".lightbox-image")).to_be_visible()
    page.wait_for_load_state("networkidle")
    assert sorted(requests) == (["0"] if save_data else ["0", "2", "6"]), requests
    page.keyboard.press("Escape")


def wait_image_loaded(page, expected_src):
    state = page.wait_for_function(
        """(expectedSrc) => {
            const dialog = document.querySelector('dialog[open]');
            if (!dialog) return false;
            const err = dialog.querySelector('.lightbox-error');
            if (err && !dialog.querySelector('.lightbox-image[hidden]')) return { error: true };
            const img = dialog.querySelector('.lightbox-image');
            if (!img || img.hidden) return false;
            const src = img.getAttribute('src') || '';
            if (!src.endsWith(expectedSrc)) return false;
            if (!img.complete) return false;
            return { error: false, naturalWidth: img.naturalWidth, src };
        }""",
        arg=expected_src,
        timeout=5000,
    ).json_value()
    assert not state["error"], f"Image {expected_src} failed instead of loading: {state}"
    assert state["naturalWidth"] > 0, f"Image {expected_src} decoded with naturalWidth=0: {state}"


def check_full_photo_retry(page):
    frames = [
        dict(id=f"retry-{i}", title=f"Retry {i}", alt=f"Retry frame {i}",
             width=400, height=600, src=f"/photo-media/{i}/display", thumbnailSrc=IMAGE)
        for i in range(5)
    ]
    good_svg = '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600"><rect width="400" height="600" fill="teal"/></svg>'
    mode = {"0": "corrupt", "1": "corrupt", "2": "corrupt", "3": "good", "4": "corrupt"}
    requests = []
    pending = []

    def display(route):
        photo_id = route.request.url.split("/")[-2]
        requests.append(photo_id)
        action = mode.get(photo_id, "good")
        if action == "hold":
            pending.append(route)
        elif action == "corrupt":
            route.fulfill(status=200, content_type="image/jpeg",
                          headers={"Cache-Control": "no-store"}, body=b"corrupt-image-bytes")
        else:
            route.fulfill(status=200, content_type="image/svg+xml",
                          headers={"Cache-Control": "no-store"}, body=good_svg)

    page.route(ORIGIN + "/api/gallery", lambda route: route.fulfill(json=dict(photos=frames)))
    page.route(ORIGIN + "/photo-media/**", display)
    page.goto(ORIGIN + "/photography/")
    triggers = page.locator(".photo-trigger")
    expect(triggers).to_have_count(5)

    # Scenario 1: Corrupt image -> Enter -> pause -> Enter again -> fail
    opener0 = triggers.nth(0)
    opener0.press("Enter")
    dialog = page.get_by_role("dialog")
    close_btn = button(page, "Close photograph viewer")
    retry = button(page, "Try again")
    expect(retry).to_be_visible()
    expect(close_btn).to_be_focused()
    assert requests == ["0"], f"Unexpected requests before retry: {requests}"
    initial_url = page.url
    initial_history = page.evaluate("history.length")

    mode["0"] = "hold"
    retry.focus()
    with page.expect_request(ORIGIN + "/photo-media/0/display"):
        retry.press("Enter")
    expect(retry).to_be_focused()
    expect(retry).to_have_attribute("aria-disabled", "true")
    expect(dialog.locator(".lightbox-error [role='status']")).to_contain_text("Loading")
    # Retrying hidden image must not take layout space (display: none overrides display: block).
    hidden_box = dialog.locator(".lightbox-image").evaluate(
        "el => ({ hidden: el.hidden, display: getComputedStyle(el).display, height: el.getBoundingClientRect().height, width: el.getBoundingClientRect().width })"
    )
    assert hidden_box == {"hidden": True, "display": "none", "height": 0, "width": 0}, hidden_box
    page.keyboard.press("Enter")
    assert len(pending) == 1, f"Duplicate Enter triggered extra request: {len(pending)}"
    assert requests == ["0", "0"], f"Adjacent preload or duplicate request while retrying: {requests}"

    pending.pop().fulfill(status=200, content_type="image/jpeg",
                          headers={"Cache-Control": "no-store"}, body=b"corrupt-image-bytes")
    expect(retry).to_be_visible()
    expect(retry).to_be_focused()
    expect(retry).to_be_enabled()
    assert retry.get_attribute("aria-disabled") != "true"
    expect(dialog.locator(".lightbox-error [role='status']")).to_contain_text("Couldn’t load")

    # Scenario 2: Retry succeeds -> naturalWidth > 0, error gone, focus returns to Close, URL/history unchanged, Escape to opener
    with page.expect_request(ORIGIN + "/photo-media/0/display"):
        retry.press("Enter")
    expect(retry).to_be_focused()
    expect(retry).to_have_attribute("aria-disabled", "true")
    pending.pop().fulfill(status=200, content_type="image/svg+xml",
                          headers={"Cache-Control": "no-store"}, body=good_svg)
    expect(retry).to_have_count(0)
    wait_image_loaded(page, "/photo-media/0/display")
    expect(close_btn).to_be_focused()
    assert page.url == initial_url
    assert page.evaluate("history.length") == initial_history
    def close_and_wait(opener):
        page.keyboard.press("Escape")
        expect(page.locator("dialog[open]")).to_have_count(0)
        expect(page).to_have_url(ORIGIN + "/photography/")
        page.evaluate("() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))")
        expect(opener).to_be_focused()

    close_and_wait(opener0)

    # Scenario 3: Move focus to another control while waiting -> success preserves user's new focus
    opener1 = triggers.nth(1)
    opener1.press("Enter")
    expect(dialog).to_have_accessible_name("Retry 1")
    expect(retry).to_be_visible()
    mode["1"] = "hold"
    retry.focus()
    with page.expect_request(ORIGIN + "/photo-media/1/display"):
        retry.press("Enter")
    next_btn = button(page, "Next photograph")
    next_btn.focus()
    expect(next_btn).to_be_focused()
    pending.pop().fulfill(status=200, content_type="image/svg+xml",
                          headers={"Cache-Control": "no-store"}, body=good_svg)
    expect(retry).to_have_count(0)
    wait_image_loaded(page, "/photo-media/1/display")
    expect(next_btn).to_be_focused()
    close_and_wait(opener1)

    # Scenario 4a: Switch photo while waiting -> stale request completes without disrupting new photo or focus
    opener2 = triggers.nth(2)
    opener2.press("Enter")
    expect(dialog).to_have_accessible_name("Retry 2")
    expect(retry).to_be_visible()
    mode["2"] = "hold"
    retry.focus()
    with page.expect_request(ORIGIN + "/photo-media/2/display"):
        retry.press("Enter")
    stale_route = pending.pop()
    next_btn.click()
    expect(dialog).to_have_accessible_name("Retry 3")
    wait_image_loaded(page, "/photo-media/3/display")
    assert "?photo=retry-3" in page.url
    copy_btn = button(page, "Copy link")
    copy_btn.focus()
    expect(copy_btn).to_be_focused()
    stale_route.fulfill(status=200, content_type="image/svg+xml",
                        headers={"Cache-Control": "no-store"}, body=good_svg)
    expect(dialog).to_have_accessible_name("Retry 3")
    expect(dialog.locator(".lightbox-error")).to_have_count(0)
    expect(copy_btn).to_be_focused()
    assert "?photo=retry-3" in page.url
    close_and_wait(opener2)

    # Scenario 4b: Close lightbox while waiting -> stale request aborts/settles without reopening or stealing focus
    opener4 = triggers.nth(4)
    opener4.press("Enter")
    expect(dialog).to_have_accessible_name("Retry 4")
    expect(retry).to_be_visible()
    mode["4"] = "hold"
    retry.focus()
    with page.expect_request(ORIGIN + "/photo-media/4/display"):
        retry.press("Enter")
    stale_route = pending.pop()
    close_and_wait(opener4)
    stale_route.abort()
    expect(page.locator("dialog[open]")).to_have_count(0)
    expect(opener4).to_be_focused()
    assert "?photo=" not in page.url

    page.unroute(ORIGIN + "/photo-media/**", display)
    page.unroute(ORIGIN + "/api/gallery")


def check_airport(page):
    endpoint = ORIGIN + "/api/flights?view=log"
    city = "Synthetic long city name " * 6
    origin = dict(id="AAA", city=city, label="AAA", lat=10, lon=10)
    dest = dict(id="BBB", city="Sample", label="BBB", lat=20, lon=20)
    data = {"routes": [{"from": origin, "to": dest}], "entries": [{"route": 0}]}
    page.route(endpoint, lambda route: route.fulfill(json=data))
    page.goto(ORIGIN + "/journal/")
    field = page.get_by_label("Filter flights by airport")
    # macOS opens a native picker on ArrowDown. Keyboard typeahead commits directly.
    field.press("a" if sys.platform == "darwin" else "ArrowDown")
    expect(field).to_have_value("AAA")
    check_field(field)
    assert "airport=AAA" in page.url
    if sys.platform == "darwin":
        field.select_option("")
    else:
        field.press("Home")
    expect(field).to_have_value("")
    page.unroute(endpoint)


def check_copy(page):
    # Real controls, isolated clipboard. Complete the pending write after switching frames.
    page.add_init_script("""Object.defineProperty(navigator, "clipboard", {value: {
      writeText: text => {
        window.copies.push(text);
        return new Promise((resolve, reject) => {window.finish = ok => ok ? resolve() : reject()});
      }
    }}); window.copies = []""")
    album = ORIGIN + "/album/?collection=oshikatsu&id=" + ALBUM
    page.goto(album)
    trigger = button(page, "Copy album link")
    trigger.press("Enter")
    expect(trigger).to_have_attribute("aria-disabled", "true")
    page.keyboard.press("Enter")
    assert page.evaluate("copies") == [album]
    page.evaluate("finish(false)")
    field = page.get_by_label("Album link", exact=True)
    expect(field).to_be_focused()
    expect(field).to_have_value(album)
    check_field(field)
    assert field.evaluate("el => el.selectionEnd - el.selectionStart === el.value.length")
    trigger.press("Enter")
    page.evaluate("finish(true)")
    expect(page.get_by_text("Copied", exact=True)).to_have_count(1)
    expect(field).to_have_count(0)
    page.locator(".photo-trigger").first.press("Enter")
    copy = button(page, "Copy link")
    copy.press("Enter")
    expect(copy).to_have_attribute("aria-disabled", "true")
    page.keyboard.press("ArrowRight")
    expect(page.get_by_role("dialog")).to_have_accessible_name("Frame 2")
    page.evaluate("finish(false)")
    photo_field = page.get_by_label("Photo link", exact=True)
    expect(photo_field).to_have_count(0)
    copy.press("Enter")
    page.evaluate("finish(false)")
    expect(photo_field).to_have_value(album + "&photo=fixture-2")
    expect(photo_field).to_be_focused()
    check_field(photo_field)
    page.keyboard.press("ArrowLeft")
    expect(page.get_by_role("dialog")).to_have_accessible_name("Frame 2")
    page.keyboard.press("Escape")
    expect(page.locator(".photo-trigger").first).to_be_focused()


def check_city_share(page, browser, errors):
    page.route(ORIGIN + "/api/gallery", lambda route: route.fulfill(
        json={"photos": [dict(f, location="Tokyo, JP") for f in FRAMES]}))
    page.goto(ORIGIN + "/photography/")
    page.locator(".map-index button").first.press("Enter")
    expect(button(page, "Clear location filter")).to_be_visible()
    button(page, "Masonry").press("ArrowRight")
    page.locator(".album-tab").nth(1).press("Space")
    opener = page.locator(".photo-trigger").first
    opener.focus()
    scroll = page.evaluate("scrollY")
    opener.press("Enter")
    button(page, "Copy link").press("Enter")
    url = ORIGIN + "/photography/?photo=fixture-1"
    assert page.evaluate("copies") == [url]
    page.evaluate("finish(true)")
    expect(page.locator(".photo-share [role=status]")).to_have_text("Copied")
    page.go_back()
    expect(opener).to_be_focused()
    expect(page.locator(".photo-trigger")).to_have_count(2)
    expect(button(page, "Contact Sheet")).to_have_attribute("aria-pressed", "true")
    assert "place=1850147" in page.url
    assert abs(page.evaluate("scrollY") - scroll) < 2
    fresh = fixture_page(browser, errors)
    fresh.goto(url)
    expect(fresh.get_by_role("dialog")).to_have_accessible_name("Frame 1")
    expect(fresh.get_by_role("dialog")).to_have_accessible_description("Photograph 1 of 3")
    fresh.close()


def check_journal(page):
    page.set_viewport_size({"width": 375, "height": 812})
    a = dict(id="AAA", city="Sample", label="AAA", lat=0, lon=179)
    b = dict(id="BBB", city="Other", label="BBB", lat=0, lon=-179)
    c = dict(id="CCC", city="Visit", label="CCC", lat=5, lon=160)
    flights = dict(routes=[dict({"from": a}, to=b), {"from": c}],
                   entries=[dict(route=0, carrier="ZZ", aircraft="A320"), dict(route=0), dict(route=1)])
    page.route(ORIGIN + "/api/flights?view=log", lambda route: route.fulfill(json=flights))
    artist = "長いグループ名の表示テスト" * 5
    shows = [dict(id="a", artist=artist, date="2026-01-05", venue="Hall", album=ALBUM, count=2),
             dict(id="b", artist="Other", date="2025-03-01", venue="Stage"),
             dict(id="c", artist=artist, date="2025-01-05", venue="Studio",
                  instagram="https://www.instagram.com/p/Sample/")]
    page.route(ORIGIN + "/api/shows", lambda route: route.fulfill(json=dict(shows=shows)))
    for path in ("/journal/#oshikatsu", "/oshikatsu/"):
        page.goto(ORIGIN + path)
        if path.startswith("/journal"):
            stats = page.get_by_role("status", name="Flight statistics")
            for label in ("445 km", "3 airports", "1 visit", "1 carrier", "1 aircraft model"):
                expect(stats).to_contain_text(label)
            airport = page.get_by_label("Filter flights by airport")
            airport.select_option("CCC")
            expect(stats).to_have_text("1 airport1 visit")
            expect(page.get_by_text("0 flights", exact=True)).to_be_visible()
            airport.select_option("")
        archive = page.locator(".live-archive")
        rows = archive.locator("li")
        expect(rows).to_have_count(3)
        acts = page.get_by_label("Filter shows by artist")
        years = page.get_by_label("Filter shows by year")
        years.press("2" if sys.platform == "darwin" else "ArrowDown")
        expect(years).to_have_value("2026")
        acts.select_option("Other")
        expect(archive.get_by_role("status")).to_have_text("No matches")
        expect(archive.locator(".live-archive-empty")).to_be_visible()
        button(page, "Reset filters").click()
        expect(rows).to_have_count(3)
        search = page.get_by_label("Search shows")
        search.fill("  STUDIO  ")
        expect(rows).to_have_count(1)
        expect(archive.get_by_role("status")).to_have_text("1 show")
        button(page, "Reset filters").click()
        expect(search).to_have_value("")
        expect(rows).to_have_count(3)
        years.select_option("2025")
        acts.select_option("Other")
        expect(rows).to_have_count(1)
        expect(rows.locator("a")).to_have_count(0)
        acts.select_option(artist)
        expect(rows.locator("a")).to_have_attribute("href", shows[2]["instagram"])
        years.select_option("2026")
        expect(rows.locator("a")).to_have_attribute("href", "/album/?collection=oshikatsu&id=" + ALBUM)
        for width in (375, 768, 1440):
            page.set_viewport_size({"width": width, "height": 812})
            assert archive.evaluate("el => el.scrollWidth <= el.clientWidth")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.set_viewport_size({"width": 375, "height": 812})
        site = ORIGIN + "/api/shows"
        withdrawn = [dict(shows[0], count=0), *shows[1:]]
        page.route(site, lambda route: route.fulfill(json=dict(shows=withdrawn)), times=1)
        with page.expect_response(site):
            page.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
        expect(rows.locator("a")).to_have_count(0)
        expect(rows).to_have_count(1)
        expect(acts).to_have_value(artist)
        expect(years).to_have_value("2026")
        # Regression: searching when a visibilitychange refresh shrinks shows to 1 must keep Reset filters usable.
        button(page, "Reset filters").click()
        hall = dict(id="hall-1", date="2026-04-01", artist="Band A", venue="Hall")
        stage = dict(id="stage-1", date="2026-04-02", artist="Band A", venue="Stage")
        page.route(site, lambda route: route.fulfill(json=dict(shows=[hall, stage])), times=1)
        with page.expect_response(site):
            page.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
        expect(rows).to_have_count(2)
        search.fill("Stage")
        expect(rows).to_have_count(1)
        expect(rows.first).to_contain_text("Stage")
        page.route(site, lambda route: route.fulfill(json=dict(shows=[hall])), times=1)
        with page.expect_response(site):
            page.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
        expect(rows).to_have_count(0)
        expect(archive.locator(".live-archive-empty")).to_be_visible()
        expect(button(page, "Reset filters")).to_be_visible()
        button(page, "Reset filters").click()
        expect(rows).to_have_count(1)
        expect(rows.first).to_contain_text("Hall")


def check_admin_shows(page):
    for asset in ("shows.html", "admin.css", "flights.css", "shows.js"):
        path = Path("sites-worker/admin") / asset
        page.route(ORIGIN + "/photo-admin/" + asset,
                   lambda route, request=None, *, path=path: route.fulfill(path=path))
    admin_shows = [
        dict(id="s1", date="2026-03-15", artist="乃木坂46", venue="東京ドーム", city="Tokyo",
             title="Spring Live", albumKey=None, album=None, count=0, instagram="", published=True),
        dict(id="s2", date="2026-03-15", artist="櫻坂46", venue="横浜アリーナ", city="Yokohama",
             title="Draft Night", albumKey=None, album=None, count=0, instagram="", published=False),
    ]
    page.route(ORIGIN + "/api/photo-admin/albums", lambda r: r.fulfill(json={"albums": []}))
    page.route(ORIGIN + "/api/photo-admin/shows", lambda r: r.fulfill(json={"shows": admin_shows}))
    page.set_viewport_size({"width": 375, "height": 812})
    page.goto(ORIGIN + "/photo-admin/shows.html")
    records = page.locator("#records .flight-row")
    expect(records).to_have_count(2)
    # Enter unsaved edit in the form, then filter by status and query: form input must survive!
    artist_input = page.locator('#show input[name="artist"]')
    artist_input.fill("Unsaved Artist")
    page.locator("#filter-status").select_option("draft")
    expect(records).to_have_count(1)
    expect(records.first).to_contain_text("櫻坂46")
    expect(artist_input).to_have_value("Unsaved Artist")
    page.locator("#filter-status").select_option("published")
    expect(records).to_have_count(1)
    expect(records.first).to_contain_text("乃木坂46")
    page.locator("#filter-query").fill("  yokohama ")
    expect(records).to_have_count(0)
    expect(page.locator("#records")).to_contain_text("沒有符合條件的場次")
    page.locator("#filter-reset").click()
    expect(records).to_have_count(2)
    expect(artist_input).to_have_value("Unsaved Artist")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")


def check_flight_refresh(page):
    pending = []
    endpoint = ORIGIN + "/api/flights?view=log"
    page.route(endpoint, lambda route: pending.append(route))
    with page.expect_request(endpoint):
        page.goto(ORIGIN + "/journal/")
    expect(page.get_by_text("Loading flights…")).to_be_visible()
    pending.pop().fulfill(status=500, body="")
    retry = button(page, "Try again")
    with page.expect_request(endpoint):
        retry.press("Enter")
    page.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
    expect(retry).to_have_attribute("aria-disabled", "true")
    pending.pop().fulfill(status=500, body="")
    expect(retry).to_be_enabled()
    expect(retry).to_be_focused()
    assert not pending
    button(page, "System theme").focus()
    page.unroute(endpoint)
    page.route(endpoint, lambda route: route.fulfill(json={"routes": [], "entries": []}))
    with page.expect_response(endpoint):
        page.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
    expect(page.get_by_text("No flights to show yet.")).to_be_visible()
    expect(button(page, "System theme")).to_be_focused()
    page.unroute(endpoint)


def fixture_page(browser, errors, root=OUT):
    page = browser.new_page(has_touch=True, reduced_motion="reduce", service_workers="block")
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_default_timeout(7000)
    page.route("**/*", lambda route: respond(route, root=root))
    return page


def check_lab(page):
    page.set_viewport_size({"width": 375, "height": 812})
    page.goto(ORIGIN + "/design/")
    button(page, "Delayed").press("Enter")
    copy = button(page, "Copy sample")
    copy.press("Enter")
    expect(copy).to_have_attribute("aria-disabled", "true")
    button(page, "Next sample").press("Enter")
    expect(copy).to_be_enabled()
    button(page, "Denied").press("Enter")
    copy.press("Enter")
    link = page.get_by_label("Sample link", exact=True)
    expect(link).to_have_value("https://example.invalid/album/?id=2")
    expect(link).to_be_focused()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    button(page, "Success").press("Enter")
    expect(link).to_have_count(0)
    copy.press("Enter")
    expect(page.get_by_text("Copied", exact=True)).to_be_visible()
    retry = button(page, "Retry sample")
    retry.press("Enter")
    expect(retry).to_have_attribute("aria-disabled", "true")
    expect(retry).to_be_enabled()
    expect(retry).to_be_focused()
    retry.press("Enter")
    expect(page.locator("#sample-results")).to_be_focused()
    expect(page.get_by_text("No sample results.")).to_be_visible()
    button(page, "Long metadata").press("Enter")
    button(page, "Contact Sheet").press("Enter")
    album = page.locator(".album-tab").nth(1)
    album.press("Space")
    expect(page.locator(".photo-trigger")).to_have_count(2)
    button(page.get_by_role("group", name="Gallery feedback state"), "Error").press("Enter")
    button(page, "Retry gallery").press("Enter")
    expect(page.locator("#mango-patterns")).to_be_focused()
    expect(album).to_have_attribute("aria-pressed", "true")
    expect(button(page, "Contact Sheet")).to_have_attribute("aria-pressed", "true")
    expect(page.locator(".photo-trigger")).to_have_count(2)

    shelf = page.get_by_role("list", name="Sample albums")
    description = shelf.get_by_label("Description for Sample A")
    expect(description).to_have_value("")
    description.fill("Sample <b>text</b>")
    button(page, "Move up Sample B").press("Enter")
    expect(shelf.locator("a").first).to_have_attribute("href", "/album/?collection=photography&id=" + "c"*24)
    expect(shelf.locator("p").last).to_have_text("Sample <b>text</b>")
    button(page, "Reset sample albums").click()
    expect(description).to_have_value("")
    trip = page.get_by_role("list", name="Sample trip")
    city = page.get_by_role("link", name="Photos in Tokyo →")
    expect(trip).to_have_count(0)
    expect(city).to_have_attribute("href", "/photography/?place=1850147#gallery")
    for item in ("HND → SEA", "Evening walks", "SEA → HND"):
        button(page, "Add " + item).press("Enter")
    expect(trip.locator("li")).to_have_text(["HND → SEA", "Evening walks →", "SEA → HND"])
    anchor = trip.locator("a")
    expect(anchor).to_have_attribute("href", "/album/?collection=photography&id=" + "a"*24)
    button(page, "Withdraw Evening walks").press("Enter")
    expect(anchor).to_have_count(0)
    button(page, "Restore Evening walks").press("Enter")
    expect(anchor).to_have_count(0)
    button(page, "Withdraw SEA → HND").press("Enter")
    expect(trip.locator("li")).to_have_text(["HND → SEA"])
    button(page, "Remove HND → SEA").press("Enter")
    expect(trip).to_have_count(0)
    expect(city).to_be_visible()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")


def check_album_presentation(page):
    second = "b" * 24
    xss = "<img src=x onerror=alert(1)> Morning walk"

    def route_albums(route):
        url = route.request.url
        if "id=" + ALBUM in url:
            return route.fulfill(json={"name": "First Album", "description": xss, "photos": FRAMES})
        return route.fulfill(json={"albums": [
            {"id": ALBUM, "name": "First Album", "description": xss, "count": 2, "cover": "example"},
            {"id": second, "name": "Second Album", "count": 1, "cover": "second"},
        ]})

    page.route("**/api/albums*", route_albums)
    page.set_viewport_size({"width": 375, "height": 812})
    page.goto(ORIGIN + "/photography/")
    shelf = page.locator(".album-shelf a")
    expect(shelf).to_have_count(2)
    expect(shelf.nth(0).locator("span")).to_have_text("First Album")
    expect(shelf.nth(0).locator(".album-shelf-desc")).to_have_text(xss)
    assert shelf.nth(0).locator(".album-shelf-desc img").count() == 0
    expect(shelf.nth(1).locator("span")).to_have_text("Second Album")
    expect(shelf.nth(1).locator(".album-shelf-desc")).to_have_count(0)
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")

    page.goto(ORIGIN + f"/album/?collection=photography&id={ALBUM}")
    expect(page.locator("#album-title")).to_have_text("First Album")
    expect(page.locator(".album-description")).to_have_text(xss)
    assert page.locator(".album-description img").count() == 0
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")


def check_journal_trips(page):
    mode = {"state": "empty"}

    def route_trips(route):
        if mode["state"] == "fail":
            return route.fulfill(status=500, body="")
        if mode["state"] == "populated":
            return route.fulfill(json={"trips": [{
                "id": "trip-1",
                "title": "Spring Tokyo",
                "items": [
                    {"kind": "flight", "from": {"id": "SEA", "city": "Seattle"}, "to": {"id": "HND", "city": "Tokyo"}},
                    {"kind": "album", "album": ALBUM, "collection": "photography", "name": "Tokyo Walk", "count": 4},
                    {"kind": "flight", "from": {"id": "HND", "city": "Tokyo"}, "to": {"id": "SEA", "city": "Seattle"}},
                ],
            }]})
        return route.fulfill(json={"trips": []})

    page.route("**/api/trips", route_trips)
    page.set_viewport_size({"width": 375, "height": 812})

    # Empty state hides the section completely.
    page.goto(ORIGIN + "/journal/")
    expect(page.locator("#flight-log")).to_be_visible()
    expect(page.locator("#trips")).to_have_count(0)

    # Failure degrades quietly without breaking FlightLog or LiveArchive.
    mode["state"] = "fail"
    page.reload()
    expect(page.locator("#flight-log")).to_be_visible()
    expect(page.locator("#oshikatsu")).to_be_visible()
    expect(page.locator("#trips")).to_have_count(0)

    # Populated state renders ordered flight legs and album link without overflow.
    mode["state"] = "populated"
    page.reload()
    expect(page.locator("#trips-title")).to_have_text("Trips")
    items = page.locator("#trips .trip-items li")
    expect(items).to_have_count(3)
    expect(items.nth(0)).to_contain_text("SEA → HND")
    link = items.nth(1).locator("a")
    expect(link).to_have_text("Tokyo Walk →")
    expect(link).to_have_attribute("href", "/album/?collection=photography&id=" + ALBUM)
    expect(items.nth(2)).to_contain_text("HND → SEA")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")


def check_admin_album_order(page):
    for asset in ("index.html", "admin.css", "admin.js", "clean-photo.js"):
        path = Path("sites-worker/admin") / asset
        page.route(ORIGIN + "/photo-admin/" + asset,
                   lambda route, request=None, *, path=path: route.fulfill(path=path))
    page.route(ORIGIN + "/photo-admin/exifr.js",
               lambda route: route.fulfill(content_type="text/javascript", body="export async function parse(){return {}}"))
    page.route(ORIGIN + "/photo-places.js",
               lambda route: route.fulfill(content_type="text/javascript", body="export async function loadPlaces(){return () => null}"))

    state = {
        "albums": [
            {"id": "00000000-0000-4000-8000-0000000000a1", "name": "Alpha", "collection": "photography",
             "publicId": "a" * 24, "photographyPosition": 0, "photographyDescription": "First",
             "oshikatsuPosition": None, "oshikatsuDescription": ""},
            {"id": "00000000-0000-4000-8000-0000000000a2", "name": "Beta", "collection": "photography",
             "publicId": "b" * 24, "photographyPosition": 1, "photographyDescription": "",
             "oshikatsuPosition": None, "oshikatsuDescription": ""},
            {"id": "00000000-0000-4000-8000-0000000000a3", "name": "Concert", "collection": "oshikatsu",
             "publicId": "c" * 24, "photographyPosition": None, "photographyDescription": "",
             "oshikatsuPosition": 0, "oshikatsuDescription": "Live"},
        ],
    }
    pending_save = []

    page.route(ORIGIN + "/api/photo-admin/albums/import", lambda r: r.fulfill(json={"albums": state["albums"]}))
    page.route(ORIGIN + "/api/photo-admin/albums", lambda r: r.fulfill(json={"albums": state["albums"]}))
    page.route(ORIGIN + "/api/photo-admin/photos", lambda r: r.fulfill(json={"photos": []}))
    page.route(ORIGIN + "/api/photo-admin/cover", lambda r: r.fulfill(json={"photo": None}))
    page.route(ORIGIN + "/api/photo-admin/albums/presentation", lambda r: pending_save.append(r))

    page.set_viewport_size({"width": 375, "height": 812})
    page.goto(ORIGIN + "/photo-admin/index.html")
    page.locator("#album-order-open").click()
    dialog = page.locator("#album-order-dialog")
    expect(dialog).to_be_visible()

    # Move up Beta -> focus stays on Beta's fallback Down button (since Up is now disabled at index 0).
    up_beta = dialog.get_by_role("button", name="上移 Beta")
    up_beta.focus()
    up_beta.press("Enter")
    expect(dialog.locator(".order-item-title").first).to_have_text("1. Beta")
    expect(dialog.get_by_role("button", name="下移 Beta")).to_be_focused()

    # Dismissing confirm on collection switch keeps photography and unsaved order.
    page.once("dialog", lambda d: d.dismiss())
    col = dialog.locator("#album-order-collection")
    col.select_option("oshikatsu")
    expect(col).to_have_value("photography")
    expect(dialog.locator(".order-item-title").first).to_have_text("1. Beta")

    # Dismissing confirm on close keeps dialog open with unsaved edits.
    page.once("dialog", lambda d: d.dismiss())
    dialog.locator("#album-order-close").click()
    expect(dialog).to_be_visible()

    # While save is in flight, collection selector is locked (disabled).
    dialog.locator("#album-order-save").click()
    expect(col).to_be_disabled()
    assert len(pending_save) == 1
    pending_save.pop().fulfill(status=500, json={"error": "模擬儲存失敗"})
    expect(dialog.locator("#album-order-status")).to_contain_text("模擬儲存失敗")
    expect(col).to_be_enabled()
    # Unsaved order is still intact after failure.
    expect(dialog.locator(".order-item-title").first).to_have_text("1. Beta")

    # Succeed on retry: dirty clears and switching collection no longer prompts.
    dialog.locator("#album-order-save").click()
    expect(col).to_be_disabled()
    pending_save.pop().fulfill(status=200, json={"collection": "photography", "count": 2})
    expect(dialog.locator("#album-order-status")).to_contain_text("已儲存")
    expect(col).to_be_enabled()
    col.select_option("oshikatsu")
    expect(dialog.locator(".order-item-title").first).to_have_text("1. Concert")
    dialog.locator("#album-order-close").click()
    expect(dialog).not_to_be_visible()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--lab-out", type=Path, help="Test only an isolated lab export")
    lab = parser.parse_args().lab_out
    if lab:
        assert (lab / "design/index.html").is_file()
    else:
        assert (OUT / "photography/index.html").exists(), "Run npm run build first"
        assert not (OUT / "design").exists()
    with sync_playwright() as pw:
        options = {"executable_path": os.environ["CHROMIUM_PATH"]} if os.getenv("CHROMIUM_PATH") else {}
        browser = pw.chromium.launch(**options)
        errors = []
        if lab:
            check_lab(fixture_page(browser, errors, lab.resolve()))
            assert not errors, errors
            print("Design Lab checks passed")
            browser.close()
            return
        for save_data in (True, False):
            page = fixture_page(browser, errors)
            check_adjacent(page, save_data)
            page.close()
        # Same-URL navigation can restore the previous filter from history.state.
        for width in (375, 768, 1440):
            page = fixture_page(browser, errors)
            check_gallery(page, width)
            page.close()
            page = fixture_page(browser, errors)
            page.set_viewport_size({"width": width, "height": 812})
            check_photo_filters(page)
            page.close()
            print(f"Gallery interaction checks passed at {width}px", flush=True)
        page = fixture_page(browser, errors)
        check_gallery_breakpoints(page)
        page.set_viewport_size({"width": 375, "height": 812})
        check_airport(page)
        check_copy(page)
        check_city_share(page, browser, errors)
        page.close()
        print("Sharing and Back checks passed", flush=True)
        page = fixture_page(browser, errors)
        check_album_presentation(page)
        page.close()
        page = fixture_page(browser, errors)
        check_admin_album_order(page)
        page.close()
        page = fixture_page(browser, errors)
        check_journal(page)
        page.close()
        page = fixture_page(browser, errors)
        check_journal_trips(page)
        page.close()
        page = fixture_page(browser, errors)
        check_admin_shows(page)
        page.close()
        print("Journal flight and archive checks passed", flush=True)
        page = fixture_page(browser, errors)
        check_flight_refresh(page)
        for moved in (False, True):
            check_retry(page, "/journal/", "/api/flights?view=log", "Try again",
                        "#flight-log-title", {"routes": [], "entries": []}, moved)
        check_retry(page, "/photography/", "/api/albums?collection=photography",
                    "Retry albums", "#albums", {"albums": [
                        {"id": ALBUM, "name": "Test", "count": 1, "cover": "example"}]})
        check_retry(page, "/photography/", "/api/albums?collection=photography",
                    "Retry albums", "#gallery", {"albums": []})
        check_retry(page, "/album/?id=" + ALBUM, "/api/albums?collection=photography&id=" + ALBUM,
                    "Retry", "#album-title", {"name": "Example", "photos": FRAMES})
        check_retry(page, "/oshikatsu/", "/api/shows", "Retry", "#shows",
                    {"shows": [{"id": "1", "date": "2026-01-01", "venue": "Hall", "artist": "Test"}]})
        check_retry(page, "/oshikatsu/", "/api/shows", "Retry", "#gallery", {"shows": []})
        check_retry(page, "/oshikatsu/", "/api/shows", "Retry", "#gallery", {"shows": []}, True)
        check_full_photo_retry(page)
        assert not errors, errors
        print("Retry focus checks passed", flush=True)
        browser.close()


if __name__ == "__main__":
    main()

"""Exercise only an empty, in-memory workspace preview with disposable fixtures."""
import os
import json
from io import BytesIO
import tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

OWNER = "http://127.0.0.1:4441"
VISITOR = "http://127.0.0.1:4442"
API = OWNER + "/api/photo-admin"


def check(page):
    api = page.request
    for origin in (OWNER, VISITOR):
        result = api.get(origin + "/__mango_preview_status")
        assert result.headers.get("x-mango-preview") == "flight-v1"
    assert api.get(API + "/photos").json()["photos"] == [], "Use a fresh disposable preview"
    assert api.get(VISITOR + "/photo-admin/").status == 404
    assert api.get(VISITOR + "/api/photo-admin/photos").status == 403
    assert api.get(VISITOR + "/api/photo-admin/export").status == 403
    assert api.get(VISITOR + "/api/photo-admin/session").json() == {"canManage": False}
    for width in (375, 768, 1440):
        page.set_viewport_size({"width": width, "height": 812})
        for theme in ("light", "dark"):
            page.emulate_media(color_scheme=theme)
            for path in ("", "flights.html", "shows.html"):
                page.goto(OWNER + "/photo-admin/" + path)
                page.keyboard.press("Tab")
                assert page.evaluate("document.activeElement.matches(':focus-visible')")
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (width, path)
    page.set_viewport_size({"width": 375, "height": 812})
    page.goto(OWNER + "/photo-admin/")
    page.locator("#upload-open").press("Enter")
    file = page.locator("#upload-form input[type=file]")
    file.set_input_files({"name": "unsupported.txt", "mimeType": "text/plain", "buffer": b"test"})
    progress = page.locator("#upload-progress")
    expect(progress).to_have_attribute("data-error", "true")
    expect(page.locator("#upload-submit")).to_be_disabled()
    # A valid 4096 x 3072 RGB PNG with uncompressed scanlines and no EXIF.
    with tempfile.TemporaryDirectory() as temp:
        from PIL import Image
        path = Path(temp) / "fixture.png"
        Image.new("RGB", (4096, 3072), "teal").save(path, compress_level=0)
        assert path.stat().st_size > 36 * 1024 * 1024
        file.set_input_files(path)
        expect(progress).to_contain_text("沒有可讀取的 EXIF", timeout=30000)
    page.locator("#upload-form input[name=title]").fill("Recovery sample")
    writes = []

    def lose_response(route):
        if route.request.method == "POST":
            writes.append(route.fetch().status)
            route.abort()
        else:
            route.continue_()

    page.route(API + "/photos", lose_response)
    page.locator("#upload-submit").click()
    expect(page.locator("#upload-dialog")).not_to_be_visible(timeout=15000)
    assert writes == [201]
    page.unroute(API + "/photos")
    photos = api.get(API + "/photos").json()["photos"]
    assert len(photos) == 1 and not photos[0]["published"]
    assert api.get(VISITOR + photos[0]["src"]).status == 404
    assert api.get(API + "/export").json()["missing"] == []
    dialogs = []
    accept_dialog = [True]

    def handle_dialog(dialog):
        dialogs.append(dialog.message)
        if accept_dialog[0]:
            dialog.accept()
        else:
            dialog.dismiss()

    page.on("dialog", handle_dialog)
    page.locator("#select-all").click()
    page.locator("#make-public").click()
    expect(page.locator("#status")).to_contain_text("完成 1 / 1")
    assert api.get(VISITOR + photos[0]["src"]).status == 200
    page.locator("#select-all").click()
    page.locator("#make-private").click()
    expect(page.locator("#status")).to_contain_text("設為不公開")
    assert api.get(VISITOR + photos[0]["src"]).status == 404
    # Simulate one applied row and a lost acknowledgement. Retry must exclude that row.
    buffer = BytesIO()
    Image.new("RGB", (8, 8), "orange").save(buffer, "WEBP")
    variant = dict(name="sample.webp", mimeType="image/webp", buffer=buffer.getvalue())
    response = api.post(API + "/photos", multipart={
        "width": "8", "height": "8", "display": variant, "thumb": variant,
        "details": json.dumps(dict(title="Second sample", published=False))})
    assert response.status == 201, response.text()
    page.reload()
    expect(page.locator(".photo-card")).to_have_count(2)
    batches = []

    def partial(route):
        data = route.request.post_data_json
        batches.append(data["ids"])
        if len(batches) == 1:
            assert len(data["ids"]) == 2
            result = api.post(API + "/bulk", data=dict(data, ids=data["ids"][:1]))
            assert result.ok
            route.abort()
        else:
            route.continue_()

    page.route(API + "/bulk", partial)
    page.locator("#select-all").click()
    page.locator("#make-public").click()
    expect(page.locator("#batch-errors li")).to_have_count(1)
    page.locator("#retry-failed").press("Enter")
    expect(page.locator("#status")).to_contain_text("完成 1 / 1")
    assert batches[1] == batches[0][1:] and len(batches) == 2
    page.unroute(API + "/bulk")
    page.locator("#select-all").click()
    page.locator("#make-private").click()
    expect(page.locator("#status")).to_contain_text("完成 2 / 2")
    # Simulate another tab finishing failed items: verify count update, cancel, read failure, and stale retry.
    stale_posts = []
    failed_ids = []

    def fail_once(route):
        data = route.request.post_data_json
        if not failed_ids:
            failed_ids.extend(data["ids"])
            assert len(failed_ids) == 2
            route.abort()
        else:
            stale_posts.append(data["ids"])
            route.continue_()

    page.route(API + "/bulk", fail_once)
    page.locator("#select-all").click()
    page.locator("#make-public").click()
    expect(page.locator("#batch-errors li")).to_have_count(2)
    assert api.post(API + "/bulk", data={"action": "visibility", "ids": failed_ids[:1], "published": True}).ok
    dialogs.clear()
    accept_dialog[0] = False
    page.locator("#retry-failed").click()
    expect(page.locator("#status")).to_contain_text("已取消重試")
    assert dialogs and "將對 1 張照片" in dialogs[-1]
    assert stale_posts == []
    expect(page.locator("#retry-failed")).to_be_visible()
    expect(page.locator("#retry-failed")).to_be_enabled()
    accept_dialog[0] = True
    assert api.post(API + "/bulk", data={"action": "visibility", "ids": failed_ids[1:], "published": True}).ok

    def fail_read(route):
        if route.request.method == "GET":
            route.abort()
        else:
            route.continue_()

    page.route(API + "/photos", fail_read)
    page.locator("#retry-failed").click()
    expect(page.locator("#status")).to_contain_text("無法核對最新照片狀態")
    expect(page.locator("#status")).to_have_attribute("data-error", "true")
    expect(page.locator("#retry-failed")).to_be_visible()
    expect(page.locator("#retry-failed")).to_be_enabled()
    assert stale_posts == []
    page.unroute(API + "/photos")
    dialogs.clear()
    page.locator("#retry-failed").click()
    expect(page.locator("#batch-report")).to_be_hidden()
    expect(page.locator("#status")).to_contain_text("沒有待重試的項目")
    expect(page.locator("#status")).to_have_attribute("data-error", "false")
    assert stale_posts == [] and dialogs == []
    page.unroute(API + "/bulk")
    page.locator("#select-all").click()
    page.locator("#make-private").click()
    expect(page.locator("#status")).to_contain_text("完成 2 / 2")
    print("Owner layouts, upload recovery, failed-only retry, export and visitor access passed")


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"))
    check(browser.new_page())
    browser.close()

"""WebKit mobile emulation on the design lab. No physical device or VoiceOver."""
from playwright.sync_api import expect, sync_playwright

from mango_ui_checks import check_print


def check_reader(page):
    page.goto("http://127.0.0.1:3000/design/")
    page.locator("details tbody").wait_for(state="attached")

    def button(name):
        return page.get_by_role("button", name=name, exact=True)

    button("Long metadata").tap()
    button("Contact Sheet").tap()
    expect(page.locator(".photo-title")).to_have_count(3)
    opener = page.locator(".photo-trigger").nth(1)
    opener.tap()
    dialog = page.get_by_role("dialog")
    expect(dialog).to_have_accessible_description("Photograph 2 of 3")
    expect(button("Close photograph viewer")).to_be_focused()
    check_print(page)
    dialog.locator(".lightbox-caption strong").first.tap()
    expect(dialog).to_be_visible()
    button("Photo").tap()
    expect(dialog.locator(".lightbox-caption")).to_have_count(0)
    button("Details").tap()
    expect(dialog.get_by_role("status")).to_have_text("Photograph 2 of 3")
    page.set_viewport_size({"width": 844, "height": 390})
    check_print(page)
    button("Next photograph").tap()
    expect(dialog).to_have_accessible_description("Photograph 3 of 3")
    button("Next photograph").tap()
    expect(dialog).to_have_accessible_description("Photograph 1 of 3")
    button("Close photograph viewer").tap()
    expect(dialog).to_be_hidden()
    expect(opener).to_be_focused()
    expect(button("Contact Sheet")).to_have_attribute("aria-pressed", "true")


with sync_playwright() as pw:
    browser = pw.webkit.launch()
    for scheme in ("light", "dark"):
        page = browser.new_page(
            viewport={"width": 390, "height": 844},
            color_scheme=scheme, has_touch=True, is_mobile=True, reduced_motion="reduce",
        )
        check_reader(page)
        expect(page.locator("html")).to_have_css("color-scheme", scheme)
        page.close()
        print(f"WebKit {browser.version} {scheme} portrait and landscape passed", flush=True)
    browser.close()

"""Shared checks for the Long metadata fixture in Contact Sheet mode."""
from playwright.sync_api import expect


def check_albums(page):
    bar = page.get_by_role("group", name="Filter photographs by album")
    buttons = bar.get_by_role("button")
    expect(buttons).to_have_count(3)
    for index, count in [(1, 2), (2, 1), (0, 3)]:
        button = buttons.nth(index)
        title = button.locator("bdi").inner_text()
        expect(button).to_have_accessible_name(f"{title} {count}")
        button.press("Space")
        expect(button).to_be_focused()
        expect(button).to_have_attribute("aria-pressed", "true")
        expect(bar.locator('[aria-pressed="true"]')).to_have_count(1)
        expect(page.locator(".photo-trigger")).to_have_count(count)
        assert bar.evaluate("""bar => {
            const selected = bar.querySelector('[aria-pressed=true]');
            const bottom = parseFloat(getComputedStyle(selected, '::after').bottom);
            return bottom >= -1 && bar.scrollWidth <= bar.clientWidth &&
                [...bar.querySelectorAll('button')].every(button => {
                    const label = button.querySelector('bdi').getBoundingClientRect();
                    const count = button.querySelector('.label-count').getBoundingClientRect();
                    return button.scrollWidth <= button.clientWidth &&
                        label.right <= count.left && count.right <= button.getBoundingClientRect().right + 1;
                });
        }""")


def check_print(page):
    page.wait_for_function("""() => {
        const image = document.querySelector('.lightbox-image');
        const caption = document.querySelector('.lightbox-caption');
        const rect = document.querySelector('.lightbox-figure').getBoundingClientRect();
        return image.complete && image.naturalWidth && image.clientHeight > 0
            && caption.clientWidth >= caption.scrollWidth && caption.clientHeight > 0
            && rect.top >= 0 && rect.left >= 0
            && rect.right <= innerWidth && rect.bottom <= innerHeight;
    }""", timeout=5000)

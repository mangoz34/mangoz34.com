"""Offline Chromium benchmark. No server, network, owner data or production assets."""
import asyncio
import json
import os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.async_api import async_playwright

ROOT = Path("out").resolve()
ORIGIN = "https://mango.test"
SVG = b'<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480"><rect width="640" height="480" fill="teal"/></svg>'


async def sample(browser, width, count, contact):
    page = await browser.new_page(viewport={"width": width, "height": 850}, has_touch=width < 500)
    page.set_default_timeout(12000)
    photos = [dict(id=str(i), src=f"/fixture/{i}/full", thumbnailSrc=f"/fixture/{i}/thumb",
                   width=640, height=480, alt=f"Frame {i}") for i in range(count)]
    payload = json.dumps({"photos": photos}, separators=(",", ":"))
    seen = set()
    requests = []

    async def respond(route):
        url = urlsplit(route.request.url)
        path = url.path
        if url.netloc != "mango.test":
            return await route.abort()
        if path.startswith("/fixture/"):
            requests.append(path)
            if path not in warm:
                await asyncio.sleep(0.08)
                seen.add(path)
            return await route.fulfill(body=SVG, content_type="image/svg+xml", headers={"Cache-Control": "private, no-store"})
        if path == "/api/gallery":
            return await route.fulfill(body=payload, content_type="application/json")
        if path.startswith("/api/"):
            return await route.fulfill(json={"albums": [], "canManage": False})
        file = (ROOT / path.lstrip("/")).resolve()
        if file.is_dir():
            file = file / "index.html"
        if ROOT not in file.parents or not file.is_file():
            return await route.fulfill(status=404, body="")
        await route.fulfill(path=file)

    await page.route("**/*", respond)
    if contact:
        await page.add_init_script("history.replaceState({contact:true}, '', location.href)")
    for state in ("cold", "warm"):
        warm = seen.copy()
        requests.clear()
        await page.goto(ORIGIN + "/photography/", wait_until="domcontentloaded")
        await page.wait_for_selector('.photo-grid[data-layout="%s"]' % ("contact" if contact else "masonry"))
        timings = await page.evaluate("""async () => {
          async function loaded(selector) {
            for (let i=0; i<150; i++) {
              const img = document.querySelector(selector);
              if (img && img.complete && img.naturalWidth) return Math.round(performance.now());
              await new Promise(requestAnimationFrame);
            }
            throw Error(selector + " " + document.querySelector(".lightbox-image")?.outerHTML + document.body.innerText.slice(0,260));
          }
          const thumb = await loaded('.photo-trigger img');
          const start = performance.now();
          document.querySelector('.photo-trigger').click();
          const full = await loaded('.lightbox-image');
          await new Promise(r => setTimeout(r,250));
          const step = performance.now();
          document.querySelector('.lightbox-next').click();
          const next = await loaded('.lightbox-image[src$="/fixture/1/full"]');
          return [thumb, Math.round(full-start), Math.round(next-step)];
        }""")
        await page.wait_for_timeout(150)
        full = [p for p in requests if p.endswith("/full")]
        assert len(set(full)) == len(full), full
        assert set(full) <= {f"/fixture/{i}/full" for i in (0, 1, 2, count - 1)}, full
        print(width, count, "contact" if contact else "masonry", state, len(payload), len(requests),
              *timings, len(full), flush=True)
    await page.close()


async def main():
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"))
        print("width frames layout state jsonBytes mediaRequests thumbMs fullMs nextMs fullRequests")
        for width in (375, 1440):
            for count in (100, 1000):
                for contact in (False, True):
                    await sample(browser, width, count, contact)
        await browser.close()


if __name__ == "__main__":
    asyncio.run(main())

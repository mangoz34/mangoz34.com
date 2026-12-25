import assert from "node:assert/strict";
import { test } from "node:test";
import worker from "../dist/server/index.js";

// Run against the bundled Worker after npm run build. No identity or storage
// bindings are supplied: these routes must work without touching production.
const request = (path) => worker.fetch(new Request(`https://preview.example${path}`), {});

test("the built Worker serves portfolio HTML and a referenced static asset", async () => {
  for (const path of ["/", "/photography/", "/oshikatsu/", "/journal/", "/projects/", "/about/", "/versions/"]) {
    const response = await request(path);
    assert.equal(response.status, 200, path);
    assert.match(response.headers.get("Content-Type") ?? "", /^text\/html/);
  }
  const html = await (await request("/")).text();
  const css = html.match(/href="(\/_next\/static\/css\/[^"]+\.css)"/)?.[1];
  assert.ok(css, "Home must reference built CSS");
  const asset = await request(css);
  assert.equal(asset.status, 200);
  assert.match(asset.headers.get("Content-Type") ?? "", /^text\/css/);
});

test("unknown paths and the local design preview are not published", async () => {
  for (const path of ["/mango-ui-missing/", "/design", "/design/", "/design/index.html"]) {
    assert.equal((await request(path)).status, 404, path);
  }
});

test("anonymous requests cannot open the admin UI or list owner photos", async () => {
  const session = await request("/api/photo-admin/session");
  assert.equal(session.status, 200);
  assert.deepEqual(await session.json(), { canManage: false });
  assert.equal((await request("/photo-admin/")).status, 404);
  assert.equal((await request("/api/photo-admin/photos")).status, 403);
});

test("deep links resolve to the correct public page without a server-side record lookup", async () => {
  for (const [path, title] of [
    ["/photography/?photo=unavailable", "Photography"],
    ["/photography/?place=1850147", "Photography"],
    ["/oshikatsu/?photo=unavailable", "推し活"],
    ["/about/?airport=HND", "About"],
    ["/journal/?airport=HND", "Journal"],
    ["/versions/", "Site history"],
  ]) {
    const response = await request(path);
    assert.equal(response.status, 200);
    assert.ok((await response.text()).includes("<title>" + title), path);
  }
  const sitemap = await (await request("/sitemap.xml")).text();
  assert.match(sitemap, /<loc>https:\/\/mangoz34\.com\/versions<\/loc>/);
  assert.doesNotMatch(sitemap, /photo-admin|\?photo=|\?airport=/);
});

test("Journal takes over navigation and leaves the profile on About", async () => {
  const home = await (await request("/")).text();
  const journal = await (await request("/journal/")).text();
  const about = await (await request("/about/")).text();
  assert.match(home, /href="\/journal\/?"[^>]*>Journal</);
  assert.doesNotMatch(home, /href="\/coding\/?"/);
  assert.match(journal, /id="flight-log"/);
  assert.match(journal, /id="oshikatsu"/);
  assert.match(journal, /href="\/projects\/"/);
  assert.doesNotMatch(about, /id="flight-log"|id="oshikatsu"|<iframe/);
  for (const heading of ["Experience", "School", "Say hi"]) assert.ok(about.includes(heading));
  const legacy = await request("/coding/?source=old");
  assert.equal(legacy.status, 308);
  assert.equal(legacy.headers.get("location"), "https://preview.example/projects/?source=old");
});

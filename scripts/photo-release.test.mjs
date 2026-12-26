import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { albumHref, photoHref, photoLink } from "../src/components/photography/galleryNavigation.ts";
import worker from "../dist/server/index.js";

// Generated 2×2 solid-color WebP. No camera metadata or real photograph.
const image = Buffer.from("UklGRh4AAABXRUJQVlA4TBEAAAAvAUAAAAdQsnZ2p/+BiOh/AAA=", "base64");
const migrations = ["0000_photographs.sql", "0001_albums.sql", "0002_flights.sql", "0003_flight_details.sql", "0004_show_albums.sql", "0005_album_presentation.sql", "0006_trips.sql"];
const origin = "https://release-test.invalid";
const identity = {
  "oai-authenticated-user-email": "owner@example.invalid",
  "oai-authenticated-user-id": "fixture-owner",
};

function fixture(t, beforeAlbumMigration) {
  const sql = new DatabaseSync(":memory:", { enableForeignKeyConstraints: true });
  t.after(() => sql.close());
  for (const file of migrations) {
    if (file === "0004_show_albums.sql") beforeAlbumMigration?.(sql);
    sql.exec(readFileSync(new URL(`../drizzle/${file}`, import.meta.url), "utf8"));
  }

  function prepare(query, params = []) {
    if (params.length > 100) throw new Error("D1 parameter limit exceeded: " + params.length);
    const statement = sql.prepare(query);
    return {
      bind: (...values) => prepare(query, values),
      async first() {
        if (controls.failLookup && query === "SELECT * FROM photographs WHERE id = ?") {
          throw new Error("Fixture: database lookup unavailable");
        }
        const isPhotoInsert = query.startsWith("INSERT INTO photographs");
        if (isPhotoInsert && controls.failInsert === "before") throw new Error("Fixture: insert failed");
        const result = statement.get(...params) ?? null;
        if (isPhotoInsert && controls.failInsert === "after") throw new Error("Fixture: acknowledgement lost");
        return result;
      },
      async all() { return { results: statement.all(...params) }; },
    };
  }
  const controls = { failVariant: null, failInsert: null, failLookup: false };
  const objects = new Map();
  const env = {
    PHOTO_ADMIN_EMAIL: identity["oai-authenticated-user-email"],
    DB: {
      prepare,
      async batch(statements) {
        sql.exec("BEGIN");
        try {
          const results = [];
          for (const statement of statements) results.push(await statement.all());
          sql.exec("COMMIT");
          return results;
        } catch (error) {
          sql.exec("ROLLBACK");
          throw error;
        }
      },
    },
    BUCKET: {
      async list({ cursor }) {
        const offset = Number(cursor ?? 0);
        const entries = [...objects].slice(offset, offset + 2);
        return { objects: entries.map(([key, item]) => ({ key, size: item.size })),
          truncated: objects.size > offset + 2, cursor: String(offset + 2) };
      },
      async put(key, bytes, { httpMetadata }) {
        if (key.endsWith("/" + controls.failVariant)) throw new Error("Fixture: object write failed");
        const body = new Uint8Array(bytes).slice();
        objects.set(key, { body, size: body.length, httpMetadata });
      },
      async head(key) { return objects.get(key) ?? null; },
      async get(key) { return objects.get(key) ?? null; },
      async delete(keys) { for (const key of keys) objects.delete(key); },
    },
  };

  const send = (path, { owner = false, method = "GET", body, artifact = worker } = {}) => {
    const headers = new Headers(owner ? identity : undefined);
    if (body && !(body instanceof FormData)) {
      headers.set("Content-Type", "application/json");
      body = JSON.stringify(body);
    }
    return artifact.fetch(new Request(origin + path, { method, headers, body }), env);
  };
  return { send, objects, controls, sql };
}

function uploadForm(overrides = {}) {
  const form = new FormData();
  form.set("width", "2");
  form.set("height", "2");
  form.set("details", JSON.stringify({ title: "Local test frame", published: false, ...overrides }));
  form.set("display", new File([image], "display.webp", { type: "image/webp" }));
  form.set("thumb", new File([image], "thumb.webp", { type: "image/webp" }));
  return form;
}

async function json(response, expectedStatus) {
  assert.equal(response.status, expectedStatus);
  return response.json();
}

test("the built Worker serves all portfolio pages and their referenced CSS", async (t) => {
  const { send } = fixture(t);
  for (const path of ["/", "/photography/", "/album/", "/oshikatsu/", "/journal/", "/projects/", "/about/", "/versions/"]) {
    const response = await send(path);
    assert.equal(response.status, 200, path);
    assert.match(response.headers.get("Content-Type") ?? "", /^text\/html/);
  }
  const html = await (await send("/")).text();
  const link = html.match(/href="(\/_next\/static\/css\/[^"]+\.css)"/)?.[1];
  assert.ok(link, "Home references its compiled CSS");
  const asset = await send(link);
  assert.equal(asset.status, 200);
  assert.match(asset.headers.get("Content-Type") ?? "", /^text\/css/);
  assert.equal((await send("/not-a-portfolio-route/")).status, 404);
});

test("an empty gallery is public while the owner's interface remains private", async (t) => {
  const { send } = fixture(t);
  assert.deepEqual(await json(await send("/api/gallery"), 200), { photos: [] });
  assert.deepEqual(await json(await send("/api/home-cover"), 200), { photo: null });
  assert.deepEqual(await json(await send("/api/photo-admin/session"), 200), { canManage: false });
  assert.equal((await send("/photo-admin/")).status, 404);
  assert.equal((await send("/api/photo-admin/photos")).status, 403);
  assert.equal((await send("/api/photo-admin/photos", { method: "POST", body: uploadForm() })).status, 403);
  assert.deepEqual(await json(await send("/api/photo-admin/session", { owner: true }), 200), { canManage: true });
  assert.equal((await send("/photo-admin/", { owner: true })).status, 200);
});

test("display dimensions allow 2560px on either axis and reject larger uploads before storage", async t => {
  const { send, objects } = fixture(t);
  for (const [width, height, status] of [[2561, 1707, 400], [1707, 2561, 400], [2560, 1707, 201], [1707, 2560, 201]]) {
    const body = uploadForm();
    body.set("width", String(width));
    body.set("height", String(height));
    const response = await send("/api/photo-admin/photos", { owner: true, method: "POST", body });
    assert.equal(response.status, status);
    if (status === 400) assert.equal(objects.size, 0);
  }
  assert.equal(objects.size, 4);
});

test("a draft stays private, then survives publish, cover selection, album rename and unpublish", async (t) => {
  const { send, objects } = fixture(t);
  const owner = (path, method = "GET", body) => send(`/api/photo-admin/${path}`, { owner: true, method, body });
  const album = await json(await owner("albums", "POST", { name: "Original album" }), 201);
  let draft = await json(await owner("photos", "POST", uploadForm({ location: "Seattle, WA, US" })), 201);
  const photoPath = `photos/${draft.id}`;
  assert.equal(objects.size, 2);
  assert.equal(draft.published, false);
  assert.equal(draft.albumKey, null);
  draft = await json(await owner(photoPath, "PATCH", {
    ...draft.details, published: false, albumKey: album.id,
  }), 200);
  assert.equal(draft.albumKey, album.id);
  assert.equal(draft.albumId, "Original album");
  assert.deepEqual(await json(await send("/api/gallery"), 200), { photos: [] });
  assert.equal((await send(draft.src)).status, 404);
  assert.equal((await send(draft.src, { owner: true })).status, 200);
  assert.equal((await owner("cover", "PUT", { photoId: draft.id })).status, 400);

  const published = await json(await owner(photoPath, "PATCH", { ...draft.details, published: true }), 200);
  assert.equal(published.albumKey, album.id);
  const display = await send(published.src);
  assert.equal(display.status, 200);
  assert.equal(display.headers.get("Content-Type"), "image/webp");
  assert.deepEqual(Buffer.from(await display.arrayBuffer()), image);
  const thumb = await send(published.thumbnailSrc, { method: "HEAD" });
  assert.equal(thumb.status, 200);
  assert.equal(Number(thumb.headers.get("Content-Length")), image.length);
  assert.equal((await thumb.arrayBuffer()).byteLength, 0);
  await json(await owner("cover", "PUT", { photoId: draft.id }), 200);

  const renamed = await json(await owner(`albums/${album.id}`, "PATCH", { name: "Renamed album" }), 200);
  assert.equal(renamed.id, album.id);
  const { photos } = await json(await send("/api/gallery"), 200);
  assert.equal(photos.length, 1);
  assert.equal(photos[0].albumId, "Renamed album");
  assert.equal(photos[0].location, "Seattle, WA, US");
  assert.equal(photos[0].albumKey, undefined, "public DTO omits internal IDs");
  assert.equal((await json(await send("/api/home-cover"), 200)).photo.id, draft.id);

  await json(await owner(photoPath, "PATCH", { ...draft.details, published: false }), 200);
  assert.deepEqual(await json(await send("/api/gallery"), 200), { photos: [] });
  assert.deepEqual(await json(await send("/api/home-cover"), 200), { photo: null });
  assert.equal((await send(draft.src)).status, 404);
  assert.equal((await send(draft.thumbnailSrc, { method: "HEAD" })).status, 404);
  assert.equal((await json(await owner("photos"), 200)).photos[0].published, false);
  assert.equal(objects.size, 2, "unpublishing keeps objects for the owner");
});

for (const [name, fails] of [
  ["one storage write fails", { failVariant: "thumb" }],
  ["the database never commits the insert", { failInsert: "before" }],
  ["the database commits but acknowledgement is lost", { failInsert: "after" }],
]) {
  test(`upload consistency when ${name}`, async (t) => {
    t.mock.method(console, "error", () => {});
    const { send, objects, controls } = fixture(t);
    Object.assign(controls, fails);
    const response = await send("/api/photo-admin/photos", { owner: true, method: "POST", body: uploadForm() });
    assert.equal(response.status, fails.failInsert === "after" ? 201 : 500);
    const { photos } = await json(await send("/api/photo-admin/photos", { owner: true }), 200);
    if (fails.failInsert === "after") {
      assert.equal(photos.length, 1);
      assert.equal((await response.json()).id, photos[0].id);
      assert.equal((await send(photos[0].src, { owner: true })).status, 200);
      assert.equal(objects.size, 2);
    } else {
      assert.deepEqual(photos, []);
      assert.equal(objects.size, 0);
    }
  });
}


test("an unavailable database lookup does not delete potentially committed media", async (t) => {
  t.mock.method(console, "error", () => {});
  const { send, objects, controls } = fixture(t);
  Object.assign(controls, { failInsert: "after", failLookup: true });
  const response = await send("/api/photo-admin/photos", { owner: true, method: "POST", body: uploadForm() });
  assert.equal(response.status, 500);
  const { photos } = await json(await send("/api/photo-admin/photos", { owner: true }), 200);
  assert.equal(photos.length, 1);
  assert.equal(objects.size, 2);
  assert.equal((await send(photos[0].src, { owner: true })).status, 200);
});


const rollbackArtifact = process.env.PHOTO_ROLLBACK_WORKER;
test("the previous bundled Worker can read candidate data on the same isolated storage", {
  skip: rollbackArtifact ? false : "Set PHOTO_ROLLBACK_WORKER to a locally built previous Worker.",
}, async (t) => {
  const previous = (await import(pathToFileURL(resolve(rollbackArtifact)).href)).default;
  assert.equal(typeof previous?.fetch, "function");
  assert.notEqual(previous, worker, "use a separate previous Worker artifact");
  const { send, objects } = fixture(t);
  const post = (path, body, method = "POST") => send(path, { owner: true, method, body });
  const album = await json(await post("/api/photo-admin/albums", { name: "Rollback fixture" }), 201);
  const published = await json(await post("/api/photo-admin/photos", uploadForm({
    published: true, title: "Public fixture", albumKey: album.id,
  })), 201);
  const draft = await json(await post("/api/photo-admin/photos", uploadForm({ albumKey: album.id })), 201);
  await json(await post("/api/photo-admin/cover", { photoId: published.id }, "PUT"), 200);
  for (const artifact of [worker, previous, worker]) {
    const opts = { artifact };
    const { photos } = await json(await send("/api/gallery", opts), 200);
    assert.deepEqual(photos.map(photo => photo.id), [published.id]);
    assert.equal(photos[0].albumId, "Rollback fixture");
    assert.equal((await json(await send("/api/home-cover", opts), 200)).photo.id, published.id);
    const media = await send(published.src, opts);
    assert.equal(media.status, 200);
    assert.deepEqual(Buffer.from(await media.arrayBuffer()), image);
    assert.equal((await send(draft.src, opts)).status, 404);
    const owner = await json(await send("/api/photo-admin/photos", { artifact, owner: true }), 200);
    assert.equal(owner.photos.find(photo => photo.id === draft.id)?.published, false);
    assert.equal(objects.size, 4, "neither Worker removes the stored media during rehearsal");
  }
});

test("flight management and the airport directory are owner only", async t => {
  const {send} = fixture(t);
  for (const path of ["/photo-admin/flights.html", "/photo-admin/flights.js", "/photo-admin/flights.css"]) {
    assert.equal((await send(path)).status,404);
    assert.equal((await send(path,{owner:true})).status,200);
  }
  const endpoint="/api/photo-admin/flights";
  assert.equal((await send("/api/photo-admin/airports")).status,403);
  for(const method of ["GET","POST","PUT","DELETE"]) {
    assert.equal((await send(endpoint,{method})).status,403);
  }
  const headers={...identity,Origin:"https://other.invalid"};
  const res=await worker.fetch(new Request(origin+endpoint,{method:"POST",headers}),{PHOTO_ADMIN_EMAIL:identity["oai-authenticated-user-email"]});
  assert.equal(res.status,403);
  for (const body of [
    {from:"SEA",to:"sea",published:true},
    {from:"NOPE",published:true},
    {from:"SEA",to:"TPE",date:"2025-02-29",published:true},
    {from:"SEA",to:"TPE",published:"false"},
  ]) assert.equal((await send(endpoint,{owner:true,method:"POST",body})).status,400);
  assert.deepEqual(await json(await send("/api/flights"),200),{routes:[]});
});

test("flight drafts, publish, repeated routes, reverse trips, withdrawal and deletion", async t => {
  const {send,objects}=fixture(t);
  const endpoint="/api/photo-admin/flights";
  const write=(body,id)=>send(endpoint+(id?"/"+id:""),{owner:true,method:id?"PUT":"POST",body});
  const read=async()=> (await json(await send("/api/flights"),200)).routes;
  const trip={flightNumber:"BR0025",aircraft:"Boeing 787-9",from:"sea",to:"TPE",date:"2024-02-29",published:false};
  const {id}=await json(await write(trip),201);
  assert.deepEqual(await read(),[]);
  const {flights}=await json(await send(endpoint,{owner:true}),200);
  assert.deepEqual(flights,[{...trip,from:"SEA",id}]);
  const live={...trip,published:true};
  await json(await write(live,id),200);
  const other=await json(await write(live),201);
  const [route]=await read();
  assert.equal(route.count,2);
  assert.deepEqual(Object.keys(route).sort(),["carriers","count","from","to"]);
  assert.deepEqual(route.carriers, ["BR"]);
  await json(await write({...live,flightNumber:"CI001"}, other.id),200);
  assert.deepEqual((await read())[0].carriers, ["BR","CI"]);
  await json(await write({...trip,flightNumber:"CI001"}, other.id),200);
  assert.deepEqual((await read())[0].carriers, ["BR"]);
  assert.equal(route.from.id,"SEA");
  assert.equal(route.to.id,"TPE");
  assert.ok(Number.isFinite(route.from.lat)&&Number.isFinite(route.to.lon));
  await json(await write({...live,from:"TPE",to:"SEA"},other.id),200);
  assert.equal((await read()).length,2);
  await json(await write(trip,id),200);
  assert.equal((await read())[0].from.id,"TPE");
  const remove=()=>send(endpoint+"/"+other.id,{method:"DELETE",owner:true});
  await json(await remove(),200);
  assert.equal((await remove()).status,404);
  assert.deepEqual(await read(),[]);
  await json(await write({from:"HND",published:true}),201);
  assert.equal((await read())[0].to,null);
  assert.equal(objects.size,0);
});

test("flight metadata validates carrier, number and model", async t => {
  const { send } = fixture(t);
  const path = "/api/photo-admin/flights";
  const create = (flightNumber, aircraft) => send(path, {
    owner: true, method: "POST", body: { from: "SEA", to: "HND", published: true, flightNumber, aircraft },
  });
  for (const number of ["AB", "1234", "ABC12", "AB12345", 123]) {
    assert.equal((await create(number)).status, 400);
  }
  assert.equal((await create("U21", "x".repeat(81))).status, 400);
  await json(await create("5j007", " A320 "), 201);
  const { flights } = await json(await send(path, { owner: true }), 200);
  assert.equal(flights[0].flightNumber, "5J007");
  assert.equal(flights[0].aircraft, "A320");
  assert.doesNotMatch(await (await send("/api/flights")).text(), /5J007|A320/);
});

test("public log keeps each published leg in editor order and shares globe routes", async t => {
  const { send } = fixture(t);
  const read = async () => json(await send("/api/flights?view=log"), 200);
  assert.deepEqual(await read(), { routes: [], entries: [] });
  const trip = { from: "SEA", to: "TPE", flightNumber: "BR0025", aircraft: "787", published: true };
  for (const body of [
    { ...trip, date: "2025-01-01" },
    { ...trip, date: "2025-01-03" },
    { ...trip, date: "2025-01-02", flightNumber: "CI001" },
    { ...trip, date: "2025-01-04", flightNumber: "UA999", aircraft: "A380", published: false },
    { from: "TPE", to: "SEA", published: true },
    { from: "HND", published: true },
  ]) {
    await json(await send("/api/photo-admin/flights", { method: "POST", owner: true, body }), 201);
  }
  const log = await read();
  assert.deepEqual(log.entries, [
    { route: 0, carrier: "BR", flightNumber: "BR0025", aircraft: "787" },
    { route: 0, carrier: "CI", flightNumber: "CI001", aircraft: "787" },
    { route: 0, carrier: "BR", flightNumber: "BR0025", aircraft: "787" },
    { route: 1, carrier: null, flightNumber: null, aircraft: null },
    { route: 2, carrier: null, flightNumber: null, aircraft: null },
  ]);
  assert.deepEqual(log.routes.map(r => [r.from.id, r.to?.id]), [
    ["SEA","TPE"], ["HND",undefined], ["TPE","SEA"],
  ]);
  assert.doesNotMatch(JSON.stringify(log), /2025-|UA999|A380|flown_on|created_at/);
});

test("oshikatsu collection photos stay separate from the main photography gallery", async (t) => {
  const { send } = fixture(t);
  const owner = (path, method = "GET", body) => send(`/api/photo-admin/${path}`, { owner: true, method, body });
  assert.deepEqual(await json(await send("/api/gallery?collection=oshikatsu"), 200), { photos: [] });
  assert.equal((await send("/api/gallery?collection=unknown")).status, 400);
  assert.equal((await owner("photos", "POST", uploadForm({ collection: "unknown", published: true }))).status, 400);

  const regular = await json(await owner("photos", "POST", uploadForm({ title: "Regular frame", published: true })), 201);
  const draftOshi = await json(await owner("photos", "POST", uploadForm({ title: "Oshi draft", collection: "oshikatsu", published: false })), 201);
  const pubOshi = await json(await owner("photos", "POST", uploadForm({ title: "Oshi public", collection: "oshikatsu", published: true })), 201);
  assert.equal(regular.collection, "photography");
  assert.equal(pubOshi.collection, "oshikatsu");

  const mainGallery = await json(await send("/api/gallery"), 200);
  assert.deepEqual(mainGallery.photos.map((photo) => photo.id), [regular.id]);
  const oshiGallery = await json(await send("/api/gallery?collection=oshikatsu"), 200);
  assert.deepEqual(oshiGallery.photos.map((photo) => photo.id), [pubOshi.id]);
  assert.equal((await send(draftOshi.src)).status, 404);

  await json(await owner("cover", "PUT", { photoId: pubOshi.id }), 200);
  const coverHref = async () => {
    const { photo } = await json(await send("/api/home-cover"), 200);
    assert.deepEqual(Object.keys(photo).sort(), ["alt", "collection", "id", "src"]);
    return photoHref(photo.id, photo.collection);
  };
  assert.equal(await coverHref(), "/oshikatsu/?photo=" + pubOshi.id);
  assert.equal(photoHref(regular.id), "/photography/?photo=" + regular.id);

  // Switching collection via PATCH moves the photo between public galleries.
  await json(await owner(`photos/${pubOshi.id}`, "PATCH", { ...pubOshi.details, collection: "photography", published: true }), 200);
  assert.deepEqual((await json(await send("/api/gallery?collection=oshikatsu"), 200)).photos, []);
  assert.equal((await json(await send("/api/gallery"), 200)).photos.length, 2);
  assert.equal(await coverHref(), "/photography/?photo=" + pubOshi.id);
});
test("shows keep dates private until published and never publish a linked album's drafts", async t => {
  const { send } = fixture(t);
  const owner = (path, method = "GET", body) => send("/api/photo-admin/" + path, {owner:true, method, body});
  const shows = async () => (await json(await send("/api/shows"), 200)).shows;
  for (const path of ["shows", "albums"]) {
    for (const method of ["GET", "POST"]) {
      assert.equal((await send("/api/photo-admin/" + path, { method })).status, 403);
    }
  }
  assert.equal((await send("/photo-admin/shows.html")).status, 404);
  assert.equal((await send("/photo-admin/shows.html", {owner:true})).status, 200);
  const album = await json(await owner("albums","POST",{name:"Concert",collection:"oshikatsu"}),201);
  const other = await json(await owner("albums","POST",{name:"Street"}),201);
  const data = {artist:"Band", venue:"Club", date:"2024-02-29", albumKey:album.id,
    instagram:"https://instagram.com/p/Concert42/?tracking=test", published:false};
  for (const invalid of [{date:"2023-02-29"}, {artist:" "}, {venue:""}, {published:1}, {instagram:"https://example.org/p/1"}]) {
    assert.equal((await owner("shows","POST",{...data,...invalid})).status,400);
  }
  assert.equal((await owner("shows","POST",{...data, albumKey:other.id})).status,409);
  const {id} = await json(await owner("shows","POST",data),201);
  assert.deepEqual(await shows(),[]);
  assert.equal((await owner("albums/"+album.id,"DELETE")).status,409);
  await json(await owner("shows/"+id,"PUT",{...data,published:true}),200);
  const [entry] = await shows();
  assert.equal(entry.instagram,"https://www.instagram.com/p/Concert42/");
  assert.equal(entry.albumKey,undefined);
  assert.equal(entry.album,undefined);
  const draft = await json(await owner("photos","POST",uploadForm({albumKey:album.id,collection:"oshikatsu"})),201);
  assert.equal((await shows())[0].album,undefined);
  assert.equal((await send(draft.src)).status,404);
  await json(await owner("photos/"+draft.id,"PATCH",{published:true}),200);
  assert.equal((await shows())[0].count,1);
  assert.equal((await shows())[0].album,album.publicId);
  await json(await owner("shows/"+id,"PUT",data),200);
  assert.deepEqual(await shows(),[]);
  await json(await owner("shows/"+id,"DELETE"),200);
  assert.equal((await owner("shows/"+id,"DELETE")).status,404);
  assert.equal((await send(draft.src)).status,200);
  assert.equal((await owner("albums/"+other.id,"DELETE")).status,200);
});

test("album URLs survive renaming, enforce collection boundaries and fall back from hidden covers", async t => {
  const { send } = fixture(t);
  const owner = (path, method = "GET", body) => send("/api/photo-admin/" + path, {owner:true,method,body});
  const collection = "oshikatsu";
  const album = await json(await owner("albums","POST",{name:"Gig",collection}),201);
  const albumKey = album.id;
  const api = "/api/albums?collection=oshikatsu";
  const detail = api + "&id=" + album.publicId;
  const list = async () => (await json(await send(api),200)).albums;
  const cover = photoId => owner("albums/"+albumKey+"/cover","PUT",{photoId,collection});
  assert.deepEqual(await list(),[]);
  assert.equal((await send(detail)).status,404);
  assert.equal((await owner("photos","POST",uploadForm({albumKey}))).status,409);
  const regular = await json(await owner("photos","POST",uploadForm({published:true})),201);
  assert.equal((await owner("bulk","POST",{action:"move",ids:[regular.id],albumKey})).status,409);
  const save = async published => json(await owner("photos","POST",uploadForm({albumKey,collection,published})),201);
  const a = await save(true), b = await save(true), draft = await save(false);
  assert.equal((await cover(regular.id)).status,400);
  assert.equal((await cover(draft.id)).status,400);
  assert.equal((await cover(a.id)).status,200);
  assert.deepEqual(await list(),[{name:"Gig",count:2,cover:a.id,id:album.publicId}]);
  assert.equal((await send("/api/albums?id="+album.publicId)).status,404);
  assert.deepEqual(await json(await send("/api/albums"),200),{albums:[]});
  await json(await owner("albums/"+albumKey,"PATCH",{name:"Renamed"}),200);
  const page = await json(await send(detail),200);
  assert.equal(page.name,"Renamed");
  assert.deepEqual(page.photos.map(p=>p.id).sort(),[a.id,b.id].sort());
  assert.ok(!JSON.stringify(page).includes(albumKey));
  assert.equal((await owner("albums/"+albumKey,"DELETE")).status,409);
  await json(await owner("photos/"+a.id,"PATCH",{published:false}),200);
  assert.equal((await list())[0].cover,b.id);
  assert.equal((await cover(null)).status,200);
  await json(await owner("photos/"+b.id,"PATCH",{published:true,albumKey:null}),200);
  assert.equal((await send(detail)).status,404);
  assert.deepEqual(await list(),[]);
});

test("an existing mixed album migrates without exposing the other collection or private frames", async t => {
  const { send } = fixture(t, sql => {
    sql.exec("INSERT INTO albums (id, name) VALUES ('legacy','Old album')");
    const insert = sql.prepare("INSERT INTO photographs (id, details, width, height, published, album_id) VALUES (?, ?, 2, 2, ?, 'legacy')");
    insert.run("regular", "{}", 1);
    insert.run("live", JSON.stringify({collection:"oshikatsu"}), 1);
    insert.run("private", "{}", 0);
  });
  for (const [collection, cover] of [["photography","regular"],["oshikatsu","live"]]) {
    const path = "/api/albums?collection=" + collection;
    const {albums} = await json(await send(path), 200);
    assert.equal(albums.length, 1);
    assert.equal(albums[0].count, 1);
    assert.equal(albums[0].cover, cover);
    assert.match(albums[0].id, /^[a-f0-9]{24}$/);
    const again = await json(await send(path), 200);
    assert.equal(again.albums[0].id, albums[0].id);
    const {photos} = await json(await send(path+"&id="+albums[0].id), 200);
    assert.deepEqual(photos.map(row=>row.id), [cover]);
  }
});

test("retired Year in Review assets are unavailable to both anonymous and owner requests", async t => {
  const { send } = fixture(t);
  for (const path of ["/photo-admin/review.html", "/photo-admin/review.js"]) {
    assert.equal((await send(path)).status, 404);
    assert.equal((await send(path, { owner: true })).status, 404);
  }
  const library = await send("/photo-admin/", { owner: true });
  assert.doesNotMatch(await library.text(), /review\.html|年度回顧/);
  const journal = await send("/journal/");
  assert.doesNotMatch(await journal.text(), /photo-admin\/review|trip-preview|Evening walks/);
  const built = readFileSync(new URL("../dist/server/index.js", import.meta.url), "utf8");
  assert.doesNotMatch(built, /\/photo-admin\/review\.(?:html|js)/);
});

test("initial share HTML follows public collection, membership, cover and publication changes", async t => {
  const { send } = fixture(t);
  const owner = (path, body, method = "POST") => send("/api/photo-admin/" + path, { owner: true, method, body });
  const collection = "oshikatsu";
  const album = await json(await owner("albums", { name: "Live & Loud", collection }), 201);
  const href = albumHref(album.publicId, collection);
  const upload = options => owner("photos", uploadForm(options)).then(response => json(response, 201));
  const regular = await upload({ published: true, alt: 'Sunset over water', title: '日落 "<海>" & $&' });
  const member = { collection, albumKey: album.id };
  const first = await upload({ ...member, title: "First frame" });
  const second = await upload({ ...member, title: "Second frame", published: true });
  const single = photoHref(first.id, collection);
  const inside = photoLink(origin + href, first.id).slice(origin.length);
  const head = async (path, asOwner = false) => {
    const response = await send(path, { owner: asOwner });
    assert.equal(response.status, 200);
    const html = (await response.text()).split("</head>")[0];
    if (html.includes('property="og:image"')) assert.match(response.headers.get("cache-control"), /no-store/);
    assert.ok(!html.includes(album.id));
    return html;
  };
  const fallback = async path => {
    const page = await head(path.split("?")[0]);
    assert.ok(await head(path) === page, "expected site metadata for " + path);
  };
  const preview = async (path, title, photo) => {
    const html = await head(path + "&utm_source=test");
    for (const [property, value] of Object.entries({
      "og:title": title, "og:url": origin + path.replaceAll("&", "&amp;"), "og:image": origin + photo.src,
      "og:image:width": "2", "og:image:height": "2",
      "og:image:alt": photo.alt,
    })) {
      const tags = html.match(new RegExp('<meta property="' + property + '"[^>]*>', "g"));
      assert.equal(tags?.length, 1, property);
      assert.ok(tags[0].includes('content="' + value + '"'), tags[0]);
    }
    assert.equal((await send(photo.src)).status, 200);
  };
  await preview(photoHref(regular.id), "日落 &quot;&lt;海&gt;&quot; &amp; $&amp;", regular);
  await fallback(photoHref(regular.id, collection));
  await fallback(albumHref(album.publicId, "photography"));
  await fallback("/album/?collection=oshikatsu");
  await fallback(href + "&photo=");
  await fallback(photoHref(crypto.randomUUID()));
  assert.doesNotMatch(await head(single, true), /First frame|og:image/);
  await fallback(single);
  await fallback(inside);
  await json(await owner("photos/" + first.id, { ...first.details, published: true }, "PATCH"), 200);
  await json(await owner("albums/" + album.id + "/cover", { collection, photoId: first.id }, "PUT"), 200);
  await preview(single, "First frame", first);
  await preview(inside, "First frame", first);
  await preview(href, "Live &amp; Loud", first);
  await json(await owner("albums/" + album.id, { name: "新名" }, "PATCH"), 200);
  await preview(href, "新名", first);
  await json(await owner("cover", { photoId: first.id }, "PUT"), 200);
  await json(await owner("photos/" + first.id, { ...first.details, published: true, albumKey: null }, "PATCH"), 200);
  await fallback(inside);
  await preview(href, "新名", second);
  assert.equal((await json(await send("/api/home-cover"), 200)).photo.id, first.id);
  await preview(single, "First frame", first);
  await head(single, true);
  await json(await owner("photos/" + first.id, { ...first.details, published: false }, "PATCH"), 200);
  await fallback(single);
  assert.equal((await send(first.src)).status, 404);
  assert.equal((await json(await send("/api/home-cover"), 200)).photo, null);
  await preview(href, "新名", second);
  await json(await owner("photos/" + second.id, { ...second.details, published: false }, "PATCH"), 200);
  await fallback(href);
});

test("owner inventory and separate media restore the library to fresh isolated bindings", async t => {
  const source = fixture(t), restored = fixture(t);
  const path = "/api/photo-admin/export";
  const write = (key, body, method = "POST") => source.send("/api/photo-admin/" + key, {owner:true, method, body});
  const album = await json(await write("albums", {name:"Backup sample"}), 201);
  const photo = await json(await write("photos", uploadForm({albumKey:album.id, published:true})), 201);
  const draft = await json(await write("photos", uploadForm()), 201);
  await json(await write("cover", {photoId:photo.id}, "PUT"), 200);
  await json(await write("albums/" + album.id + "/cover", {photoId:photo.id, collection:"photography"}, "PUT"), 200);
  await json(await write("albums/presentation", {collection:"photography", items:[{id:album.id, description:"Backup note"}]}, "PUT"), 200);
  source.sql.exec(`INSERT INTO flights (id, departure, arrival, flown_on) VALUES ('sample', 'SEA', 'SFO', '2025-01-01');
    INSERT INTO live_shows (id, show_date, artist, venue) VALUES ('show', '2025-01-01', 'Sample', 'Hall')`);
  await json(await write("trips", {
    title: "Backup trip",
    published: true,
    items: [
      { kind: "flight", flightId: "sample" },
      { kind: "album", albumKey: album.id, collection: "photography" },
    ],
  }, "POST"), 201);
  const response = await source.send(path, {owner:true});
  assert.match(response.headers.get("Cache-Control"), /no-store/);
  const { records, media, missing, scannedBucket } = await json(response, 200);
  assert.equal((await source.send(path)).status, 403);
  assert.equal(scannedBucket, true);
  assert.deepEqual(missing, []);
  assert.equal(media.length, 4);
  for (const {key, size} of media) {
    const item = structuredClone(source.objects.get(key));
    assert.equal(item.body.byteLength, size);
    restored.objects.set(key, item);
  }
  for (const table of ["albums", "photographs", "photo_settings", "album_covers", "album_presentation", "flights", "live_shows", "trips", "trip_items"]) {
    const columns = restored.sql.prepare("PRAGMA table_info(" + table + ")").all().map(col => col.name);
    const insert = restored.sql.prepare("INSERT INTO " + table + " VALUES (" + columns.map(() => "?").join() + ")");
    for (const row of records[table]) insert.run(...columns.map(name => row[name]));
  }
  const copy = await json(await restored.send(path, {owner:true}), 200);
  assert.deepEqual(copy.records, records);
  assert.deepEqual(copy.media, media);
  assert.equal((await restored.send(draft.src)).status, 404);
  assert.equal((await json(await restored.send("/api/home-cover"), 200)).photo.id, photo.id);
  const restoredAlbums = (await json(await restored.send("/api/albums"), 200)).albums;
  assert.equal(restoredAlbums[0].cover, photo.id);
  assert.equal(restoredAlbums[0].description, "Backup note");
  const restoredTrips = (await json(await restored.send("/api/trips"), 200)).trips;
  assert.equal(restoredTrips.length, 1);
  assert.equal(restoredTrips[0].title, "Backup trip");
  assert.equal(restoredTrips[0].items.length, 1);
  assert.equal(restoredTrips[0].items[0].kind, "album");
  assert.deepEqual(Buffer.from(await (await restored.send(photo.src)).arrayBuffer()), image);
  restored.objects.delete(photo.id + "/thumb");
  restored.objects.set(crypto.randomUUID() + "/display", source.objects.get(photo.id + "/display"));
  const drift = await json(await restored.send(path, {owner:true}), 200);
  assert.deepEqual(drift.missing, [photo.id + "/thumb"]);
  assert.equal(drift.media.filter(item => item.orphan).length, 1);
});

test("album presentation stores per-collection order and plain-text descriptions atomically", async t => {
  const { send, sql } = fixture(t, legacySql => {
    legacySql.exec("INSERT INTO albums (id, name) VALUES ('00000000-0000-4000-8000-000000000001', 'Mixed Legacy')");
    const insert = legacySql.prepare("INSERT INTO photographs (id, details, width, height, published, album_id, created_at) VALUES (?, ?, 2, 2, 1, '00000000-0000-4000-8000-000000000001', ?)");
    insert.run("10000000-0000-4000-8000-000000000001", "{}", "2024-01-01 00:00:00");
    insert.run("10000000-0000-4000-8000-000000000002", JSON.stringify({ collection: "oshikatsu" }), "2024-01-02 00:00:00");
  });
  const owner = (path, method = "GET", body) => send("/api/photo-admin/" + path, { owner: true, method, body });
  const mixedId = "00000000-0000-4000-8000-000000000001";

  // Anonymous writes are rejected.
  assert.equal((await send("/api/photo-admin/albums/presentation", {
    method: "PUT", body: { collection: "photography", items: [] },
  })).status, 403);

  const alpha = await json(await owner("albums", "POST", { name: "Alpha", collection: "photography" }), 201);
  const beta = await json(await owner("albums", "POST", { name: "Beta", collection: "photography" }), 201);
  const concert = await json(await owner("albums", "POST", { name: "Live Night", collection: "oshikatsu" }), 201);
  const emptyAlbum = await json(await owner("albums", "POST", { name: "Temp Empty", collection: "photography" }), 201);

  const pAlpha = await json(await owner("photos", "POST", uploadForm({ albumKey: alpha.id, published: true })), 201);
  const pBeta = await json(await owner("photos", "POST", uploadForm({ albumKey: beta.id, published: true })), 201);
  const pConcert = await json(await owner("photos", "POST", uploadForm({ albumKey: concert.id, collection: "oshikatsu", published: true })), 201);
  // Ensure deterministic timestamps so default order is Beta > Alpha > Mixed Legacy.
  sql.prepare("UPDATE photographs SET created_at = '2025-01-01 00:00:00' WHERE id = ?").run(pAlpha.id);
  sql.prepare("UPDATE photographs SET created_at = '2025-02-01 00:00:00' WHERE id = ?").run(pBeta.id);

  // Default order preserved when no presentation is configured.
  const defaultPhoto = (await json(await send("/api/albums?collection=photography"), 200)).albums;
  assert.deepEqual(defaultPhoto.map(a => a.name), ["Beta", "Alpha", "Mixed Legacy"]);
  assert.equal(defaultPhoto[0].description, undefined);

  // Validation errors: invalid collection, duplicate IDs, >180 chars, unknown album, collection mismatch.
  assert.equal((await owner("albums/presentation", "PUT", { collection: "invalid", items: [] })).status, 400);
  assert.equal((await owner("albums/presentation", "PUT", { collection: "photography", items: [{ id: alpha.id }, { id: alpha.id }] })).status, 400);
  assert.equal((await owner("albums/presentation", "PUT", { collection: "photography", items: [{ id: alpha.id, description: "x".repeat(181) }] })).status, 400);
  assert.equal((await owner("albums/presentation", "PUT", { collection: "photography", items: [{ id: alpha.id, description: 42 }] })).status, 400);
  assert.equal((await owner("albums/presentation", "PUT", { collection: "photography", items: [{ id: crypto.randomUUID(), description: "Missing" }] })).status, 404);
  assert.equal((await owner("albums/presentation", "PUT", { collection: "photography", items: [{ id: concert.id, description: "Wrong collection" }] })).status, 409);

  // Save order & plain-text descriptions for photography (leaving Beta unordered to test stable fallback).
  const xss = "<script>alert(1)</script> & morning light";
  await json(await owner("albums/presentation", "PUT", {
    collection: "photography",
    items: [
      { id: mixedId, description: "  Photo side note  " },
      { id: alpha.id, description: xss },
      { id: emptyAlbum.id, description: "Will cascade on delete" },
    ],
  }), 200);

  // Save independent order & description for oshikatsu on the same legacy mixed album.
  await json(await owner("albums/presentation", "PUT", {
    collection: "oshikatsu",
    items: [
      { id: concert.id, description: null },
      { id: mixedId, description: "Concert side note" },
    ],
  }), 200);

  const orderedPhoto = (await json(await send("/api/albums?collection=photography"), 200)).albums;
  assert.deepEqual(orderedPhoto.map(a => a.name), ["Mixed Legacy", "Alpha", "Beta"]);
  assert.equal(orderedPhoto[0].description, "Photo side note");
  assert.equal(orderedPhoto[1].description, xss);
  assert.equal(orderedPhoto[1].id, alpha.publicId);
  assert.equal(orderedPhoto[1].cover, pAlpha.id);
  assert.equal(orderedPhoto[2].description, undefined);

  const detailAlpha = await json(await send("/api/albums?collection=photography&id=" + alpha.publicId), 200);
  assert.equal(detailAlpha.description, xss);
  assert.deepEqual(detailAlpha.photos.map(p => p.id), [pAlpha.id]);

  const orderedOshi = (await json(await send("/api/albums?collection=oshikatsu"), 200)).albums;
  assert.deepEqual(orderedOshi.map(a => a.name), ["Live Night", "Mixed Legacy"]);
  assert.equal(orderedOshi[0].description, undefined);
  assert.equal(orderedOshi[1].description, "Concert side note");
  assert.equal(orderedOshi[0].cover, pConcert.id);

  // Deleting an empty album cascades its album_presentation row.
  await json(await owner("albums/" + emptyAlbum.id, "DELETE"), 200);
  const cascaded = sql.prepare("SELECT * FROM album_presentation WHERE album_id = ?").all(emptyAlbum.id);
  assert.equal(cascaded.length, 0);

  // Withdrawing last public photo hides album from public list and detail.
  await json(await owner("photos/" + pAlpha.id, "PATCH", { published: false }), 200);
  const afterWithdraw = (await json(await send("/api/albums?collection=photography"), 200)).albums;
  assert.deepEqual(afterWithdraw.map(a => a.name), ["Mixed Legacy", "Beta"]);
  assert.equal((await send("/api/albums?collection=photography&id=" + alpha.publicId)).status, 404);

  // Re-publishing restores it in its saved position with its description.
  await json(await owner("photos/" + pAlpha.id, "PATCH", { published: true }), 200);
  const afterRestore = (await json(await send("/api/albums?collection=photography"), 200)).albums;
  assert.deepEqual(afterRestore.map(a => a.name), ["Mixed Legacy", "Alpha", "Beta"]);
  assert.equal(afterRestore[1].description, xss);

  // Resetting photography does not touch oshikatsu.
  await json(await owner("albums/presentation", "PUT", { collection: "photography", reset: true }), 200);
  const afterReset = (await json(await send("/api/albums?collection=photography"), 200)).albums;
  assert.deepEqual(afterReset.map(a => a.name), ["Beta", "Alpha", "Mixed Legacy"]);
  assert.equal(afterReset.some(a => a.description), false);
  const oshiStillSet = (await json(await send("/api/albums?collection=oshikatsu"), 200)).albums;
  assert.equal(oshiStillSet[1].description, "Concert side note");
});

test("trips enforce foreign keys, privacy, repeated routes, source withdrawal and non-destructive deletion", async t => {
  const { send } = fixture(t);
  const owner = (path, method = "GET", body) => send("/api/photo-admin/" + path, { owner: true, method, body });
  const publicTrips = async () => (await json(await send("/api/trips"), 200)).trips;

  // Admin UI assets are owner-only; anonymous API writes are forbidden.
  for (const path of ["/photo-admin/trips.html", "/photo-admin/trips.js"]) {
    assert.equal((await send(path)).status, 404);
    assert.equal((await send(path, { owner: true })).status, 200);
  }
  assert.equal((await send("/api/photo-admin/trips")).status, 403);
  assert.equal((await send("/api/photo-admin/trips", { method: "POST", body: { title: "Anon", published: true, items: [] } })).status, 403);
  assert.deepEqual(await publicTrips(), []);

  // Two distinct legs on the same SEA -> HND route with private dates.
  const leg1 = await json(await owner("flights", "POST", {
    from: "SEA", to: "HND", date: "2025-03-01", flightNumber: "NH177", aircraft: "787-9", published: true,
  }), 201);
  const leg2 = await json(await owner("flights", "POST", {
    from: "SEA", to: "HND", date: "2025-04-01", flightNumber: "NH177", aircraft: "787-9", published: true,
  }), 201);
  const photoAlbum = await json(await owner("albums", "POST", { name: "Tokyo Walk", collection: "photography" }), 201);
  const oshiAlbum = await json(await owner("albums", "POST", { name: "Arena Live", collection: "oshikatsu" }), 201);
  const frame = await json(await owner("photos", "POST", uploadForm({ albumKey: photoAlbum.id, published: true })), 201);

  // Validation checks: title, published, duplicate leg, duplicate album, missing FK, collection mismatch.
  assert.equal((await owner("trips", "POST", { title: " ", published: false, items: [] })).status, 400);
  assert.equal((await owner("trips", "POST", { title: "Bad pub", published: 1, items: [] })).status, 400);
  assert.equal((await owner("trips", "POST", { title: "Dup leg", published: false, items: [
    { kind: "flight", flightId: leg1.id }, { kind: "flight", flightId: leg1.id },
  ] })).status, 400);
  assert.equal((await owner("trips", "POST", { title: "Dup album", published: false, items: [
    { kind: "album", albumKey: photoAlbum.id, collection: "photography" },
    { kind: "album", albumKey: photoAlbum.id, collection: "photography" },
  ] })).status, 400);
  assert.equal((await owner("trips", "POST", { title: "Missing leg", published: false, items: [
    { kind: "flight", flightId: crypto.randomUUID() },
  ] })).status, 404);
  assert.equal((await owner("trips", "POST", { title: "Wrong col", published: false, items: [
    { kind: "album", albumKey: oshiAlbum.id, collection: "photography" },
  ] })).status, 409);

  // Draft trip stays private.
  const created = await json(await owner("trips", "POST", {
    title: "Spring Tokyo",
    published: false,
    items: [
      { kind: "flight", flightId: leg1.id },
      { kind: "album", albumKey: photoAlbum.id, collection: "photography" },
      { kind: "flight", flightId: leg2.id },
    ],
  }), 201);
  assert.deepEqual(await publicTrips(), []);

  // Publish trip: exposes repeated-route distinct legs & public album link without private dates or internal IDs.
  await json(await owner("trips/" + created.id, "PUT", {
    title: "Spring Tokyo",
    published: true,
    items: [
      { kind: "flight", flightId: leg1.id },
      { kind: "album", albumKey: photoAlbum.id, collection: "photography" },
      { kind: "flight", flightId: leg2.id },
    ],
  }), 200);
  const live = await publicTrips();
  assert.equal(live.length, 1);
  assert.equal(live[0].id, created.id);
  assert.equal(live[0].title, "Spring Tokyo");
  assert.equal(live[0].items.length, 3);
  assert.deepEqual(live[0].items[0], {
    kind: "flight",
    from: { id: "SEA", city: "Seattle" },
    to: { id: "HND", city: "Tokyo" },
  });
  assert.deepEqual(live[0].items[1], {
    kind: "album",
    album: photoAlbum.publicId,
    collection: "photography",
    name: "Tokyo Walk",
    count: 1,
  });
  assert.deepEqual(live[0].items[2], live[0].items[0]);
  const serialized = JSON.stringify(live);
  for (const secret of ["2025-03-01", "2025-04-01", leg1.id, leg2.id, photoAlbum.id]) {
    assert.ok(!serialized.includes(secret), "public trip leaked " + secret);
  }

  // Withdrawing leg1 removes only leg1; leg2 remains visible.
  await json(await owner("flights/" + leg1.id, "PUT", {
    from: "SEA", to: "HND", date: "2025-03-01", flightNumber: "NH177", aircraft: "787-9", published: false,
  }), 200);
  const afterLeg1Withdraw = await publicTrips();
  assert.equal(afterLeg1Withdraw[0].items.length, 2);
  assert.deepEqual(afterLeg1Withdraw[0].items.map(i => i.kind), ["album", "flight"]);

  // Withdrawing last public photo removes the album item.
  await json(await owner("photos/" + frame.id, "PATCH", { published: false }), 200);
  const afterAlbumWithdraw = await publicTrips();
  assert.equal(afterAlbumWithdraw[0].items.length, 1);
  assert.equal(afterAlbumWithdraw[0].items[0].kind, "flight");

  // Withdrawing leg2 leaves 0 visible items -> entire trip is omitted from /api/trips.
  await json(await owner("flights/" + leg2.id, "PUT", {
    from: "SEA", to: "HND", date: "2025-04-01", flightNumber: "NH177", aircraft: "787-9", published: false,
  }), 200);
  assert.deepEqual(await publicTrips(), []);

  // Re-publishing leg2 and frame restores visibility.
  await json(await owner("flights/" + leg2.id, "PUT", {
    from: "SEA", to: "HND", date: "2025-04-01", flightNumber: "NH177", aircraft: "787-9", published: true,
  }), 200);
  await json(await owner("photos/" + frame.id, "PATCH", { published: true }), 200);
  assert.equal((await publicTrips())[0].items.length, 2);

  // Deleting the trip does NOT delete source flights or albums.
  await json(await owner("trips/" + created.id, "DELETE"), 200);
  assert.equal((await owner("trips/" + created.id, "DELETE")).status, 404);
  assert.deepEqual(await publicTrips(), []);
  assert.equal((await json(await owner("flights"), 200)).flights.length, 2);
  assert.equal((await json(await owner("albums"), 200)).albums.length, 2);
});

test("album presentation rejects empty lists, preserves omitted descriptions, and handles >100 albums within D1 param limits", async t => {
  const { send, sql } = fixture(t);
  const owner = (path, method = "GET", body) => send("/api/photo-admin/" + path, { owner: true, method, body });

  const first = await json(await owner("albums", "POST", { name: "First", collection: "photography" }), 201);
  const second = await json(await owner("albums", "POST", { name: "Second", collection: "photography" }), 201);
  await json(await owner("photos", "POST", uploadForm({ albumKey: first.id, published: true })), 201);
  await json(await owner("photos", "POST", uploadForm({ albumKey: second.id, published: true })), 201);

  await json(await owner("albums/presentation", "PUT", {
    collection: "photography",
    items: [
      { id: first.id, description: "First note" },
      { id: second.id, description: "Second note" },
    ],
  }), 200);

  // Empty items list must be rejected and must NOT act as reset.
  assert.equal((await owner("albums/presentation", "PUT", { collection: "photography", items: [] })).status, 400);
  const afterEmpty = (await json(await send("/api/albums?collection=photography"), 200)).albums;
  assert.deepEqual(afterEmpty.map(a => [a.name, a.description]), [["First", "First note"], ["Second", "Second note"]]);

  // A stale/partial list omitting `first` must preserve `first`'s description and place it after ordered items.
  await json(await owner("albums/presentation", "PUT", {
    collection: "photography",
    items: [{ id: second.id, description: "Second updated" }],
  }), 200);
  const afterPartial = (await json(await send("/api/albums?collection=photography"), 200)).albums;
  assert.deepEqual(afterPartial.map(a => [a.name, a.description]), [["Second", "Second updated"], ["First", "First note"]]);

  // Saving >100 albums stays under D1's 100-parameter limit per statement.
  const bulkIds = [];
  const insertAlbum = sql.prepare("INSERT INTO albums (id, name, collection, public_id) VALUES (?, ?, 'photography', lower(hex(randomblob(12))))");
  for (let i = 0; i < 105; i++) {
    const id = crypto.randomUUID();
    insertAlbum.run(id, `Bulk ${String(i).padStart(3, "0")}`);
    bulkIds.push(id);
  }
  const saved = await json(await owner("albums/presentation", "PUT", {
    collection: "photography",
    items: bulkIds.map((id, i) => ({ id, description: i === 0 ? "Lead bulk" : "" })),
  }), 200);
  assert.equal(saved.count, 105);
});

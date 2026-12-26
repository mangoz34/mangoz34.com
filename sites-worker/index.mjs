const fields = {
  title: 120, alt: 240, caption: 1000, location: 120, album: 80, takenAt: 30,
  camera: 100, lens: 120, focalLength: 40, aperture: 40, shutter: 40, iso: 40,
};
const exifFields = ["camera", "lens", "focalLength", "aperture", "shutter", "iso"];
const idPattern = "[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}";
const mediaPath = new RegExp(`^/photo-media/(${idPattern})/(thumb|display)(?:\\.webp)?$`);
const editPath = new RegExp(`^/api/photo-admin/photos/(${idPattern})$`);
const albumPath = /^\/api\/photo-admin\/albums\/([0-9a-f-]{32,36})$/;
const noCache = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
const maxBody = 5 * 1024 * 1024;

class RequestError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

function json(data, status = 200) {
  return Response.json(data, { status, headers: noCache });
}

function isOwner(request, env) {
  const owner = env.PHOTO_ADMIN_EMAIL?.trim().toLowerCase();
  const email = request.headers.get("oai-authenticated-user-email")?.trim().toLowerCase();
  return Boolean(owner && email === owner && request.headers.get("oai-authenticated-user-id"));
}

const collections = new Set(["photography", "oshikatsu"]);

function parseCollection(value, fallback = "photography") {
  if (value == null || value === "") return fallback;
  if (typeof value !== "string" || !collections.has(value)) {
    throw new RequestError("Invalid collection.");
  }
  return value;
}

function details(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new RequestError("Invalid photo details.");
  }
  const result = {};
  for (const [name, limit] of Object.entries(fields)) {
    const value = input[name];
    if (value == null) continue;
    if (typeof value !== "string" || value.trim().length > limit) {
      throw new RequestError(`Invalid ${name}.`);
    }
    if (value.trim()) result[name] = value.trim();
  }
  if (Object.hasOwn(input, "collection")) {
    const collection = parseCollection(input.collection);
    if (collection === "oshikatsu") result.collection = "oshikatsu";
  }
  return result;
}

function dto(row, admin = false) {
  const info = JSON.parse(row.details);
  const { album, title, alt, caption, location, takenAt } = info;
  const collection = info.collection === "oshikatsu" ? "oshikatsu" : "photography";
  const exif = Object.fromEntries(exifFields.filter((name) => info[name]).map((name) => [name, info[name]]));
  const base = `/photo-media/${row.id}`;
  const photo = {
    id: row.id, width: row.width, height: row.height, alt: alt || title || (location ? `Photograph in ${location}` : "Photograph"),
    src: `${base}/display`, thumbnailSrc: `${base}/thumb`,
    albumId: row.album_name ?? album, title, caption, location, takenAt, exif,
  };
  return admin ? { ...photo, collection, details: info, albumKey: row.album_id ?? null, createdAt: row.created_at, published: row.published === 1 } : photo;
}

async function listPhotos(env, admin, collection = "photography") {
  const filter = admin
    ? ""
    : collection === "oshikatsu"
      ? "WHERE p.published = 1 AND json_extract(p.details, '$.collection') = 'oshikatsu'"
      : "WHERE p.published = 1 AND COALESCE(json_extract(p.details, '$.collection'), 'photography') != 'oshikatsu'";
  const { results } = await env.DB.prepare(
    `SELECT p.*, a.name AS album_name FROM photographs p LEFT JOIN albums a ON a.id = p.album_id ${filter} ORDER BY p.created_at DESC, p.id DESC`,
  ).all();
  return json({ photos: results.map((row) => dto(row, admin)) });
}

async function bodyJson(request, limit = 8192) {
  assertSize(request, limit);
  let input;
  try {
    const text = await request.text();
    if (text.length > limit) throw new RequestError("Request is too large.", 413);
    input = JSON.parse(text);
  } catch (error) {
    if (error instanceof RequestError) throw error;
    throw new RequestError("Invalid request.");
  }
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new RequestError("Invalid request.");
  return input;
}

const flightPath = new RegExp(`^/api/photo-admin/flights/(${idPattern})$`);

async function listFlights(env, admin, individual = false) {
  if (admin) {
    const { results } = await env.DB.prepare(
      'SELECT id, departure AS "from", arrival AS "to", flown_on AS date, flight_number AS flightNumber, aircraft, published FROM flights ORDER BY flown_on DESC, created_at DESC, rowid DESC',
    ).all();
    return json({ airlines: airlineNames, flights: results.map(row => ({ ...row, published: row.published === 1 })) });
  }

  function airport(code) {
    const [city, , lat, lon] = airportIndex[code];
    return { id: code, label: code, city, lat, lon };
  }

  // Match the editor's order without exposing dates or private IDs.
  if (individual) {
    const { results } = await env.DB.prepare(
      `SELECT departure, arrival, flight_number AS flightNumber, aircraft
       FROM flights WHERE published = 1
       ORDER BY flown_on DESC, created_at DESC, rowid DESC`,
    ).all();
    const routes = [];
    const indices = new Map();
    const entries = results.map(({ departure, arrival, flightNumber, aircraft }) => {
      const key = departure + (arrival ?? "");
      if (!indices.has(key)) {
        indices.set(key, routes.length);
        routes.push({ from: airport(departure), to: arrival ? airport(arrival) : undefined });
      }
      return {
        route: indices.get(key),
        carrier: arrival ? flightNumber?.slice(0, 2) ?? null : null,
        flightNumber: arrival ? flightNumber : null,
        aircraft: arrival ? aircraft : null,
      };
    });
    return json({ routes, entries });
  }

  // Keep the aggregate response available for existing clients.
  const { results } = await env.DB.prepare(
    `SELECT departure, arrival, COUNT(*) AS count,
            GROUP_CONCAT(DISTINCT SUBSTR(flight_number, 1, 2)) AS carriers
     FROM flights WHERE published = 1 GROUP BY departure, arrival
     ORDER BY count DESC, departure, arrival`,
  ).all();
  return json({ routes: results.map(({ departure, arrival, count, carriers }) => ({
    from: airport(departure), to: arrival ? airport(arrival) : null, count,
    carriers: arrival && carriers ? carriers.split(",").sort() : [],
  })) });
}

function flightDetails(input) {
  const date = input.date === "" ? null : input.date ?? null;
  if (date !== null && (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)
      || !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date)) {
    throw new RequestError("請確認飛行日期。");
  }
  const raw = input.flightNumber ?? "";
  if (typeof raw !== "string" || (raw && !/^(?![0-9]{2})[a-zA-Z0-9]{2}[0-9]{1,4}$/.test(raw))) {
    throw new RequestError("請輸入航空公司兩碼和 1 至 4 位航班數字。");
  }
  return { date, flightNumber: raw.toUpperCase() || null };
}

async function writeFlight(request, env, id) {
  if (request.method === "DELETE") {
    const deleted = await env.DB.prepare("DELETE FROM flights WHERE id = ? RETURNING id").bind(id).first();
    if (!deleted) throw new RequestError("找不到這筆紀錄。", 404);
    return json(deleted);
  }

  const input = await bodyJson(request);
  const airport = value => {
    const code = typeof value === "string" ? value.trim().toUpperCase() : "";
    if (!Object.hasOwn(airportIndex, code)) throw new RequestError("請選擇有效的三碼機場代號。");
    return code;
  };
  const from = airport(input.from);
  const to = input.to == null || input.to === "" ? null : airport(input.to);
  if (from === to) throw new RequestError("出發與抵達機場不能相同。");
  const { date, flightNumber } = flightDetails(input);
  if (input.aircraft != null && (typeof input.aircraft !== "string" || input.aircraft.length > 80)) {
    throw new RequestError("機型請填寫 80 字以內。");
  }
  const aircraft = input.aircraft?.trim() || null;
  if (typeof input.published !== "boolean") throw new RequestError("請確認公開狀態。");
  const args = [from, to, date, flightNumber, aircraft, Number(input.published), id ?? crypto.randomUUID()];
  const query = id
    ? "UPDATE flights SET departure = ?, arrival = ?, flown_on = ?, flight_number = ?, aircraft = ?, published = ? WHERE id = ? RETURNING id"
    : "INSERT INTO flights (departure, arrival, flown_on, flight_number, aircraft, published, id) VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id";
  const result = await env.DB.prepare(query).bind(...args).first();
  if (!result) throw new RequestError("找不到這筆紀錄。", 404);
  return json(result, id ? 200 : 201);
}

const showPath = new RegExp(`^/api/photo-admin/shows/(${idPattern})$`);
const albumCoverPath = /^\/api\/photo-admin\/albums\/([0-9a-f-]{32,36})\/cover$/;
const photoCollection = "COALESCE(json_extract(p.details, '$.collection'), 'photography')";

function checkAlbum(album, collection) {
  if (album?.collection && album.collection !== collection) {
    throw new RequestError("照片與相簿分類不同，請選擇相同分類的相簿。", 409);
  }
}

// Existing public photos already expose the album name. Assign only missing
// random links, without changing membership or publication. Concurrent first
// reads cannot replace an identifier that has already been shared.
async function initializeAlbumLinks(env) {
  const pending = await env.DB.prepare("SELECT 1 FROM albums WHERE public_id IS NULL LIMIT 1").first();
  if (!pending) return;
  await env.DB.prepare(`UPDATE albums SET public_id = lower(hex(randomblob(12)))
    WHERE public_id IS NULL AND id IN (SELECT id FROM albums WHERE public_id IS NULL LIMIT 100)
    RETURNING id`).all();
}

async function publicAlbums(env, params) {
  const collection = parseCollection(params.get("collection"));
  const key = params.get("id");
  if (key !== null) {
    if (!/^[a-f0-9]{24}$/.test(key)) throw new RequestError("Album not found.", 404);
    const { results } = await env.DB.prepare(`SELECT p.*, a.name AS album_name,
      COALESCE(ap.description, '') AS album_description
      FROM albums a JOIN photographs p ON p.album_id = a.id
      LEFT JOIN album_presentation ap ON ap.album_id = a.id AND ap.collection = ?
      WHERE a.public_id = ? AND p.published = 1 AND ${photoCollection} = ?
      ORDER BY p.created_at DESC, p.id DESC`).bind(collection, key, collection).all();
    if (!results.length) throw new RequestError("Album not found.", 404);
    const description = results[0].album_description;
    return json({
      name: results[0].album_name,
      ...(description ? { description } : {}),
      photos: results.map(row => dto(row)),
    });
  }
  await initializeAlbumLinks(env);
  // Only published members participate, including when the chosen cover moves or goes private.
  const { results } = await env.DB.prepare(`WITH visible AS (
    SELECT a.public_id AS id, a.name, p.id AS cover,
      COALESCE(ap.description, '') AS description,
      ap.position AS position,
      count(*) OVER (PARTITION BY a.id) AS count,
      max(p.created_at) OVER (PARTITION BY a.id) AS latest,
      row_number() OVER (PARTITION BY a.id ORDER BY (c.photo_id = p.id) DESC, p.created_at DESC, p.id DESC) AS rank
    FROM albums a JOIN photographs p ON p.album_id = a.id
    LEFT JOIN album_covers c ON c.album_id = a.id AND c.collection = ?
    LEFT JOIN album_presentation ap ON ap.album_id = a.id AND ap.collection = ?
    WHERE a.public_id IS NOT NULL AND p.published = 1 AND ${photoCollection} = ?
  ) SELECT id, name, cover, count, description FROM visible WHERE rank = 1
    ORDER BY (position IS NULL), position ASC, latest DESC, name`)
    .bind(collection, collection, collection).all();
  return json({
    albums: results.map(({ description, ...row }) => ({
      ...row,
      ...(description ? { description } : {}),
    })),
  });
}

async function setAlbumCover(request, env, id) {
  const { photoId, collection: value } = await bodyJson(request);
  const collection = parseCollection(value);
  if (photoId === null) {
    await env.DB.prepare("DELETE FROM album_covers WHERE album_id = ? AND collection = ? RETURNING album_id")
      .bind(id, collection).first();
    return json({ photoId: null });
  }
  if (typeof photoId !== "string") throw new RequestError("Invalid photo.");
  const saved = await env.DB.prepare(`INSERT INTO album_covers (album_id, collection, photo_id)
    SELECT p.album_id, ?, p.id FROM photographs p
    WHERE p.id = ? AND p.album_id = ? AND p.published = 1 AND ${photoCollection} = ?
    ON CONFLICT(album_id, collection) DO UPDATE SET photo_id = excluded.photo_id RETURNING photo_id AS photoId`)
    .bind(collection, photoId, id, collection).first();
  if (!saved) throw new RequestError("請選擇這本相簿內的公開照片。");
  return json(saved);
}

async function listShows(env, admin) {
  const { results } = await env.DB.prepare(`SELECT s.id, s.show_date AS date, s.artist, s.venue, s.city, s.title,
    s.instagram, s.published, s.album_id AS albumKey, a.public_id AS album,
    (SELECT COUNT(*) FROM photographs p WHERE p.album_id = s.album_id AND p.published = 1
      AND ${photoCollection} = 'oshikatsu') AS count
    FROM live_shows s LEFT JOIN albums a ON a.id = s.album_id ${admin ? "" : "WHERE s.published = 1"}
    ORDER BY s.show_date DESC, s.rowid DESC`).all();
  return json({ shows: results.map(({ published, albumKey, album, count, ...row }) => ({
    ...row,
    ...(admin ? { published: Boolean(published), albumKey } : {}),
    ...(count && album ? { album, count } : {}),
  })) });
}

async function writeShow(request, env, id) {
  if (request.method === "DELETE") {
    const removed = await env.DB.prepare("DELETE FROM live_shows WHERE id = ? RETURNING id").bind(id).first();
    if (!removed) throw new RequestError("找不到場次。", 404);
    return json(removed);
  }
  const input = await bodyJson(request);
  function field(key, limit, required = false) {
    const value = input[key] ?? "";
    if (typeof value !== "string" || value.trim().length > limit || (required && !value.trim())) {
      throw new RequestError(`請確認 ${key} 欄位（上限 ${limit} 字）。`);
    }
    return value.trim();
  }
  const date = field("date", 10, true);
  if (!/^[1-9]\d{3}-\d\d-\d\d$/.test(date) || !Number.isFinite(Date.parse(date))
      || new Date(date).toISOString().slice(0, 10) !== date) throw new RequestError("請確認演出日期。");
  if (typeof input.published !== "boolean") throw new RequestError("請確認公開狀態。");
  const link = field("instagram", 1024);
  const match = /^https:\/\/(?:www\.)?instagram\.com\/(p|reel)\/([A-Za-z0-9_-]+)\/?(?:[?#].*)?$/.exec(link);
  if (link && !match) throw new RequestError("請貼上 Instagram 貼文或 Reel 的完整網址。");
  const instagram = match ? `https://www.instagram.com/${match[1]}/${match[2]}/` : "";
  const album = await albumFor(env, input.albumKey);
  checkAlbum(album, "oshikatsu");
  const sql = id
    ? "UPDATE live_shows SET show_date=?, artist=?, venue=?, city=?, title=?, instagram=?, album_id=?, published=? WHERE id=? RETURNING id"
    : "INSERT INTO live_shows(show_date,artist,venue,city,title,instagram,album_id,published,id) VALUES(?,?,?,?,?,?,?,?,?) RETURNING id";
  const saved = await env.DB.prepare(sql).bind(date, field("artist", 120, true), field("venue", 120, true),
    field("city", 100), field("title", 160), instagram, album?.id ?? null, Number(input.published), id ?? crypto.randomUUID()).first();
  if (!saved) throw new RequestError("找不到場次。", 404);
  return json(saved, id ? 200 : 201);
}

const tripPath = new RegExp(`^/api/photo-admin/trips/(${idPattern})$`);

async function listTrips(env, admin) {
  if (!admin) await initializeAlbumLinks(env);
  const { results: tripRows } = await env.DB.prepare(
    `SELECT id, title, published, created_at AS createdAt FROM trips ${admin ? "" : "WHERE published = 1"} ORDER BY created_at DESC, rowid DESC`,
  ).all();
  if (!tripRows.length) return json({ trips: [] });
  if (admin) {
    const { results: itemRows } = await env.DB.prepare(
      "SELECT trip_id AS tripId, position, kind, flight_id AS flightId, album_id AS albumKey, collection FROM trip_items ORDER BY position ASC",
    ).all();
    const byTrip = new Map(tripRows.map(t => [t.id, []]));
    for (const row of itemRows) {
      const list = byTrip.get(row.tripId);
      if (!list) continue;
      list.push(row.kind === "flight"
        ? { kind: "flight", flightId: row.flightId }
        : { kind: "album", albumKey: row.albumKey, collection: row.collection });
    }
    return json({
      trips: tripRows.map(t => ({
        id: t.id,
        title: t.title,
        published: Boolean(t.published),
        createdAt: t.createdAt,
        items: byTrip.get(t.id) ?? [],
      })),
    });
  }
  const { results: itemRows } = await env.DB.prepare(`SELECT
    ti.trip_id AS tripId, ti.position, ti.kind, ti.collection,
    f.departure, f.arrival, f.published AS flightPublished,
    a.public_id AS albumPublicId, a.name AS albumName,
    (SELECT COUNT(*) FROM photographs p WHERE p.album_id = ti.album_id AND p.published = 1
      AND ${photoCollection} = ti.collection) AS photoCount
    FROM trip_items ti
    JOIN trips t ON t.id = ti.trip_id
    LEFT JOIN flights f ON f.id = ti.flight_id
    LEFT JOIN albums a ON a.id = ti.album_id
    WHERE t.published = 1
    ORDER BY ti.position ASC`).all();
  const byTrip = new Map(tripRows.map(t => [t.id, []]));
  for (const row of itemRows) {
    const list = byTrip.get(row.tripId);
    if (!list) continue;
    if (row.kind === "flight") {
      if (row.flightPublished !== 1 || !row.departure || !Object.hasOwn(airportIndex, row.departure)) continue;
      if (row.arrival && !Object.hasOwn(airportIndex, row.arrival)) continue;
      list.push({
        kind: "flight",
        from: { id: row.departure, city: airportIndex[row.departure][0] },
        to: row.arrival ? { id: row.arrival, city: airportIndex[row.arrival][0] } : null,
      });
    } else if (row.kind === "album") {
      if (!row.albumPublicId || !row.photoCount) continue;
      list.push({
        kind: "album",
        album: row.albumPublicId,
        collection: row.collection,
        name: row.albumName,
        count: row.photoCount,
      });
    }
  }
  const trips = tripRows
    .map(t => ({ id: t.id, title: t.title, items: byTrip.get(t.id) ?? [] }))
    .filter(t => t.items.length > 0);
  return json({ trips });
}

async function writeTrip(request, env, id = null) {
  if (request.method === "DELETE") {
    const removed = await env.DB.prepare("DELETE FROM trips WHERE id = ? RETURNING id").bind(id).first();
    if (!removed) throw new RequestError("找不到行程。", 404);
    return json(removed);
  }
  const input = await bodyJson(request, 65536);
  const title = typeof input.title === "string" ? input.title.trim() : "";
  if (!title || title.length > 120) throw new RequestError("請輸入行程標題（1–120 字）。");
  if (typeof input.published !== "boolean") throw new RequestError("請確認公開狀態。");
  if (!Array.isArray(input.items) || input.items.length > 100) {
    throw new RequestError("請確認行程項目清單（最多 100 項）。");
  }
  const seenFlights = new Set();
  const seenAlbums = new Set();
  const items = [];
  for (const raw of input.items) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new RequestError("行程項目格式不正確。");
    if (raw.kind === "flight") {
      const flightId = raw.flightId;
      if (typeof flightId !== "string" || !flightId.trim() || flightId.length > 80) {
        throw new RequestError("無效的航段識別。");
      }
      if (seenFlights.has(flightId)) throw new RequestError("行程中包含重複的航段。");
      seenFlights.add(flightId);
      items.push({ kind: "flight", flightId });
    } else if (raw.kind === "album") {
      const albumKey = raw.albumKey;
      const collection = parseCollection(raw.collection, "");
      if (!collection) throw new RequestError("Invalid collection.");
      if (typeof albumKey !== "string" || !/^[0-9a-f-]{32,36}$/.test(albumKey)) {
        throw new RequestError("無效的相簿識別。");
      }
      const key = `${albumKey}:${collection}`;
      if (seenAlbums.has(key)) throw new RequestError("行程中包含重複的相簿。");
      seenAlbums.add(key);
      items.push({ kind: "album", albumKey, collection });
    } else {
      throw new RequestError("不支援的行程項目類型。");
    }
  }
  if (seenFlights.size) {
    const flightIds = [...seenFlights];
    const found = await selectByIds(env, "flights", "id", flightIds);
    if (found.length !== flightIds.length) throw new RequestError("找不到指定的航段。", 404);
  }
  if (seenAlbums.size) {
    const albumIds = [...new Set(items.filter(i => i.kind === "album").map(i => i.albumKey))];
    const found = await selectByIds(env, "albums", "id, collection", albumIds);
    const byId = new Map(found.map(row => [row.id, row]));
    for (const item of items) {
      if (item.kind !== "album") continue;
      const album = byId.get(item.albumKey);
      if (!album) throw new RequestError("找不到指定的相簿。", 404);
      checkAlbum(album, item.collection);
    }
  }
  if (id) {
    const existing = await env.DB.prepare("SELECT id FROM trips WHERE id = ?").bind(id).first();
    if (!existing) throw new RequestError("找不到行程。", 404);
  }
  const tripId = id ?? crypto.randomUUID();
  const statements = id
    ? [
        env.DB.prepare("UPDATE trips SET title = ?, published = ? WHERE id = ?").bind(title, Number(input.published), tripId),
        env.DB.prepare("DELETE FROM trip_items WHERE trip_id = ?").bind(tripId),
      ]
    : [
        env.DB.prepare("INSERT INTO trips (id, title, published) VALUES (?, ?, ?)").bind(tripId, title, Number(input.published)),
      ];
  items.forEach((item, position) => {
    if (item.kind === "flight") {
      statements.push(
        env.DB.prepare("INSERT INTO trip_items (trip_id, position, kind, flight_id, album_id, collection) VALUES (?, ?, 'flight', ?, NULL, NULL)")
          .bind(tripId, position, item.flightId),
      );
    } else {
      statements.push(
        env.DB.prepare("INSERT INTO trip_items (trip_id, position, kind, flight_id, album_id, collection) VALUES (?, ?, 'album', NULL, ?, ?)")
          .bind(tripId, position, item.albumKey, item.collection),
      );
    }
  });
  await env.DB.batch(statements);
  return json({ id: tripId }, id ? 200 : 201);
}


async function albumFor(env, key) {
  if (key == null || key === "") return null;
  if (typeof key !== "string" || !/^[0-9a-f-]{32,36}$/.test(key)) throw new RequestError("Invalid album.");
  const album = await env.DB.prepare("SELECT id, name, collection FROM albums WHERE id = ?").bind(key).first();
  if (!album) throw new RequestError("Album not found.", 404);
  return album;
}

function albumName(value) {
  if (typeof value !== "string" || !value.trim() || value.trim().length > 80) throw new RequestError("Enter an album name (1–80 characters).");
  return value.trim();
}

async function listAlbums(env) {
  const { results } = await env.DB.prepare(`SELECT a.id, a.name, a.collection, a.public_id AS publicId,
    (SELECT photo_id FROM album_covers WHERE album_id=a.id AND collection='photography') AS photographyCover,
    (SELECT photo_id FROM album_covers WHERE album_id=a.id AND collection='oshikatsu') AS oshikatsuCover,
    (SELECT position FROM album_presentation WHERE album_id=a.id AND collection='photography') AS photographyPosition,
    COALESCE((SELECT description FROM album_presentation WHERE album_id=a.id AND collection='photography'), '') AS photographyDescription,
    (SELECT position FROM album_presentation WHERE album_id=a.id AND collection='oshikatsu') AS oshikatsuPosition,
    COALESCE((SELECT description FROM album_presentation WHERE album_id=a.id AND collection='oshikatsu'), '') AS oshikatsuDescription
    FROM albums a ORDER BY a.name COLLATE NOCASE, a.id`).all();
  return json({ albums: results });
}

async function selectByIds(env, table, columns, ids) {
  const rows = [];
  for (let offset = 0; offset < ids.length; offset += 80) {
    const chunk = ids.slice(offset, offset + 80);
    const placeholders = chunk.map(() => "?").join(",");
    const { results } = await env.DB.prepare(
      `SELECT ${columns} FROM ${table} WHERE id IN (${placeholders})`,
    ).bind(...chunk).all();
    rows.push(...results);
  }
  return rows;
}

async function writeAlbumPresentation(request, env) {
  const input = await bodyJson(request, 65536);
  const collection = parseCollection(input.collection, "");
  if (!collection) throw new RequestError("Invalid collection.");
  if (input.reset === true) {
    await env.DB.prepare("DELETE FROM album_presentation WHERE collection = ?").bind(collection).all();
    return json({ collection, reset: true });
  }
  if (!Array.isArray(input.items) || !input.items.length || input.items.length > 500) {
    throw new RequestError("Invalid album presentation list.");
  }
  const seen = new Set();
  const entries = [];
  for (const raw of input.items) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new RequestError("Invalid album entry.");
    const id = raw.id;
    if (typeof id !== "string" || !/^[0-9a-f-]{32,36}$/.test(id)) throw new RequestError("Invalid album.");
    if (seen.has(id)) throw new RequestError("相簿順序中包含重複項目。");
    seen.add(id);
    const descRaw = raw.description == null ? "" : raw.description;
    if (typeof descRaw !== "string") throw new RequestError("相簿說明必須為純文字。");
    const description = descRaw.trim();
    if (description.length > 180) throw new RequestError("相簿說明上限為 180 字。");
    entries.push({ id, description });
  }
  const rows = await selectByIds(env, "albums", "id, collection", entries.map(item => item.id));
  const byId = new Map(rows.map(row => [row.id, row]));
  for (const item of entries) {
    const album = byId.get(item.id);
    if (!album) throw new RequestError("找不到指定的相簿。", 404);
    checkAlbum(album, collection);
  }
  // Preserve descriptions of omitted albums (e.g. from a stale tab) while placing them stably after ordered items.
  const statements = [
    env.DB.prepare("UPDATE album_presentation SET position = NULL WHERE collection = ?").bind(collection),
    ...entries.map((item, position) =>
      env.DB.prepare(
        `INSERT INTO album_presentation (album_id, collection, position, description) VALUES (?, ?, ?, ?)
         ON CONFLICT(album_id, collection) DO UPDATE SET position = excluded.position, description = excluded.description`,
      ).bind(item.id, collection, position, item.description),
    ),
  ];
  await env.DB.batch(statements);
  return json({ collection, count: entries.length });
}

// Idempotent data backfill, explicitly executed only by the owner after the schema migration.
// Existing metadata and visibility remain intact, including photographs without albums.
async function importLegacyAlbums(env) {
  const pending = await env.DB.prepare("SELECT 1 FROM photographs WHERE album_id IS NULL AND json_extract(details, '$.album') IS NOT NULL LIMIT 1").first();
  if (pending) await env.DB.batch([
    env.DB.prepare(`INSERT OR IGNORE INTO albums (id, name)
      SELECT lower(hex(randomblob(16))), trim(json_extract(details, '$.album'))
      FROM photographs WHERE album_id IS NULL AND typeof(json_extract(details, '$.album')) = 'text'
      AND length(trim(json_extract(details, '$.album'))) > 0 GROUP BY trim(json_extract(details, '$.album'))`),
    env.DB.prepare(`UPDATE photographs SET album_id = (SELECT id FROM albums WHERE name = trim(json_extract(photographs.details, '$.album')))
      WHERE album_id IS NULL AND typeof(json_extract(details, '$.album')) = 'text'
      AND length(trim(json_extract(details, '$.album'))) > 0`),
  ]);
  await initializeAlbumLinks(env);
  return listAlbums(env);
}

async function writeAlbum(request, env, id = null) {
  if (request.method === "DELETE") {
    const deleted = await env.DB.prepare(`DELETE FROM albums WHERE id = ?
      AND NOT EXISTS (SELECT 1 FROM photographs WHERE album_id = albums.id)
      AND NOT EXISTS (SELECT 1 FROM live_shows WHERE album_id = albums.id) RETURNING id`).bind(id).first();
    if (!deleted) throw new RequestError("請先移出所有照片並解除場次連結。", 409);
    return json(deleted);
  }
  const { name: value, collection } = await bodyJson(request);
  const name = albumName(value);
  const duplicate = await env.DB.prepare("SELECT id FROM albums WHERE name = ? COLLATE NOCASE").bind(name).first();
  if (duplicate && duplicate.id !== id) throw new RequestError("An album with this name already exists.", 409);
  const row = id
    ? await env.DB.prepare("UPDATE albums SET name = ? WHERE id = ? RETURNING id, name").bind(name, id).first()
    : await env.DB.prepare("INSERT INTO albums (id, name, collection, public_id) VALUES (?, ?, ?, lower(hex(randomblob(12)))) RETURNING id, name, collection, public_id AS publicId").bind(crypto.randomUUID(), name, parseCollection(collection)).first();
  if (!row) throw new RequestError("Album not found.", 404);
  return json(row, id ? 200 : 201);
}

async function coverPhoto(env, admin = false) {
  const row = await env.DB.prepare(
    "SELECT p.*, a.name AS album_name FROM photo_settings s JOIN photographs p ON p.id = s.cover_photo_id LEFT JOIN albums a ON a.id = p.album_id WHERE s.id = 1" + (admin ? "" : " AND p.published = 1"),
  ).first();
  if (!row) return json({ photo: null });
  const photo = dto(row, true);
  return json({ photo: admin ? photo : { id: photo.id, src: photo.src, alt: photo.alt, collection: photo.collection } });
}

async function setCoverPhoto(request, env) {
  const { photoId } = await bodyJson(request);
  if (photoId === null) {
    await env.DB.prepare("DELETE FROM photo_settings WHERE id = 1").run();
    return json({ photo: null });
  }
  if (typeof photoId !== "string" || !new RegExp(`^${idPattern}$`).test(photoId)) throw new RequestError("Invalid photograph.");
  // Only a currently public photograph may be chosen, with the check in the write itself.
  const row = await env.DB.prepare(
    "INSERT INTO photo_settings (id, cover_photo_id) SELECT 1, id FROM photographs WHERE id = ? AND published = 1 ON CONFLICT(id) DO UPDATE SET cover_photo_id = excluded.cover_photo_id RETURNING cover_photo_id",
  ).bind(photoId).first();
  if (!row) throw new RequestError("Choose a public photograph for the homepage cover.");
  return coverPhoto(env, true);
}

async function bulkPhotos(request, env) {
  const input = await bodyJson(request);
  const { action, ids } = input;
  if (!Array.isArray(ids) || !ids.length || ids.length > 50 || ids.some(id => typeof id !== "string" || !new RegExp(`^${idPattern}$`).test(id))) {
    throw new RequestError("Select 1–50 valid photographs.");
  }
  const unique = [...new Set(ids)];
  let statement;
  if (action === "move") {
    const album = await albumFor(env, input.albumKey);
    if (album?.collection) {
      const mismatch = await env.DB.prepare(`SELECT 1 FROM photographs p WHERE p.id IN (${unique.map(() => "?").join(",")})
        AND ${photoCollection} <> ? LIMIT 1`).bind(...unique, album.collection).first();
      if (mismatch) throw new RequestError("選取的照片與相簿分類不同，請先調整分類。", 409);
    }
    statement = id => env.DB.prepare("UPDATE photographs SET album_id = ?, details = json_remove(details, '$.album') WHERE id = ?").bind(album?.id ?? null, id);
  } else if (action === "visibility") {
    if (typeof input.published !== "boolean") throw new RequestError("Invalid visibility.");
    statement = id => env.DB.prepare("UPDATE photographs SET published = ? WHERE id = ?").bind(Number(input.published), id);
  } else if (action === "location") {
    const location = details({ location: input.location }).location;
    statement = id => location
      ? env.DB.prepare("UPDATE photographs SET details = json_set(details, '$.location', ?) WHERE id = ?").bind(location, id)
      : env.DB.prepare("UPDATE photographs SET details = json_remove(details, '$.location') WHERE id = ?").bind(id);
  } else if (action === "delete") {
    const results = await env.DB.batch(unique.map(id => env.DB.prepare("DELETE FROM photographs WHERE id = ? RETURNING id").bind(id)));
    const deleted = results.flatMap(result => (result.results ?? []).map(row => row.id));
    if (deleted.length) {
      try { await env.BUCKET.delete(deleted.flatMap(id => [`${id}/display`, `${id}/thumb`])); }
      catch (error) { console.error("Deleted photo object cleanup failed", error); }
    }
    return json({ changed: deleted.length });
  } else {
    throw new RequestError("Invalid operation.");
  }
  const results = await env.DB.batch(unique.map(statement));
  return json({ changed: results.reduce((sum, result) => sum + Number(result.meta?.changes ?? 0), 0) });
}

async function readImage(file, limit) {
  if (!(file instanceof File) || !["image/webp", "image/jpeg"].includes(file.type) ||
      !file.size || file.size > limit) {
    throw new RequestError("Could not process the image. Try a smaller file.");
  }
  const buffer = await file.arrayBuffer();
  if (file.type === "image/webp") validateWebp(buffer);
  else validateJpeg(buffer);
  return { buffer, type: file.type };
}

function validateWebp(buffer) {
  const view = new DataView(buffer);
  if (view.byteLength < 20 || view.getUint32(0) !== 0x52494646 ||
      view.getUint32(8) !== 0x57454250 || view.getUint32(4, true) !== view.byteLength - 8) {
    throw new RequestError("Invalid WebP image.");
  }
  let hasImage = false;
  for (let offset = 12; offset < view.byteLength;) {
    if (offset + 8 > view.byteLength) throw new RequestError("Invalid WebP image.");
    const type = view.getUint32(offset);
    // Static image chunks only. Reject EXIF, XMP and other auxiliary chunks.
    if (![0x56503820, 0x5650384c, 0x56503858, 0x414c5048, 0x49434350].includes(type)) {
      throw new RequestError("Image contains unsupported metadata.");
    }
    if (type === 0x56503820 || type === 0x5650384c) hasImage = true;
    const size = view.getUint32(offset + 4, true);
    offset += 8 + size + (size % 2);
    if (offset > view.byteLength) throw new RequestError("Invalid WebP image.");
  }
  if (!hasImage) throw new RequestError("Invalid WebP image.");
}

function validateJpeg(buffer) {
  const bytes = new Uint8Array(buffer);
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) throw new RequestError("Invalid JPEG image.");
  const view = new DataView(buffer);
  let offset = 2;
  let inScan = false;
  let sawScan = false;
  while (offset < bytes.length) {
    if (inScan) offset = bytes.indexOf(0xff, offset);
    if (offset < 0 || bytes[offset++] !== 0xff) break;
    while (bytes[offset] === 0xff) offset++;
    const marker = bytes[offset++];
    if (inScan && (marker === 0 || (marker >= 0xd0 && marker <= 0xd7))) continue;
    if (marker === 0xd9 && sawScan && offset === bytes.length) return;
    if (marker === 0xfe || (marker >= 0xe0 && marker <= 0xef && ![0xe0, 0xe2, 0xee].includes(marker))) {
      throw new RequestError("Image contains unsupported metadata.");
    }
    if (marker < 0xc0 || marker >= 0xff || offset + 2 > bytes.length) break;
    const length = view.getUint16(offset);
    if (length < 2 || offset + length > bytes.length) break;
    inScan = marker === 0xda;
    sawScan ||= inScan;
    offset += length;
  }
  throw new RequestError("Invalid JPEG image.");
}

function assertSize(request, limit) {
  const length = Number(request.headers.get("content-length"));
  if (length > limit) throw new RequestError("Upload is too large.", 413);
}

async function createPhoto(request, env) {
  assertSize(request, maxBody);
  let form;
  let input;
  try {
    form = await request.formData();
    input = JSON.parse(form.get("details"));
  } catch {
    throw new RequestError("Invalid upload.");
  }
  const info = details(input);
  const album = await albumFor(env, input.albumKey);
  checkAlbum(album, info.collection ?? "photography");
  delete info.album;
  if (typeof input.published !== "boolean") throw new RequestError("Invalid visibility.");
  const width = Number(form.get("width"));
  const height = Number(form.get("height"));
  if (![width, height].every((value) => Number.isInteger(value) && value > 0 && value <= 2560)) {
    throw new RequestError("Invalid image dimensions.");
  }
  const [display, thumb] = await Promise.all([
    readImage(form.get("display"), 4 * 1024 * 1024),
    readImage(form.get("thumb"), 512 * 1024),
  ]);
  const id = crypto.randomUUID();
  const keys = [`${id}/display`, `${id}/thumb`];
  const writes = await Promise.allSettled([
    env.BUCKET.put(keys[0], display.buffer, { httpMetadata: { contentType: display.type } }),
    env.BUCKET.put(keys[1], thumb.buffer, { httpMetadata: { contentType: thumb.type } }),
  ]);
  const failure = writes.find((result) => result.status === "rejected");
  if (failure) {
    await env.BUCKET.delete(keys);
    throw failure.reason;
  }
  // The gallery reads through D1, so a partial object upload is never public.
  let row;
  try {
    row = await env.DB.prepare(
      "INSERT INTO photographs (id, details, width, height, published, album_id) VALUES (?, ?, ?, ?, ?, ?) RETURNING *",
    ).bind(id, JSON.stringify(info), width, height, Number(input.published), album?.id ?? null).first();
    if (!row) throw new Error("Photo insert returned no row");
  } catch (error) {
    // If the write acknowledgement was lost, first look for the generated ID
    // using the primary binding. A failed lookup is not evidence of absence.
    try {
      row = await env.DB.prepare("SELECT * FROM photographs WHERE id = ?").bind(id).first();
    } catch (lookupError) {
      console.error("Unable to reconcile photo upload state", lookupError);
      throw error;
    }
    if (!row) {
      try { await env.BUCKET.delete(keys); }
      catch (cleanupError) { console.error("Uncommitted photo object cleanup failed", cleanupError); }
      throw error;
    }
  }
  return json(dto({ ...row, album_name: album?.name }, true), 201);
}

async function updatePhoto(request, env, id) {
  const input = await bodyJson(request);
  const info = details(input);
  if (typeof input.published !== "boolean") throw new RequestError("Invalid visibility.");
  const old = await env.DB.prepare("SELECT details, album_id FROM photographs WHERE id = ?").bind(id).first();
  if (!old) return json({ error: "Photo not found." }, 404);
  const oldInfo = JSON.parse(old.details);
  // Hidden metadata is not lost when the new inspector saves editable fields.
  for (const key of ["alt", "caption"]) if (oldInfo[key] && !info[key]) info[key] = oldInfo[key];
  if (!Object.hasOwn(input, "collection") && oldInfo.collection === "oshikatsu") info.collection = "oshikatsu";
  const album = await albumFor(env, Object.hasOwn(input, "albumKey") ? input.albumKey : old.album_id);
  checkAlbum(album, info.collection ?? "photography");
  delete info.album;
  const row = await env.DB.prepare(
    "UPDATE photographs SET details = ?, published = ?, album_id = ? WHERE id = ? RETURNING *",
  ).bind(JSON.stringify(info), Number(input.published), album?.id ?? null, id).first();
  return row ? json(dto({ ...row, album_name: album?.name }, true)) : json({ error: "Photo not found." }, 404);
}

async function servePhoto(env, id, variant, owner, head) {
  const row = await env.DB.prepare("SELECT published FROM photographs WHERE id = ?").bind(id).first();
  if (!row || (row.published !== 1 && !owner)) return new Response(null, { status: 404, headers: noCache });
  const key = `${id}/${variant}`;
  const item = await (head ? env.BUCKET.head(key) : env.BUCKET.get(key));
  if (!item) return new Response(null, { status: 404, headers: noCache });
  return new Response(head ? null : item.body, {
    headers: { ...noCache, "Content-Type": item.httpMetadata?.contentType ?? "image/webp", "Content-Length": String(item.size) },
  });
}

function sendAsset(path, head, headers = {}, status = 200) {
  const [type, encoded] = assets[path];
  return new Response(head ? null : Uint8Array.from(atob(encoded), (char) => char.charCodeAt(0)), {
    status,
    headers: { ...headers, "Content-Type": type, "X-Content-Type-Options": "nosniff" },
  });
}

const sharePhotoId = new RegExp(`^${idPattern}$`);

function escapeAttribute(text) {
  return text.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

async function sharePage(url, env, filename) {
  const params = url.searchParams;
  const photo = params.get("photo");
  const album = filename === "/album/index.html";
  const id = params.get("id");
  if (photo !== null && !sharePhotoId.test(photo)) return null;
  if (album ? !/^[a-f0-9]{24}$/.test(id ?? "") : !photo) return null;
  const collection = album ? params.get("collection") ?? "photography" : filename.split("/")[1];
  if (!collections.has(collection)) return null;

  // Resolve membership and visibility in one read, even for owner requests.
  const row = album
    ? await env.DB.prepare(`SELECT p.id, p.details, p.width, p.height, a.name AS album_name
        FROM albums a JOIN photographs p ON p.album_id = a.id
        LEFT JOIN album_covers c ON c.album_id = a.id AND c.collection = ?
        WHERE a.public_id = ? AND p.published = 1 AND ${photoCollection} = ?
          AND (? IS NULL OR p.id = ?)
        ORDER BY (c.photo_id = p.id) DESC, p.created_at DESC, p.id DESC LIMIT 1`)
        .bind(collection, id, collection, photo, photo).first()
    : await env.DB.prepare(`SELECT p.id, p.details, p.width, p.height FROM photographs p
        WHERE p.id = ? AND p.published = 1 AND ${photoCollection} = ?`).bind(photo, collection).first();
  if (!row) return null;

  const item = dto(row);
  const title = escapeAttribute(photo ? item.title || item.alt : row.album_name);
  const alt = escapeAttribute(item.alt);
  const image = escapeAttribute(new URL(item.src, url.origin).href);
  const page = new URL(album ? albumHref(id, collection) : photoHref(photo, collection), url.origin);
  const link = escapeAttribute(photo && album ? photoLink(page.href, photo) : page.href);
  const html = await sendAsset(filename, false).text();
  const tags = [
    `<meta property="og:title" content="${title}"/>`,
    `<meta property="og:url" content="${link}"/>`,
    `<meta property="og:image" content="${image}"/>`,
    `<meta property="og:image:alt" content="${alt}"/>`,
    `<meta property="og:image:width" content="${item.width}"/>`,
    `<meta property="og:image:height" content="${item.height}"/>`,
    `<meta name="twitter:card" content="summary_large_image"/>`,
    `<meta name="twitter:title" content="${title}"/>`,
    `<meta name="twitter:image" content="${image}"/>`,
    `<meta name="twitter:image:alt" content="${alt}"/>`,
  ].join("");
  const previous = /<meta (?:property="og:|name="twitter:)(?:title|url|card|image(?::alt|:width|:height)?)"[^>]*>/g;
  const result = html.replace(/<head>.*?<\/head>/s, head =>
    head.replace(previous, "").replace("</head>", () => tags + "</head>")
  );
  return new Response(result, { headers: { ...noCache, "Content-Type": "text/html; charset=utf-8" } });
}

// D1 rows and media inventory are private. Media bytes require a separate backup.
async function exportLibrary(env) {
  const tables = ["albums", "photographs", "photo_settings", "album_covers", "album_presentation", "flights", "live_shows", "trips", "trip_items"];
  const batches = await env.DB.batch(tables.map(name => env.DB.prepare("SELECT * FROM " + name)));
  const records = Object.fromEntries(tables.map((name, i) => [name, batches[i].results]));
  const expected = new Set(records.photographs.flatMap(({ id }) => [id + "/display", id + "/thumb"]));
  const media = [];
  let cursor;
  if (env.BUCKET.list) {
    do {
      const page = await env.BUCKET.list({ cursor, limit: 1000 });
      for (const { key, size } of page.objects) {
        if (!expected.has(key) && !/^[a-f0-9-]{36}\/(display|thumb)$/.test(key)) continue;
        media.push({ key, size, orphan: !expected.delete(key) });
      }
      cursor = page.truncated ? page.cursor : undefined;
    } while (cursor);
  } else {
    // The isolated launcher implements head() but cannot discover orphan objects.
    for (const key of expected) {
      const item = await env.BUCKET.head(key);
      if (item) {
        media.push({ key, size: item.size, orphan: false });
        expected.delete(key);
      }
    }
  }
  const response = json({ format: 1, schema: "0006", created: new Date().toISOString(),
    records, media, missing: [...expected], scannedBucket: Boolean(env.BUCKET.list) });
  response.headers.set("Content-Disposition", 'attachment; filename="private-library.json"');
  return response;
}

async function handle(request, env) {
  const url = new URL(request.url);
  if (url.hostname === "www.mangoz34.com") {
    url.protocol = "https:";
    url.hostname = "mangoz34.com";
    url.port = "";
    return Response.redirect(url, 308);
  }
  const { pathname: path, origin } = url;
  if (["/coding", "/coding/", "/coding/index.html"].includes(path)) {
    url.pathname = "/projects/";
    return Response.redirect(url, 308);
  }
  const head = request.method === "HEAD";
  const get = request.method === "GET" || head;
  const owner = isOwner(request, env);

  if (path === "/api/photo-admin/session" && get) return json({ canManage: owner });
  if (path === "/photo-admin" || path.startsWith("/photo-admin/")) {
    if (!owner || !get) return new Response(null, { status: 404, headers: noCache });
    const file = ["/photo-admin", "/photo-admin/"].includes(path) ? "/photo-admin/index.html" : path;
    if (!Object.hasOwn(assets, file)) return new Response(null, { status: 404, headers: noCache });
    return sendAsset(file, head, {
      ...noCache,
      "X-Robots-Tag": "noindex",
      "Content-Security-Policy": "default-src 'none'; script-src 'self'; worker-src blob:; style-src 'self'; img-src 'self' blob:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'self' https://chatgpt.com",
    });
  }
  if (path.startsWith("/api/photo-admin/")) {
    if (!owner) return json({ error: "Photo management is restricted to the site owner." }, 403);
    const sender = request.headers.get("Origin");
    if (!get && ((sender && sender !== origin) || request.headers.get("Sec-Fetch-Site") === "cross-site")) {
      return json({ error: "Request must come from this site." }, 403);
    }
    if (path === "/api/photo-admin/export" && request.method === "GET") return exportLibrary(env);
    if (path === "/api/photo-admin/shows") {
      if (request.method === "GET") return listShows(env, true);
      if (request.method === "POST") return writeShow(request, env);
    }
    const show = path.match(showPath);
    if (show && ["PUT", "DELETE"].includes(request.method)) return writeShow(request, env, show[1]);
    if (path === "/api/photo-admin/trips") {
      if (request.method === "GET") return listTrips(env, true);
      if (request.method === "POST") return writeTrip(request, env);
    }
    const trip = path.match(tripPath);
    if (trip && ["PUT", "DELETE"].includes(request.method)) return writeTrip(request, env, trip[1]);
    const albumCover = path.match(albumCoverPath);
    if (albumCover && request.method === "PUT") return setAlbumCover(request, env, albumCover[1]);
    if (path === "/api/photo-admin/airports" && request.method === "GET") return json(airportIndex);
    if (path === "/api/photo-admin/flights") {
      if (request.method === "GET") return listFlights(env, true);
      if (request.method === "POST") return writeFlight(request, env);
    }
    const flight = path.match(flightPath);
    if (flight && ["PUT", "DELETE"].includes(request.method)) return writeFlight(request, env, flight[1]);
    if (path === "/api/photo-admin/photos") {
      if (request.method === "GET") return listPhotos(env, true);
      if (request.method === "POST") return createPhoto(request, env);
    }
    if (path === "/api/photo-admin/albums") {
      if (request.method === "GET") return listAlbums(env);
      if (request.method === "POST") return writeAlbum(request, env);
    }
    if (path === "/api/photo-admin/albums/presentation" && request.method === "PUT") return writeAlbumPresentation(request, env);
    if (path === "/api/photo-admin/albums/import" && request.method === "POST") return importLegacyAlbums(env);
    const album = path.match(albumPath);
    if (album && ["PATCH", "DELETE"].includes(request.method)) return writeAlbum(request, env, album[1]);
    if (path === "/api/photo-admin/cover") {
      if (request.method === "GET") return coverPhoto(env, true);
      if (request.method === "PUT") return setCoverPhoto(request, env);
    }
    if (path === "/api/photo-admin/bulk" && request.method === "POST") return bulkPhotos(request, env);
    const edit = path.match(editPath);
    if (edit && request.method === "PATCH") return updatePhoto(request, env, edit[1]);
    return json({ error: "Not found." }, 404);
  }
  if (path === "/api/shows" && request.method === "GET") return listShows(env, false);
  if (path === "/api/trips" && request.method === "GET") return listTrips(env, false);
  if (path === "/api/albums" && request.method === "GET") return publicAlbums(env, url.searchParams);
  if (path === "/api/flights" && request.method === "GET") {
    return listFlights(env, false, url.searchParams.get("view") === "log");
  }
  if (path === "/api/gallery" && request.method === "GET") {
    const collection = parseCollection(url.searchParams.get("collection"));
    return listPhotos(env, false, collection);
  }
  if (path === "/api/home-cover" && request.method === "GET") return coverPhoto(env);
  const image = path.match(mediaPath);
  if (image && get) return servePhoto(env, image[1], image[2], owner, head);

  if (!get) return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });
  const filename = [path, `${path.replace(/\/$/, "")}/index.html`].find((name) => Object.hasOwn(assets, name));
  if (!filename) return sendAsset("/404.html", head, {}, 404);
  if (!head && env.DB && ["/photography/index.html", "/oshikatsu/index.html", "/album/index.html"].includes(filename)) {
    try {
      const preview = await sharePage(url, env, filename);
      if (preview) return preview;
    } catch {
      // A failed metadata lookup must not prevent the gallery from opening.
      console.error("Share preview unavailable");
    }
  }
  const cache = filename.startsWith("/_next/static/") ? "private, max-age=31536000, immutable" : "private, no-cache";
  return sendAsset(filename, head, { "Cache-Control": cache });
}

export default {
  async fetch(request, env) {
    try {
      return await handle(request, env);
    } catch (error) {
      if (error instanceof RequestError) return json({ error: error.message }, error.status);
      console.error("Photography request failed", error);
      return json({ error: "The site could not complete this request. Try again." }, 500);
    }
  },
};

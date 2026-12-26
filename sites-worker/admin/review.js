// Read only the anonymous feeds. Never use flight dates, upload times or EXIF.
const year = document.getElementById("year");
const notice = document.getElementById("notice");
const draft = document.getElementById("draft");
const refresh = document.getElementById("refresh");
let groups = new Map();
let pending;

async function feed(path, key, signal) {
  const response = await fetch(path, { signal, credentials: "omit", cache: "no-store" });
  if (!response.ok) throw new Error();
  const rows = (await response.json())[key];
  if (!Array.isArray(rows)) throw new Error();
  return rows;
}

// Match the Contact Sheet's public calendar day without local timezone conversion.
function publicDay(value) {
  const day = typeof value === "string" && value.slice(0, 10);
  if (!day || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return;
  const time = Date.parse(day);
  if (Number.isFinite(time) && new Date(time).toISOString().startsWith(day)) return day;
}

function byYear(shows, photos, concerts) {
  const result = new Map();
  function group(day) {
    const key = day.slice(0, 4);
    if (!result.has(key)) result.set(key, { shows: [], photos: 0, concerts: 0 });
    return result.get(key);
  }
  for (const show of shows) {
    const day = publicDay(show.date);
    if (day && show.artist && show.venue) {
      group(day).shows.push([day.slice(5), show.artist, show.title, show.venue, show.city].filter(Boolean).join(" · "));
    }
  }
  for (const [key, items] of [["photos", photos], ["concerts", concerts]]) {
    for (const photo of items) {
      const day = publicDay(photo.takenAt);
      if (day) group(day)[key]++;
    }
  }
  return result;
}

function line(tag, value) {
  const node = document.createElement(tag);
  node.textContent = value;
  return node;
}

function render() {
  const record = groups.get(year.value);
  draft.replaceChildren();
  if (!record) return;
  draft.append(line("h2", year.value + " · Year in Review"));
  if (record.shows.length) {
    const list = document.createElement("ul");
    for (const show of record.shows) list.append(line("li", show));
    draft.append(line("h3", "Live archive"), list);
  }
  for (const [title, count] of [["Photography", record.photos], ["Concert photos", record.concerts]]) {
    if (count) draft.append(line("h3", title), line("p",
      count + " public photograph" + (count === 1 ? "" : "s") + " taken in " + year.value + "."));
  }
}

async function load() {
  pending?.abort();
  pending = new AbortController();
  const { signal } = pending;
  const selected = year.value;
  groups.clear();
  draft.replaceChildren();
  year.replaceChildren();
  year.disabled = true;
  notice.textContent = "讀取中…";
  try {
    const data = await Promise.all([
      feed("/api/shows", "shows", signal),
      feed("/api/gallery?collection=photography", "photos", signal),
      feed("/api/gallery?collection=oshikatsu", "photos", signal),
    ]);
    if (signal.aborted) return;
    groups = byYear(...data);
    for (const key of [...groups.keys()].sort().reverse()) year.add(new Option(key, key));
    if (groups.has(selected)) year.value = selected;
    year.disabled = !groups.size;
    notice.textContent = groups.size ? "待確認的草稿" : "沒有可依年份整理的公開紀錄。";
    render();
  } catch {
    if (!signal.aborted) notice.textContent = "無法取得完整的公開資料，請重新讀取。";
  }
}

year.onchange = render;
refresh.onclick = load;
document.addEventListener("visibilitychange", () => { if (!document.hidden) load(); });
load();

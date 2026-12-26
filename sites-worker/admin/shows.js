const $ = id => document.getElementById(id);
const form = $("show");
const fields = form.elements;
let editing = null;
let dirty = false;
let busy = false;

async function request(path, method = "GET", data) {
  const response = await fetch("/api/photo-admin/" + path, {
    method, headers: data ? { "Content-Type": "application/json" } : {},
    body: data ? JSON.stringify(data) : undefined,
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "請稍後再試。");
  return result;
}

async function run(action) {
  if (busy) return;
  busy = true;
  form.querySelector("fieldset").disabled = true;
  $("feedback").dataset.error = "false";
  $("feedback").textContent = "處理中…";
  try {
    $("feedback").textContent = await action();
  } catch (error) {
    $("feedback").dataset.error = "true";
    $("feedback").textContent = error.message;
  } finally {
    form.querySelector("fieldset").disabled = false;
    busy = false;
  }
}

async function loadAlbums() {
  const key = fields.albumKey.value;
  const { albums } = await request("albums");
  fields.albumKey.replaceChildren(new Option("不連結相簿", ""),
    ...albums.filter(a => a.collection !== "photography").map(a => new Option(a.name, a.id)));
  fields.albumKey.value = key;
  if (key && !fields.albumKey.value) throw new Error("原相簿已不存在，請重新選擇。");
  return "相簿清單已更新。";
}

function edit(row) {
  form.reset();
  editing = row?.id ?? null;
  dirty = false;
  $("heading").textContent = row ? "編輯場次" : "新增場次";
  $("cancel").textContent = row ? "取消編輯" : "清除";
  if (row) {
    for (const key of ["date", "artist", "venue", "title", "city", "instagram", "albumKey"]) {
      fields.namedItem(key).value = row[key] ?? "";
    }
    if (row.albumKey && !fields.albumKey.value) {
      fields.albumKey.add(new Option("已連結的相簿（請重新載入清單）", row.albumKey, false, true));
    }
    fields.published.checked = row.published;
    fields.artist.focus();
  }
}

function canLeave() {
  return !busy && (!dirty || confirm("捨棄尚未儲存的變更？"));
}

let allShows = [];

function renderRecords() {
  const query = ($("filter-query")?.value || "").trim().toLowerCase();
  const status = $("filter-status")?.value || "all";
  const hasFilters = Boolean(query) || status !== "all";
  if ($("filter-reset")) $("filter-reset").hidden = !hasFilters;

  const filtered = allShows.filter(show => {
    if (status === "published" && !show.published) return false;
    if (status === "draft" && show.published) return false;
    if (!query) return true;
    return [show.artist, show.venue, show.city, show.title].some(
      field => typeof field === "string" && field.toLowerCase().includes(query),
    );
  });

  if ($("records-count")) {
    $("records-count").textContent = allShows.length
      ? (hasFilters ? `顯示 ${filtered.length} / ${allShows.length} 場` : `共 ${allShows.length} 場`)
      : "";
  }

  $("records").replaceChildren();
  if (!allShows.length) {
    $("records").textContent = "還沒有場次。";
    return;
  }
  if (!filtered.length) {
    $("records").textContent = "沒有符合條件的場次。";
    return;
  }
  for (const show of filtered) {
    const row = document.createElement("article");
    row.className = "flight-row";
    const info = document.createElement("div");
    const name = document.createElement("strong");
    name.textContent = show.artist;
    const state = document.createElement("span");
    state.textContent = show.published ? "公開" : "草稿";
    if (show.published) state.className = "live";
    const details = document.createElement("small");
    details.textContent = [show.date, show.title, show.venue, show.city].filter(Boolean).join(" · ");
    info.append(name, state, details);
    if (show.albumKey) {
      const album = document.createElement(show.count ? "a" : "small");
      const label = Array.from(fields.albumKey.options).find(o => o.value === show.albumKey)?.text;
      album.textContent = (label || "相簿") + " · " + (show.count || 0) + " 張公開照片";
      if (show.count) album.href = "/album/?collection=oshikatsu&id=" + show.album;
      info.append(album);
    }
    const actions = document.createElement("div");
    actions.className = "actions";
    const open = document.createElement("button");
    open.textContent = "編輯";
    open.onclick = () => { if (canLeave()) { edit(show); $("feedback").textContent = ""; } };
    const remove = document.createElement("button");
    remove.textContent = "刪除";
    remove.onclick = () => {
      if (!canLeave() || !confirm("刪除 " + show.date + " " + show.artist + "？相簿及照片會保留。")) return;
      run(async () => {
        await request("shows/" + show.id, "DELETE");
        edit(null);
        await list();
        return "已刪除場次。";
      });
    };
    actions.append(open, remove);
    row.append(info, actions);
    $("records").append(row);
  }
}

async function list() {
  const { shows } = await request("shows");
  allShows = shows;
  renderRecords();
}

$("filter-query")?.addEventListener("input", renderRecords);
$("filter-status")?.addEventListener("change", renderRecords);
$("filter-reset")?.addEventListener("click", () => {
  $("filter-query").value = "";
  $("filter-status").value = "all";
  renderRecords();
});

form.oninput = () => { dirty = true; };
$("cancel").onclick = () => { if (canLeave()) { edit(null); $("feedback").textContent = ""; } };
$("reload").onclick = () => run(loadAlbums);
form.onsubmit = event => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  data.published = fields.published.checked;
  data.albumKey = data.albumKey || null;
  run(async () => {
    await request(editing ? "shows/" + editing : "shows", editing ? "PUT" : "POST", data);
    edit(null);
    try { await list(); } catch { return "已儲存，請重新整理清單。"; }
    return data.published ? "場次已公開。" : "已儲存草稿。";
  });
};
window.addEventListener("beforeunload", event => {
  if (dirty) { event.preventDefault(); event.returnValue = true; }
});
run(async () => { await loadAlbums(); await list(); return ""; });

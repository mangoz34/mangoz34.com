const $ = selector => document.querySelector(selector);
const form = $("#trip");
const fields = form.querySelector("fieldset");
const flightPick = $("#flight-pick");
const albumPick = $("#album-pick");
const itemsEl = $("#trip-items");
const previewEl = $("#trip-preview");
const recordsEl = $("#records");
const feedback = $("#feedback");

let trips = [];
let flights = [];
let albums = [];
let photos = [];
let editing = null;
let draftItems = [];
let dirty = false;

try {
  const theme = localStorage.getItem("theme");
  if (theme === "light" || theme === "dark") document.documentElement.dataset.theme = theme;
} catch {}

function note(text = "", error = false) {
  feedback.textContent = text;
  feedback.dataset.error = String(error);
}

async function api(path, method = "GET", body) {
  const res = await fetch("/api/photo-admin/" + path, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "操作失敗，請稍後再試。");
  return data;
}

function publicAlbumCount(albumKey, collection) {
  return photos.filter(p => p.albumKey === albumKey && p.published && p.collection === collection).length;
}

function flightLabel(flight) {
  const route = flight.to ? `${flight.from} → ${flight.to}` : `${flight.from}（機場造訪）`;
  const parts = [route, flight.flightNumber, flight.date, flight.published ? "公開" : "草稿"].filter(Boolean);
  return parts.join(" · ");
}

function albumOptionLabel(album, collection) {
  const tag = collection === "oshikatsu" ? "推し活" : "攝影集";
  const count = publicAlbumCount(album.id, collection);
  return `${album.name}（${tag} · ${count} 張公開）`;
}

function populatePickers() {
  flightPick.replaceChildren(
    new Option("選擇航段…", ""),
    ...flights.map(f => new Option(flightLabel(f), f.id)),
  );
  const albumOptions = [];
  for (const album of albums) {
    const cols = album.collection ? [album.collection] : ["photography", "oshikatsu"];
    for (const collection of cols) {
      albumOptions.push(new Option(albumOptionLabel(album, collection), `${album.id}:${collection}`));
    }
  }
  albumPick.replaceChildren(new Option("選擇相簿…", ""), ...albumOptions);
}

function renderItems() {
  itemsEl.replaceChildren();
  if (!draftItems.length) {
    const p = document.createElement("p");
    p.className = "muted";
    p.textContent = "尚未加入航段或相簿。";
    itemsEl.append(p);
  } else {
    draftItems.forEach((item, index) => {
      const row = document.createElement("div");
      row.className = "order-item";
      const head = document.createElement("div");
      head.className = "order-item-head";
      const label = document.createElement("span");
      label.className = "order-item-title";
      if (item.kind === "flight") {
        const flight = flights.find(f => f.id === item.flightId);
        label.textContent = `${index + 1}. 航段：${flight ? flightLabel(flight) : "（航段已刪除）"}`;
      } else {
        const album = albums.find(a => a.id === item.albumKey);
        label.textContent = `${index + 1}. 相簿：${album ? albumOptionLabel(album, item.collection) : "（相簿已刪除）"}`;
      }
      const controls = document.createElement("div");
      controls.className = "order-item-controls";
      const up = document.createElement("button");
      up.type = "button";
      up.textContent = "上移";
      up.disabled = index === 0;
      up.addEventListener("click", () => {
        if (index === 0) return;
        [draftItems[index - 1], draftItems[index]] = [draftItems[index], draftItems[index - 1]];
        dirty = true;
        renderItems();
      });
      const down = document.createElement("button");
      down.type = "button";
      down.textContent = "下移";
      down.disabled = index === draftItems.length - 1;
      down.addEventListener("click", () => {
        if (index === draftItems.length - 1) return;
        [draftItems[index], draftItems[index + 1]] = [draftItems[index + 1], draftItems[index]];
        dirty = true;
        renderItems();
      });
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "danger";
      remove.textContent = "移除";
      remove.addEventListener("click", () => {
        draftItems.splice(index, 1);
        dirty = true;
        renderItems();
      });
      controls.append(up, down, remove);
      head.append(label, controls);
      row.append(head);
      itemsEl.append(row);
    });
  }
  renderPreview();
}

function renderPreview() {
  previewEl.replaceChildren();
  const visible = [];
  for (const item of draftItems) {
    if (item.kind === "flight") {
      const flight = flights.find(f => f.id === item.flightId);
      if (flight?.published) {
        visible.push(flight.to ? `${flight.from} → ${flight.to}` : flight.from);
      }
    } else {
      const album = albums.find(a => a.id === item.albumKey);
      const count = album ? publicAlbumCount(album.id, item.collection) : 0;
      if (album && count > 0) {
        visible.push(`${album.name}（${count} 張）→`);
      }
    }
  }
  if (!visible.length) {
    const p = document.createElement("p");
    p.className = "muted";
    p.textContent = "目前沒有公開可見項目；即使設為公開，Journal 仍會隱藏此行程。";
    previewEl.append(p);
    return;
  }
  const ol = document.createElement("ol");
  for (const text of visible) {
    const li = document.createElement("li");
    li.textContent = text;
    ol.append(li);
  }
  previewEl.append(ol);
}

function clearForm() {
  editing = null;
  draftItems = [];
  dirty = false;
  form.reset();
  form.elements.published.checked = false;
  $("#heading").textContent = "新增行程";
  renderItems();
}

function loadTrip(trip) {
  if (dirty && !confirm("尚有未儲存的行程變更，確定放棄？")) return;
  editing = trip.id;
  form.elements.title.value = trip.title;
  form.elements.published.checked = Boolean(trip.published);
  draftItems = trip.items.map(item => ({ ...item }));
  dirty = false;
  $("#heading").textContent = "編輯行程";
  renderItems();
  note("");
}

function renderRecords() {
  recordsEl.replaceChildren();
  if (!trips.length) {
    const p = document.createElement("p");
    p.className = "muted";
    p.textContent = "尚未建立任何行程。";
    recordsEl.append(p);
    return;
  }
  for (const trip of trips) {
    const row = document.createElement("div");
    row.className = "flight-row";
    const info = document.createElement("div");
    const title = document.createElement("strong");
    title.textContent = trip.title;
    const meta = document.createElement("div");
    meta.className = "muted";
    meta.textContent = `${trip.published ? "公開" : "草稿"} · ${trip.items.length} 個項目`;
    info.append(title, meta);
    const actions = document.createElement("div");
    actions.className = "actions";
    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.textContent = "編輯";
    editBtn.addEventListener("click", () => loadTrip(trip));
    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "danger";
    delBtn.textContent = "刪除";
    delBtn.addEventListener("click", async () => {
      if (!confirm(`確定刪除行程「${trip.title}」？原始航段與相簿不會被刪除。`)) return;
      fields.disabled = true;
      note("正在刪除行程…");
      try {
        await api("trips/" + trip.id, "DELETE");
        if (editing === trip.id) clearForm();
        await refresh();
        note("已刪除行程。");
      } catch (error) {
        note(error.message, true);
      } finally {
        fields.disabled = false;
      }
    });
    actions.append(editBtn, delBtn);
    row.append(info, actions);
    recordsEl.append(row);
  }
}

async function refresh() {
  const [t, f, a, p] = await Promise.all([
    api("trips"),
    api("flights"),
    api("albums"),
    api("photos"),
  ]);
  trips = t.trips;
  flights = f.flights;
  albums = a.albums;
  photos = p.photos;
  populatePickers();
  renderItems();
  renderRecords();
}

$("#add-flight").addEventListener("click", () => {
  const flightId = flightPick.value;
  if (!flightId) return;
  if (draftItems.some(i => i.kind === "flight" && i.flightId === flightId)) {
    return note("此航段已在行程中。", true);
  }
  draftItems.push({ kind: "flight", flightId });
  flightPick.value = "";
  dirty = true;
  note("");
  renderItems();
});

$("#add-album").addEventListener("click", () => {
  const value = albumPick.value;
  if (!value) return;
  const [albumKey, collection] = value.split(":");
  if (draftItems.some(i => i.kind === "album" && i.albumKey === albumKey && i.collection === collection)) {
    return note("此相簿已在行程中。", true);
  }
  draftItems.push({ kind: "album", albumKey, collection });
  albumPick.value = "";
  dirty = true;
  note("");
  renderItems();
});

form.addEventListener("input", () => { dirty = true; });
$("#cancel").addEventListener("click", () => {
  if (dirty && !confirm("確定清除目前的行程編輯內容？")) return;
  clearForm();
  note("");
});

form.addEventListener("submit", async event => {
  event.preventDefault();
  fields.disabled = true;
  note("正在儲存行程…");
  try {
    const body = {
      title: form.elements.title.value.trim(),
      published: form.elements.published.checked,
      items: draftItems,
    };
    await api(editing ? "trips/" + editing : "trips", editing ? "PUT" : "POST", body);
    clearForm();
    await refresh();
    note("已儲存行程。");
  } catch (error) {
    note(error.message, true);
  } finally {
    fields.disabled = false;
  }
});

try {
  await refresh();
  fields.disabled = false;
} catch (error) {
  note("無法載入行程資料：" + error.message, true);
}

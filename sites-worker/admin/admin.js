import { cleanPhoto } from "/photo-admin/clean-photo.js";
import { parse } from "/photo-admin/exifr.js";

import { loadPlaces } from "/photo-places.js";

const $ = selector => document.querySelector(selector);
async function showCity(field) {
  const hint = field.nextElementSibling;
  const value = field.value.trim();
  if (!value) {
    hint.textContent = "請填寫城市及國家，例如 Tokyo, JP 或 Seattle, WA, US。地圖只標示城市中心。";
    return;
  }
  try {
    const lookup = await loadPlaces();
    if (field.value.trim() !== value) return;
    const city = lookup(value);
    hint.textContent = city
      ? "公開後顯示於地圖 · " + [...new Set([city.name, city.region, city.country].filter(Boolean))].join(", ")
      : "無法確定城市，請補上國家或州名，或改用英文城市名。仍可儲存，但不會標記。";
  } catch {
    hint.textContent = "暫時無法讀取城市資料。";
  }
}
for (const field of document.querySelectorAll('input[name="location"]')) {
  const hint = document.createElement("small");
  hint.setAttribute("role", "status");
  field.after(hint);
  field.placeholder = "城市, 國家";
  field.addEventListener("input", () => showCity(field));
  field.form.addEventListener("reset", () => queueMicrotask(() => showCity(field)));
  showCity(field);
}

const form = $("#editor");
const input = form.elements;
const uploadForm = $("#upload-form");
const albumForm = $("#album-form");
const exifNames = ["camera", "lens", "focalLength", "aperture", "shutter", "iso", "takenAt"];
const detailNames = ["title", "location", ...exifNames];
const photoTypes = ["image/jpeg", "image/png", "image/webp"];
const base = "/api/photo-admin";
let photos = [], albums = [], cover = null, view = "all", activeId = null, selected = new Set();
let editingAlbum = null, processing = false, dirty = false;
let uploadRunning = false, uploadPreparing = false, pendingPhoto = null, uploadPreviewUrl = null, selectionVersion = 0;
try {
  const theme = localStorage.getItem("theme");
  if (theme === "light" || theme === "dark") document.documentElement.dataset.theme = theme;
} catch {}

function message(text = "", error = false) {
  $("#status").textContent = text;
  $("#status").dataset.error = String(error);
}

async function request(path, options = {}) {
  const res = await fetch(base + path, options);
  const result = await res.json();
  if (!res.ok) throw new Error(result.error || "操作失敗，請稍後再試。");
  return result;
}
function jsonRequest(path, method, body = {}) {
  return request(path, { method, headers: {"Content-Type":"application/json"}, body: JSON.stringify(body) });
}

function confirmDiscard() {
  return !dirty || confirm("尚有未儲存的照片資訊，確定捨棄變更？");
}
function albumLabel(key, list = albums) {
  return list.find(album => album.id === key)?.name ?? "未分類";
}
function currentPhoto() { return photos.find(photo => photo.id === activeId); }

function optionsFor(select, key = "") {
  const collection = select.form?.elements.collection?.value;
  const choices = albums.filter(album => !collection || !album.collection || album.collection === collection);
  select.replaceChildren(new Option("未分類", ""), ...choices.map(album =>
    new Option((album.collection === "oshikatsu" ? "★ " : "") + album.name, album.id)));
  select.value = choices.some(a => a.id === key) ? key : "";
}
function viewPhotos() {
  const visibility = $("#visibility-filter").value;
  const list = photos.filter(photo =>
    (view === "all"
      || (view === "photography" && photo.collection !== "oshikatsu")
      || (view === "oshikatsu" && photo.collection === "oshikatsu")
      || (view === "unsorted" ? !photo.albumKey : photo.albumKey === view)) &&
    (visibility === "all" || photo.published === (visibility === "public"))
  );
  const sort = $("#sort").value;
  const date = photo => photo.details.takenAt || photo.createdAt || "";
  return list.sort((a,b) => sort === "taken" ? date(b).localeCompare(date(a)) || String(b.createdAt).localeCompare(String(a.createdAt))
    : sort === "old" ? String(a.createdAt).localeCompare(String(b.createdAt)) : String(b.createdAt).localeCompare(String(a.createdAt)));
}

function activateView(key) {
  if (processing || !confirmDiscard()) return;
  view = key; selected.clear(); activeId = null; dirty = false;
  render();
}
function folderButton(key, label, icon, count, movable) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "nav-item";
  button.setAttribute("aria-current", String(view === key));
  const glyph = document.createElement("span"); glyph.className = "nav-icon"; glyph.textContent = icon; glyph.setAttribute("aria-hidden", "true");
  const name = document.createElement("span"); name.className = "nav-name"; name.textContent = label;
  const total = document.createElement("span"); total.className = "nav-count"; total.textContent = String(count);
  button.append(glyph,name,total);
  button.disabled = processing;
  button.addEventListener("click", () => activateView(key));
  if (movable) {
    button.addEventListener("dragover", event => {
      if (!event.dataTransfer.types.includes("application/x-mangoz-photos")) return;
      event.preventDefault(); event.dataTransfer.dropEffect = "move"; button.classList.add("drag-over");
    });
    button.addEventListener("dragleave", () => button.classList.remove("drag-over"));
    button.addEventListener("drop", event => {
      event.preventDefault(); button.classList.remove("drag-over");
      try {
        const ids = JSON.parse(event.dataTransfer.getData("application/x-mangoz-photos"));
        if (Array.isArray(ids)) void bulk("move", {albumKey:key === "unsorted" ? null : key}, ids.filter(id => photos.some(photo => photo.id === id)));
      } catch {}
    });
  }
  return button;
}

function renderNav() {
  $("#library").replaceChildren(
    folderButton("all", "所有照片", "▧", photos.length, false),
    folderButton("photography", "攝影集", "◫", photos.filter(photo => photo.collection !== "oshikatsu").length, false),
    folderButton("oshikatsu", "推し活", "★", photos.filter(photo => photo.collection === "oshikatsu").length, false),
    folderButton("unsorted", "未分類", "▤", photos.filter(photo => !photo.albumKey).length, true)
  );
  $("#albums").replaceChildren(...albums.map(album => {
    const row = document.createElement("div"); row.className = "album-row";
    const folder = folderButton(album.id, album.name, album.collection === "oshikatsu" ? "★" : "▱", photos.filter(photo => photo.albumKey === album.id).length, true);
    const rename = document.createElement("button"); rename.type = "button"; rename.className = "album-rename-shortcut"; rename.textContent = "✎";
    rename.title = "更改相簿名稱"; rename.setAttribute("aria-label", "更改相簿名稱：" + album.name); rename.disabled = processing;
    rename.addEventListener("click", () => openAlbum(album)); row.append(folder, rename); return row;
  }));
}
function setActive(id) {
  if (processing || (activeId !== id && !confirmDiscard())) return;
  if (activeId === id) return;
  activeId = id; dirty = false;
  renderGrid(); renderInspector();
}
function photoCard(photo) {
  const card = document.createElement("article");
  card.className = "photo-card" + (activeId === photo.id ? " active" : "") + (selected.has(photo.id) ? " checked" : "");
  card.draggable = !processing;
  const open = document.createElement("button"); open.type = "button"; open.className = "photo-open"; open.disabled = processing;
  open.setAttribute("aria-label", "編輯 " + (photo.title || "未命名照片"));
  const img = document.createElement("img"); img.src = photo.thumbnailSrc; img.alt = photo.alt; img.loading = "lazy"; img.decoding = "async"; img.draggable = false;
  const meta = document.createElement("div"); meta.className = "photo-meta";
  const title = document.createElement("span"); title.className = "photo-title"; title.textContent = photo.title || "未命名照片";
  const sub = document.createElement("span"); sub.className = "photo-sub"; sub.textContent = [photo.collection === "oshikatsu" ? "推し活" : null, albumLabel(photo.albumKey), photo.details.takenAt].filter(Boolean).join(" · ");
  meta.append(title,sub); open.append(img,meta); card.append(open);
  open.addEventListener("click", () => setActive(photo.id));
  const label = document.createElement("label"); label.className = "photo-check";
  const check = document.createElement("input"); check.type = "checkbox"; check.checked = selected.has(photo.id); check.disabled = processing; check.setAttribute("aria-label","選取 " + (photo.title || "未命名照片"));
  check.addEventListener("change", () => {
    if (check.checked) selected.add(photo.id); else selected.delete(photo.id);
    card.classList.toggle("checked", check.checked); renderBulk();
  });
  label.append(check);
  const badge = document.createElement("span"); badge.className = "visibility" + (photo.published ? " public" : ""); badge.textContent = photo.published ? "Public" : "Private";
  card.append(label,badge);
  if (cover?.id === photo.id) {
    const tag = document.createElement("span"); tag.className = "cover-tag"; tag.textContent = "首頁封面"; card.append(tag);
  }
  card.addEventListener("dragstart", event => {
    const ids = selected.has(photo.id) ? [...selected] : [photo.id];
    event.dataTransfer.setData("application/x-mangoz-photos", JSON.stringify(ids)); event.dataTransfer.effectAllowed = "move";
  });
  return card;
}
function renderGrid() {
  const list = viewPhotos();
  const current = new Set(list.map(photo => photo.id));
  selected = new Set([...selected].filter(id => current.has(id)));
  $("#collection-title").textContent = view === "all" ? "所有照片" : view === "photography" ? "攝影集" : view === "oshikatsu" ? "推し活" : view === "unsorted" ? "未分類" : albumLabel(view);
  $("#collection-count").textContent = `${list.length} 張照片 · ${list.filter(p=>p.published).length} Public · ${list.filter(p=>!p.published).length} Private`;
  const album = albums.find(a => a.id === view);
  const links = $("#album-links");
  links.replaceChildren();
  if (album) {
    const members = photos.filter(p => p.albumKey === view);
    for (const collection of ["photography", "oshikatsu"]) {
      if (!members.some(p => p.published && p.collection === collection) || !album.publicId) continue;
      const link = document.createElement("a");
      link.href = "/album/?collection=" + collection + "&id=" + album.publicId;
      link.textContent = collection === "oshikatsu" ? "查看推し活相簿 ↗" : "查看攝影相簿 ↗";
      link.target = "_blank";
      link.rel = "noopener";
      links.append(link);
    }
    if (!links.childElementCount) links.textContent = "尚無公開照片，相簿僅自己可見。";
    if (!members.length) {
      const remove = document.createElement("button");
      remove.type = "button";
      remove.textContent = "刪除空相簿";
      remove.disabled = processing;
      remove.onclick = async () => {
        if (processing || !confirm("確定刪除空相簿「" + album.name + "」？")) return;
        setBusy(true);
        try {
          await jsonRequest("/albums/" + album.id, "DELETE", {});
          view = "all";
          await refresh();
          message("已刪除空相簿。");
        } catch (error) { message(error.message, true); } finally { setBusy(false); }
      };
      links.append(remove);
    }
  }
  $("#album-rename").hidden = !albums.some(album => album.id === view);
  $("#photos").replaceChildren(...list.map(photoCard));
  $("#empty").hidden = Boolean(list.length);
  $("#select-all").disabled = processing || !list.length;
  renderBulk();
}
function renderBulk() {
  $("#bulk").hidden = !selected.size;
  $("#clear-selection").hidden = !selected.size;
  $("#selection-count").textContent = `已選取 ${selected.size} 張照片`;
}
function renderInspector() {
  const photo = currentPhoto();
  form.hidden = !photo;
  $("#no-selection").hidden = Boolean(photo);
  if (!photo) return;
  for (const key of detailNames) input[key].value = photo.details[key] ?? "";
  showCity(input.location);
  input.collection.value = photo.collection === "oshikatsu" ? "oshikatsu" : "photography";
  optionsFor(input.albumKey, photo.albumKey);
  const album = albums.find(a => a.id === photo.albumKey);
  $("#album-cover").hidden = !album || !photo.published;
  $("#album-cover").textContent = album?.[photo.collection + "Cover"] === photo.id
    ? "取消指定相簿封面" : "設為相簿封面";
  input.published.value = String(photo.published);
  $("#preview").src = photo.src;
  $("#preview").alt = photo.alt;
  $("#fields").disabled = processing;
  $("#set-cover").disabled = processing || !photo.published || cover?.id === photo.id;
  $("#set-cover").textContent = cover?.id === photo.id ? "目前的首頁封面" : "設為首頁封面";
}
function renderCover() {
  const img = $("#current-cover"); img.hidden = !cover;
  if (cover) img.src = cover.thumbnailSrc; else img.removeAttribute("src");
  $("#cover-status").textContent = cover ? (cover.title || "未命名照片") + (cover.published ? " · Public" : " · Private（首頁顯示預設圖樣）") : "尚未設定封面。";
  $("#cover-clear").hidden = !cover;
  $("#cover-clear").disabled = processing;
}
function render() {
  renderNav(); renderGrid(); renderInspector(); renderCover();
  const target = $("#move-target").value;
  optionsFor($("#move-target"), target);
}
function setBusy(value) {
  processing = value;
  $("#retry-failed").disabled = value;
  for (const selector of ["#upload-open","#album-order-open","#album-new","#album-rename","#clear-selection","#make-public","#make-private","#bulk-location","#delete","#move","#move-target","#visibility-filter","#sort","#empty-upload"]) $(selector).disabled = value;
  $("#fields").disabled = value;
  const photo = currentPhoto();
  $("#set-cover").disabled = value || !photo?.published || cover?.id === photo.id;
  renderNav(); renderGrid(); renderCover();
}
async function refresh() {
  const [p,a,c] = await Promise.all([request("/photos"),request("/albums"),request("/cover")]);
  photos = p.photos; albums = a.albums; cover = c.photo;
  if (!["all", "photography", "oshikatsu", "unsorted"].includes(view) && !albums.some(album=>album.id===view)) view = "all";
  if (!currentPhoto() || !viewPhotos().some(photo => photo.id === activeId)) activeId = null;
  selected = new Set([...selected].filter(id=>photos.some(photo=>photo.id===id)));
  dirty = false; render();
}

form.addEventListener("input", () => { dirty = true; });
form.addEventListener("change", () => { dirty = true; });
form.addEventListener("submit", async event => {
  event.preventDefault();
  const photo = currentPhoto(); if (!photo || processing) return;
  const body = {...Object.fromEntries(detailNames.map(key=>[key,input[key].value.trim()])), collection:input.collection.value, albumKey:input.albumKey.value || null, published:input.published.value === "true"};
  setBusy(true); message("正在儲存照片資訊…");
  try {
    await jsonRequest("/photos/"+photo.id,"PATCH",body);
    await refresh(); message("已儲存照片資訊。");
  } catch(error) { message(error.message,true); } finally {setBusy(false);}
});

async function changeCover(photoId) {
  if (processing || dirty) {
    if (dirty) message("請先儲存照片資訊再設定封面。",true);
    return;
  }
  setBusy(true);
  try {
    const result = await jsonRequest("/cover","PUT",{photoId});
    cover = result.photo; renderGrid(); renderInspector(); renderCover();
    message(photoId ? "首頁封面已更新。" : "已移除首頁封面。");
  } catch(error) { message(error.message,true); }
  finally { setBusy(false); renderInspector(); }
}
$("#set-cover").addEventListener("click",()=>void changeCover(activeId));
$("#cover-clear").addEventListener("click",()=>void changeCover(null));

$("#select-all").addEventListener("click",()=>{selected = new Set(viewPhotos().map(photo=>photo.id)); renderGrid();});
$("#clear-selection").addEventListener("click",()=>{selected.clear();renderGrid();});
for (const id of ["#sort","#visibility-filter"]) $(id).addEventListener("change",()=>{renderGrid();});
function bulkChange(action, values, list = albums) {
  switch (action) {
    case "move": return "移至「" + albumLabel(values.albumKey, list) + "」";
    case "visibility": return values.published ? "設為公開" : "設為不公開";
    case "location": return values.location ? "地點改為「" + values.location + "」" : "清除地點";
    case "delete": return "永久刪除照片與檔案，此操作無法復原";
  }
}

function applied(action, values, photo) {
  if (action === "delete") return !photo;
  if (!photo) return false;
  if (action === "visibility") return photo.published === values.published;
  if (action === "move") return photo.albumKey === values.albumKey;
  return (photo.location || "") === values.location;
}

async function bulk(action, values = {}, ids = [...selected], retrying = false) {
  if (processing || !ids.length) return;
  ids = [...new Set(ids)];
  let latestPhotos = photos, latestAlbums = albums;
  const report = $("#batch-report");
  const retryButton = $("#retry-failed");
  if (retrying) {
    setBusy(true);
    message("正在核對最新照片狀態…");
    try {
      const [p, a] = await Promise.all([
        request("/photos"),
        action === "move" ? request("/albums") : null,
      ]);
      latestPhotos = p.photos;
      if (a) latestAlbums = a.albums;
    } catch {
      setBusy(false);
      return message("無法核對最新照片狀態，請稍後重試。", true);
    }
  }
  const before = new Map(latestPhotos.map(photo => [photo.id, photo]));
  if (retrying) {
    ids = ids.filter(id => before.has(id) && !applied(action, values, before.get(id)));
    if (!ids.length) {
      report.hidden = true;
      $("#batch-errors").replaceChildren();
      retryButton.hidden = true;
      retryButton.onclick = null;
      if (!dirty) {
        photos = latestPhotos;
        albums = latestAlbums;
        if (cover && !photos.some(photo => photo.id === cover.id)) cover = null;
        if (!["all", "photography", "oshikatsu", "unsorted"].includes(view) && !albums.some(album => album.id === view)) view = "all";
        if (!currentPhoto() || !viewPhotos().some(photo => photo.id === activeId)) activeId = null;
        selected = new Set([...selected].filter(id => photos.some(photo => photo.id === id)));
      }
      setBusy(false);
      if (!dirty) render();
      return message("沒有待重試的項目，原失敗照片已完成或已不存在。");
    }
  }
  const target = action === "move" && latestAlbums.find(a => a.id === values.albumKey);
  if (action === "move" && values.albumKey && !target) {
    if (retrying) setBusy(false);
    return message("目標相簿已不存在。", true);
  }
  if (target?.collection && ids.some(id => before.get(id)?.collection !== target.collection)) {
    if (retrying) setBusy(false);
    return message("選取的照片與相簿分類不同，請先調整照片分類。", true);
  }
  const change = bulkChange(action, values, latestAlbums);
  if (!confirmDiscard() || !confirm(`將對 ${ids.length} 張照片執行「${change}」。確定繼續？`)) {
    if (retrying) {
      setBusy(false);
      message("已取消重試。");
    }
    return;
  }
  report.hidden = true;
  dirty = false;
  if (!processing) setBusy(true);
  const errors = new Map();
  try {
    for (let offset = 0; offset < ids.length; offset += 50) {
      const group = ids.slice(offset, offset + 50);
      message(`正在更新 ${offset + group.length} / ${ids.length} 張照片…`);
      try {
        await jsonRequest("/bulk", "POST", { action, ids: group, ...values });
      } catch (error) {
        for (const id of group) errors.set(id, error.message);
      }
    }
    // A lost response can follow a successful write. Reconcile before offering a retry.
    selected.clear();
    await refresh();
    const after = new Map(photos.map(photo => [photo.id, photo]));
    const failed = ids.filter(id => !applied(action, values, after.get(id)));
    message(`完成 ${ids.length - failed.length} / ${ids.length} 張照片。 ${change}`, !!failed.length);
    if (failed.length) {
      const retry = failed.filter(id => after.has(id));
      selected = new Set(retry);
      const list = $("#batch-errors");
      list.replaceChildren();
      for (const id of failed) {
        const entry = document.createElement("li");
        const reason = after.has(id) ? errors.get(id) || "未套用變更" : "照片已不存在";
        entry.textContent = `${before.get(id)?.title || "未命名"} · ${id} — ${reason}`;
        list.append(entry);
      }
      retryButton.hidden = !retry.length;
      retryButton.textContent = `只重試失敗的 ${retry.length} 張 · ${change}`;
      retryButton.onclick = () => void bulk(action, values, retry, true);
      report.hidden = false;
    } else {
      $("#batch-errors").replaceChildren();
      retryButton.hidden = true;
      retryButton.onclick = null;
    }
  } catch {
    message("無法核對更新結果，請重新整理並檢查照片後再操作。", true);
  } finally { setBusy(false); }
}
$("#make-public").addEventListener("click",()=>void bulk("visibility",{published:true}));
$("#make-private").addEventListener("click",()=>void bulk("visibility",{published:false}));
$("#move").addEventListener("click",()=>void bulk("move",{albumKey:$("#move-target").value || null}));
$("#delete").addEventListener("click", () => void bulk("delete"));
$("#bulk-location").addEventListener("click",()=>{$("#location-form").reset();$("#location-dialog").showModal();});
$("#location-close").addEventListener("click",()=>$("#location-dialog").close());
$("#location-form").addEventListener("submit",event=>{
  event.preventDefault(); const location = event.currentTarget.elements.location.value.trim(); $("#location-dialog").close(); void bulk("location",{location});
});

for (const fields of [input, uploadForm.elements]) {
  fields.collection.addEventListener("change", () => optionsFor(fields.albumKey, fields.albumKey.value));
}
$("#album-cover").onclick = async () => {
  const photo = currentPhoto();
  const album = albums.find(a => a.id === photo?.albumKey);
  if (!album || processing) return;
  if (dirty) return message("請先儲存照片資訊。", true);
  const clear = album[photo.collection + "Cover"] === photo.id;
  setBusy(true);
  try {
    await jsonRequest("/albums/" + album.id + "/cover", "PUT", {
      collection: photo.collection, photoId: clear ? null : photo.id,
    });
    await refresh();
    message(clear ? "已改為自動選擇封面。" : "已設定相簿封面。");
  } catch (error) { message(error.message, true); } finally { setBusy(false); }
};

function openAlbum(album=null) {
  if (processing || !confirmDiscard()) return;
  editingAlbum = album;
  $("#album-type").hidden = Boolean(album);
  albumForm.elements.collection.value = view === "oshikatsu" || albums.find(a => a.id === view)?.collection === "oshikatsu" ? "oshikatsu" : "photography";
  $("#album-dialog-title").textContent = album ? "更改相簿名稱" : "新增相簿";
  albumForm.elements.name.value = album?.name ?? "";
  $("#album-error").textContent = ""; $("#album-dialog").showModal();
}
$("#album-new").addEventListener("click",()=>openAlbum());
$("#album-rename").addEventListener("click",()=>openAlbum(albums.find(a=>a.id===view)));
$("#album-close").addEventListener("click",()=>$("#album-dialog").close());
albumForm.addEventListener("submit",async event=>{
  event.preventDefault(); if (processing) return;
  setBusy(true); const submit = albumForm.querySelector('[type="submit"]'); submit.disabled=true;
  try {
    const saved = await jsonRequest(editingAlbum ? "/albums/"+editingAlbum.id : "/albums", editingAlbum ? "PATCH":"POST", {name:albumForm.elements.name.value, collection:albumForm.elements.collection.value});
    $("#album-dialog").close(); view=saved.id; activeId=null; selected.clear(); await refresh(); message("相簿已儲存。");
  } catch(error) { $("#album-error").textContent=error.message; } finally {submit.disabled=false;setBusy(false);}
});

const orderDialog = $("#album-order-dialog");
const orderForm = $("#album-order-form");
const orderCollection = $("#album-order-collection");
const orderList = $("#album-order-list");
const orderStatus = $("#album-order-status");
let orderDraft = [];
let orderDirty = false;
let activeOrderCollection = "photography";

function setOrderStatus(text = "", error = false) {
  orderStatus.textContent = text;
  orderStatus.dataset.error = String(error);
}

function loadOrderDraft(collection) {
  activeOrderCollection = collection;
  orderCollection.value = collection;
  const posKey = collection + "Position";
  const descKey = collection + "Description";
  orderDraft = albums
    .filter(album => !album.collection || album.collection === collection)
    .sort((a, b) => {
      const aSet = a[posKey] != null;
      const bSet = b[posKey] != null;
      if (aSet !== bSet) return aSet ? -1 : 1;
      if (aSet && a[posKey] !== b[posKey]) return a[posKey] - b[posKey];
      return a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
    })
    .map(album => ({ id: album.id, name: album.name, description: album[descKey] ?? "" }));
  orderDirty = false;
}

function renderOrderList(focusTarget = null) {
  orderList.replaceChildren();
  const hasItems = orderDraft.length > 0;
  orderCollection.disabled = processing;
  $("#album-order-close").disabled = processing;
  $("#album-order-save").disabled = processing || !hasItems;
  $("#album-order-reset").disabled = processing;
  if (!hasItems) {
    const empty = document.createElement("p");
    empty.className = "muted";
    empty.textContent = "此分類尚無可排序的相簿。";
    orderList.append(empty);
    return;
  }
  const controlsByIndex = [];
  orderDraft.forEach((item, index) => {
    const card = document.createElement("div");
    card.className = "order-item";
    const head = document.createElement("div");
    head.className = "order-item-head";
    const title = document.createElement("span");
    title.className = "order-item-title";
    title.textContent = `${index + 1}. ${item.name}`;
    const controls = document.createElement("div");
    controls.className = "order-item-controls";
    const up = document.createElement("button");
    up.type = "button";
    up.textContent = "上移";
    up.disabled = processing || index === 0;
    up.setAttribute("aria-label", `上移 ${item.name}`);
    up.addEventListener("click", () => {
      if (processing || index === 0) return;
      [orderDraft[index - 1], orderDraft[index]] = [orderDraft[index], orderDraft[index - 1]];
      orderDirty = true;
      renderOrderList({ index: index - 1, dir: "up" });
    });
    const down = document.createElement("button");
    down.type = "button";
    down.textContent = "下移";
    down.disabled = processing || index === orderDraft.length - 1;
    down.setAttribute("aria-label", `下移 ${item.name}`);
    down.addEventListener("click", () => {
      if (processing || index === orderDraft.length - 1) return;
      [orderDraft[index], orderDraft[index + 1]] = [orderDraft[index + 1], orderDraft[index]];
      orderDirty = true;
      renderOrderList({ index: index + 1, dir: "down" });
    });
    controlsByIndex.push({ up, down });
    controls.append(up, down);
    head.append(title, controls);

    const descRow = document.createElement("div");
    descRow.className = "order-item-desc";
    const descInput = document.createElement("input");
    descInput.type = "text";
    descInput.maxLength = 180;
    descInput.value = item.description;
    descInput.placeholder = "相簿簡短說明（選填，最多 180 字）";
    descInput.setAttribute("aria-label", `${item.name} 說明`);
    descInput.disabled = processing;
    descInput.addEventListener("input", () => {
      item.description = descInput.value;
      orderDirty = true;
    });
    const clear = document.createElement("button");
    clear.type = "button";
    clear.className = "subtle";
    clear.textContent = "清除";
    clear.disabled = processing;
    clear.setAttribute("aria-label", `清除 ${item.name} 說明`);
    clear.addEventListener("click", () => {
      if (processing) return;
      if (item.description !== "") orderDirty = true;
      item.description = "";
      descInput.value = "";
      descInput.focus();
    });
    descRow.append(descInput, clear);
    card.append(head, descRow);
    orderList.append(card);
  });
  if (focusTarget && controlsByIndex[focusTarget.index]) {
    const pair = controlsByIndex[focusTarget.index];
    const preferred = focusTarget.dir === "up" ? pair.up : pair.down;
    const fallback = focusTarget.dir === "up" ? pair.down : pair.up;
    (!preferred.disabled ? preferred : fallback).focus();
  }
}

$("#album-order-open").addEventListener("click", () => {
  if (processing || !confirmDiscard()) return;
  const active = view === "oshikatsu" || albums.find(a => a.id === view)?.collection === "oshikatsu" ? "oshikatsu" : "photography";
  loadOrderDraft(active);
  setOrderStatus("");
  renderOrderList();
  orderDialog.showModal();
});
$("#album-order-close").addEventListener("click", () => {
  if (processing) return;
  if (orderDirty && !confirm("尚有未儲存的相簿排序或說明變更，確定關閉並捨棄？")) return;
  orderDirty = false;
  orderDialog.close();
});
orderDialog.addEventListener("cancel", event => {
  if (processing) {
    event.preventDefault();
    return;
  }
  if (orderDirty && !confirm("尚有未儲存的相簿排序或說明變更，確定關閉並捨棄？")) {
    event.preventDefault();
    return;
  }
  orderDirty = false;
});
orderCollection.addEventListener("change", () => {
  if (processing) {
    orderCollection.value = activeOrderCollection;
    return;
  }
  if (orderDirty && !confirm("尚有未儲存的相簿排序或說明變更，確定切換分類並捨棄？")) {
    orderCollection.value = activeOrderCollection;
    return;
  }
  loadOrderDraft(orderCollection.value);
  setOrderStatus("");
  renderOrderList();
});
orderForm.addEventListener("submit", async event => {
  event.preventDefault();
  if (processing || !orderDraft.length) return;
  const collection = activeOrderCollection;
  setBusy(true);
  setOrderStatus("正在儲存相簿順序與說明…");
  renderOrderList();
  try {
    await jsonRequest("/albums/presentation", "PUT", {
      collection,
      items: orderDraft.map(({ id, description }) => ({ id, description: description.trim() })),
    });
    await refresh();
    loadOrderDraft(collection);
    setOrderStatus("已儲存相簿順序與說明。");
    message("已儲存相簿順序與說明。");
  } catch (error) {
    setOrderStatus(error.message, true);
  } finally {
    setBusy(false);
    renderOrderList();
  }
});
$("#album-order-reset").addEventListener("click", async () => {
  if (processing) return;
  const collection = activeOrderCollection;
  if (!confirm("確定重設此分類的相簿順序並清除說明？")) return;
  setBusy(true);
  setOrderStatus("正在重設相簿順序與說明…");
  renderOrderList();
  try {
    await jsonRequest("/albums/presentation", "PUT", { collection, reset: true });
    await refresh();
    loadOrderDraft(collection);
    setOrderStatus("已重設為預設順序。");
    message("已重設相簿順序與說明。");
  } catch (error) {
    setOrderStatus(error.message, true);
  } finally {
    setBusy(false);
    renderOrderList();
  }
});

function clearUploadPreview() {
  if (uploadPreviewUrl) URL.revokeObjectURL(uploadPreviewUrl);
  uploadPreviewUrl = null;
  $("#upload-preview").hidden = true;
  $("#upload-preview").removeAttribute("src");
}
function updateUploadButton() {
  $("#upload-submit").disabled = uploadRunning || uploadPreparing || !pendingPhoto;
}
function openUpload() {
  if (processing || !confirmDiscard()) return;
  uploadForm.reset(); pendingPhoto = null; uploadPreparing = false; selectionVersion++;
  clearUploadPreview();
  uploadForm.elements.collection.value = albums.find(a => a.id === view)?.collection ?? (view === "oshikatsu" ? "oshikatsu" : "photography");
  optionsFor(uploadForm.elements.albumKey, albums.some(album=>album.id===view) ? view : "");
  $("#file-count").textContent = "尚未選擇照片";
  $("#upload-progress").textContent = ""; $("#upload-progress").dataset.error = "false";
  updateUploadButton(); $("#upload-dialog").showModal();
}
async function selectUploadFile(file) {
  const version = ++selectionVersion;
  pendingPhoto = null; uploadPreparing = Boolean(file); clearUploadPreview();
  const progress = $("#upload-progress"); progress.dataset.error = "false";
  for (const key of exifNames) uploadForm.elements[key].value = "";
  $("#file-count").textContent = file ? file.name : "尚未選擇照片";
  progress.textContent = file ? "正在讀取照片與 EXIF…" : "";
  updateUploadButton();
  if (!file) return;
  try {
    await checkFile(file);
    if (version !== selectionVersion) return;
    const [prepared, tags] = await Promise.all([
      prepareImage(file),
      parse(file, {gps:false, pick:["DateTimeOriginal","CreateDate","Make","Model","LensModel","FocalLength","FNumber","ExposureTime","ISO"]}).catch(()=>undefined)
    ]);
    if (version !== selectionVersion) return;
    const values = readFields(tags ?? {});
    for (const key of exifNames) {
      const field = uploadForm.elements[key];
      const value = String(values[key] ?? "").trim();
      field.value = field.maxLength > 0 ? value.slice(0,field.maxLength) : value;
    }
    pendingPhoto = prepared;
    uploadPreviewUrl = URL.createObjectURL(prepared.display.blob);
    $("#upload-preview").src = uploadPreviewUrl; $("#upload-preview").hidden = false;
    progress.textContent = Object.values(values).some(Boolean) ? "準備完成。已讀取 EXIF，可在上傳前修改。" : "準備完成。沒有可讀取的 EXIF，可手動填寫。";
  } catch (error) {
    if (version !== selectionVersion) return;
    uploadForm.elements.file.value = "";
    $("#file-count").textContent = "尚未選擇照片";
    progress.dataset.error = "true"; progress.textContent = error.message;
  } finally {
    if (version === selectionVersion) { uploadPreparing = false; updateUploadButton(); }
  }
}
$("#upload-open").addEventListener("click",openUpload);
$("#empty-upload").addEventListener("click",openUpload);
$("#upload-close").addEventListener("click",()=>{if(!uploadRunning)$("#upload-dialog").close();});
$("#upload-dialog").addEventListener("cancel",event=>{if(uploadRunning)event.preventDefault();});
$("#upload-dialog").addEventListener("close",()=>{selectionVersion++;pendingPhoto=null;uploadPreparing=false;clearUploadPreview();updateUploadButton();});
uploadForm.elements.file.addEventListener("change",()=>void selectUploadFile(uploadForm.elements.file.files[0]));
const dropZone=$("#drop-zone");
dropZone.addEventListener("dragover",event=>{if(uploadRunning)return;event.preventDefault();dropZone.classList.add("drag-over");});
dropZone.addEventListener("dragleave",()=>dropZone.classList.remove("drag-over"));
dropZone.addEventListener("drop",event=>{
  event.preventDefault();dropZone.classList.remove("drag-over");if(uploadRunning)return;
  const files = event.dataTransfer.files;
  if(files.length!==1) { const progress=$("#upload-progress");progress.dataset.error="true";progress.textContent="一次只能選取一張照片。";return; }
  uploadForm.elements.file.value=""; void selectUploadFile(files[0]);
});
function exifDate(value) {
  if (value instanceof Date && Number.isFinite(value.getTime())) {
    const pad = (n) => String(n).padStart(2, "0");
    return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`;
  }
  if (typeof value === "string") return value.match(/^\d{4}:\d{2}:\d{2}/)?.[0].replaceAll(":", "-") ?? "";
  return "";
}

function readFields(tags) {
  const shutter = tags.ExposureTime;
  const make = tags.Make?.trim();
  const model = tags.Model?.trim();
  const camera = model && make && !model.toLowerCase().startsWith(make.toLowerCase())
    ? `${make} ${model}`
    : model || make;
  return {
    takenAt: exifDate(tags.DateTimeOriginal ?? tags.CreateDate),
    camera,
    lens: tags.LensModel,
    focalLength: tags.FocalLength ? `${tags.FocalLength} mm` : "",
    aperture: tags.FNumber ? `f/${tags.FNumber}` : "",
    shutter: shutter > 0 && shutter < 1 ? `1/${Math.round(1 / shutter)} s` : shutter ? `${shutter} s` : "",
    iso: tags.ISO,
  };
}

function isHeif(file) {
  return /^image\/hei[cf](?:-sequence)?$/i.test(file.type) || /\.hei[cf]$/i.test(file.name);
}

const MiB = 1024 * 1024;

async function checkFile(file) {
  if (!file?.size) throw new Error("檔案是空的，請重新選擇照片。");
  if (file.size > 100 * MiB) {
    const size = Math.ceil(file.size / MiB * 100) / 100;
    throw new Error(`原始照片為 ${size} MB，超過 100 MB 上限。請先縮小檔案再上傳。`);
  }
  if (photoTypes.includes(file.type) || isHeif(file)) return;
  // Some file pickers omit the MIME type. Check the signature before decoding.
  if (!file.type || file.type === "application/octet-stream") {
    const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
    const header = String.fromCharCode(...bytes);
    if (header.startsWith("RIFF") && header.slice(8) === "WEBP") return;
    if (header.startsWith("\x89PNG\r\n\x1a\n") || header.startsWith("\xff\xd8\xff")) return;
  }
  throw new Error("不支援此格式，請選擇 HEIC、HEIF、JPEG、PNG 或 WebP 照片。");
}

async function decodePhoto(file) {
  try {
    return await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    if (!isHeif(file)) throw new Error("無法開啟這張照片，請確認檔案完整。");
  }
  try {
    const { heicTo } = await import("/photo-admin/heic-to.js");
    return await heicTo({ blob: file, type: "bitmap" });
  } catch {
    throw new Error("無法解碼這張 HEIC／HEIF 照片。請重新匯出為 HEIC 或 JPEG 後再試。");
  }
}

let outputType;
function encodeType() {
  if (!outputType) {
    const test = document.createElement("canvas");
    test.width = test.height = 1;
    outputType = test.toDataURL("image/webp").startsWith("data:image/webp")
      ? "image/webp"
      : "image/jpeg";
  }
  return outputType;
}

async function renderImage(bitmap, limit, qualities, maxBytes, label) {
  const canvas = document.createElement("canvas");
  const type = encodeType();
  const context = canvas.getContext("2d", { alpha: type !== "image/jpeg" });
  if (!context) throw new Error("瀏覽器無法配置圖片記憶體，請縮小照片再試。");
  const longest = Math.max(bitmap.width, bitmap.height);
  try {
    // Encode from the original pixels each time. Reduce dimensions only as a last resort.
    for (const scale of [1, 0.8, 0.6]) {
      const size = Math.min(1, limit / longest) * scale;
      const width = canvas.width = Math.max(1, Math.round(bitmap.width * size));
      const height = canvas.height = Math.max(1, Math.round(bitmap.height * size));
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = "high";
      if (type === "image/jpeg") {
        context.fillStyle = "white";
        context.fillRect(0, 0, width, height);
      }
      context.drawImage(bitmap, 0, 0, width, height);
      for (const quality of qualities) {
        const blob = await new Promise(resolve => canvas.toBlob(resolve, type, quality));
        if (!blob?.size || blob.type !== type) {
          throw new Error(`瀏覽器無法產生${label}，請縮小照片或更換瀏覽器再試。`);
        }
        if (blob.size <= maxBytes) return { blob: await cleanPhoto(blob), width, height };
      }
    }
    throw new Error(`${label}壓縮後仍超過 ${maxBytes / 1024} KB，請縮小照片再試。`);
  } finally {
    canvas.width = canvas.height = 1;
  }
}

async function prepareImage(file) {
  const bitmap = await decodePhoto(file);
  try {
    const display = await renderImage(bitmap, 2560, [0.92, 0.88, 0.82, 0.75], 4 * MiB, "展示圖");
    const thumb = await renderImage(bitmap, 800, [0.82, 0.78, 0.72], 512 * 1024, "縮圖");
    return { display, thumb };
  } finally {
    bitmap.close();
  }
}


async function uploadOne(prepared, settings) {
  const { display, thumb } = prepared;
  const extension = display.blob.type==="image/webp"?"webp":"jpg";
  const data = new FormData();
  data.set("display",display.blob,`display.${extension}`);
  data.set("thumb",thumb.blob,`thumb.${extension}`);
  data.set("width",display.width); data.set("height",display.height);
  data.set("details",JSON.stringify(settings));
  const known = new Set(photos.map(photo => photo.id));
  let response;
  try {
    response = await fetch(base + "/photos", {method:"POST", body:data});
    if (response.ok) return await response.json();
  } catch { /* Check the owner feed before deciding whether the upload failed. */ }
  if (response && response.status >= 400 && response.status < 500) {
    const reason = await response.json().catch(() => ({}));
    throw new Error(reason.error || "上傳失敗，請檢查檔案及設定後重試。");
  }
  // Never automatically repeat an unacknowledged POST. Match both generated variants.
  pendingPhoto = null;
  $("#upload-progress").textContent = "連線中斷，正在核對是否已儲存…";
  try {
    const { photos: latest } = await request("/photos");
    for (const photo of latest) {
      if (known.has(photo.id) || photo.width !== display.width || photo.height !== display.height ||
          photo.albumKey !== settings.albumKey || photo.collection !== settings.collection ||
          photo.published !== settings.published || (photo.title || "") !== settings.title) continue;
      if (await sameImage(photo.thumbnailSrc, thumb.blob) && await sameImage(photo.src, display.blob)) return photo;
    }
  } catch { /* An inconclusive check must not trigger another upload. */ }
  throw new Error("未能確認上傳結果。請關閉視窗並重新整理照片庫，確認沒有這張照片後再重新選取檔案。");
}

async function sameImage(src, blob) {
  const response = await fetch(src, {cache:"no-store"});
  if (!response.ok) return false;
  const actual = new Uint8Array(await response.arrayBuffer());
  if (actual.length !== blob.size) return false;
  const expected = new Uint8Array(await blob.arrayBuffer());
  return actual.every((byte, i) => byte === expected[i]);
}
uploadForm.addEventListener("submit",async event=>{
  event.preventDefault(); if(uploadRunning || uploadPreparing || !pendingPhoto) return;
  const settings={
    ...Object.fromEntries(detailNames.map(key=>[key,uploadForm.elements[key].value.trim()])),
    collection:uploadForm.elements.collection.value,
    albumKey:uploadForm.elements.albumKey.value||null,
    published:uploadForm.elements.published.value==="true",
  };
  uploadRunning=true; setBusy(true);
  Array.from(uploadForm.elements).forEach(el=>el.disabled=true);
  const progress=$("#upload-progress"); progress.dataset.error="false"; progress.textContent="正在上傳照片…";
  let saved = null;
  try {
    saved=await uploadOne(pendingPhoto,settings);
    pendingPhoto=null;
    view=settings.albumKey || (settings.collection==="oshikatsu"?"oshikatsu":"unsorted");activeId=saved.id;selected.clear();
    $("#visibility-filter").value="all"; await refresh();
    $("#upload-dialog").close(); message("照片已上傳。");
  } catch(error) {
    progress.dataset.error="true";
    progress.textContent=saved ? "照片已上傳，但更新清單失敗，請重新整理後查看。" : error.message;
  } finally {
    uploadRunning=false;
    Array.from(uploadForm.elements).forEach(el=>el.disabled=false);
    updateUploadButton(); setBusy(false);
  }
});

try {
  setBusy(true);
  await jsonRequest("/albums/import","POST",{});
  await refresh();
} catch(error) {
  message("無法載入照片庫，請重新整理："+error.message,true);
} finally {
  setBusy(false);
}

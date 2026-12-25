const $ = (id) => document.getElementById(id);
const form = $("flight");
const fields = form.elements;
const submit = form.querySelector('[type="submit"]');
const api = "/api/photo-admin";
let airlines = {},
  airports = {},
  codes = [],
  records = [],
  editing = null,
  dirty = false;
try {
  const theme = localStorage.getItem("theme");
  if (theme === "light" || theme === "dark") document.documentElement.dataset.theme = theme;
} catch {}

function message(text, error = false) {
  $("feedback").textContent = text;
  $("feedback").dataset.error = String(error);
}

async function request(path, method = "GET", data) {
  const res = await fetch(api + path, {
    method,
    headers: data ? { "Content-Type": "application/json" } : {},
    body: data ? JSON.stringify(data) : undefined,
  });
  const result = await res.json();
  if (!res.ok) throw new Error(result.error ?? "請稍後再試。");
  return result;
}

function action(label, run) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  button.addEventListener("click", run);
  return button;
}

function route(row) {
  return row.from + (row.to ? " → " + row.to : "");
}

function codeFor(key) {
  return fields[key].value.split(" · ")[0].trim().toUpperCase();
}

function hint(key) {
  const code = codeFor(key);
  $(key + "-hint").textContent = Object.hasOwn(airports, code)
    ? airports[code][1]
    : code
      ? "請從清單選取機場或輸入三碼代號。"
      : key === "to"
        ? "只記錄造訪機場時可留空。"
        : "";
}

for (const key of ["from", "to"]) {
  function search() {
    hint(key);
    const q = fields[key].value.trim().toUpperCase();
    $("airports").replaceChildren();
    if (!q) return;
    const matches = codes.filter(
      (c) => c.startsWith(q) || airports[c].slice(0, 2).join(" ").toUpperCase().includes(q),
    );
    matches.sort((a, b) => Number(b.startsWith(q)) - Number(a.startsWith(q)));
    for (const c of matches.slice(0, 30)) {
      const option = document.createElement("option");
      option.value = [c, ...airports[c].slice(0, 2)].join(" · ");
      $("airports").append(option);
    }
  }
  fields[key].addEventListener("focus", search);
  fields[key].addEventListener("input", search);
}

function updateLabel() {
  submit.textContent = fields.published.checked
    ? "儲存並公開"
    : editing
      ? "儲存為草稿"
      : "儲存草稿";
}
form.addEventListener("input", () => {
  dirty = true;
  updateLabel();
});

function airlineIcon(code) {
  const img = document.createElement("img");
  img.className = "airline-icon";
  img.width = img.height = 28;
  img.alt = "";
  img.title = airlines[code];
  img.onerror = () => img.remove();
  img.src = "/airlines/" + code + ".png";
  return img;
}

function previewAirline() {
  const code = fields.carrier.value.toUpperCase();
  const preview = $("airline");
  preview.replaceChildren();
  if (code.length !== 2) return;
  if (airlines[code]) preview.append(airlineIcon(code), airlines[code]);
  else preview.textContent = "沒有對應標誌，將顯示航空公司代碼。";
}
fields.carrier.addEventListener("input", previewAirline);

function flightNumber() {
  return fields.carrier.value.toUpperCase() + fields.digits.value;
}

function validateNumber() {
  if (!flightNumber()) return true;
  for (const key of ["carrier", "digits"]) {
    const field = fields[key];
    if (!field.value || !field.reportValidity()) {
      field.focus();
      message("請填寫航空公司兩碼和 1 至 4 位航班數字。", true);
      return false;
    }
  }
  return true;
}

function fill(row = {}) {
  fields.carrier.value = row.flightNumber?.slice(0, 2) ?? "";
  previewAirline();
  fields.digits.value = row.flightNumber?.slice(2) ?? "";
  editing = row.id ?? null;
  dirty = false;
  $("heading").textContent = editing ? "編輯飛行紀錄" : "新增飛行紀錄";
  $("cancel").hidden = !editing;
  for (const key of ["from", "to", "date", "aircraft"]) fields[key].value = row[key] ?? "";
  fields.published.checked = Boolean(row.published);
  hint("from");
  hint("to");
  updateLabel();
}

function edit(row) {
  if (dirty && !confirm("要捨棄未儲存的內容嗎？")) return;
  fill(row);
  message("");
  fields.from.focus();
}
$("cancel").onclick = () => edit();

function render() {
  const live = records.filter((row) => row.published).length;
  $("total").textContent = `公開 ${live} · 草稿 ${records.length - live}`;
  $("records").replaceChildren();
  if (!records.length) $("records").textContent = "還沒有飛行紀錄。";
  for (const row of records) {
    const item = document.createElement("article");
    item.className = "flight-row";
    const info = document.createElement("div");
    const title = document.createElement("strong");
    title.textContent = route(row);
    const badge = document.createElement("span");
    badge.textContent = row.published ? "公開" : "草稿";
    if (row.published) badge.className = "live";
    const details = document.createElement("small");
    details.textContent = [
      row.flightNumber,
      airports[row.from]?.[0],
      airports[row.to]?.[0],
      row.date,
      row.aircraft,
    ]
      .filter(Boolean)
      .join(" · ");
    const carrier = row.flightNumber?.slice(0, 2);
    if (airlines[carrier]) info.append(airlineIcon(carrier));
    info.append(title, badge, details);
    const actions = document.createElement("div");
    actions.className = "actions";
    const remove = action("刪除", () => {
      if (confirm(`確定永久刪除 ${route(row)} ${row.date ?? ""}？`)) save(row.id, null);
    });
    remove.className = "danger";
    const toggle = action(row.published ? "取消公開" : "公開", () => {
      if (editing === row.id && dirty) return message("請先儲存或取消編輯。", true);
      save(row.id, { ...row, published: !row.published });
    });
    actions.append(
      action("編輯", () => edit(row)),
      toggle,
      remove,
    );
    item.append(info, actions);
    $("records").append(item);
  }
}

function busy(value) {
  form.querySelector("fieldset").disabled = value;
  document
    .querySelectorAll("#records button, #previous button")
    .forEach((b) => (b.disabled = value));
}

async function save(id, data, submitted = false) {
  busy(true);
  message("儲存中…");
  try {
    const result = await request(
      "/flights" + (id ? "/" + id : ""),
      !data ? "DELETE" : id ? "PUT" : "POST",
      data,
    );
    records = records.filter((row) => row.id !== result.id);
    if (data) records.unshift({ ...data, id: result.id });
    records.sort((a, b) => (b.date || "").localeCompare(a.date || ""));
    if (submitted || editing === id) fill();
    render();
    message(
      !data
        ? "已刪除紀錄。"
        : data.published
          ? "已公開，重新開啟 Journal 即可查看。"
          : "已存為草稿，訪客看不到這筆紀錄。",
    );
  } catch (error) {
    message(error.message, true);
  } finally {
    busy(false);
  }
}

form.onsubmit = (event) => {
  event.preventDefault();
  if (!validateNumber()) return;
  const from = codeFor("from"),
    to = codeFor("to");
  if (!Object.hasOwn(airports, from) || (to && !Object.hasOwn(airports, to)))
    return message("請確認機場代號。", true);
  if (from === to) return message("出發與抵達機場不能相同。", true);
  save(
    editing,
    {
      from,
      to,
      flightNumber: flightNumber(),
      aircraft: fields.aircraft.value.trim(),
      date: fields.date.value,
      published: fields.published.checked,
    },
    true,
  );
};

// Old logs belong to this browser. Never upload them on page load.
function showPrevious() {
  try {
    const rows = JSON.parse(localStorage.getItem("mango.flight-log.v1") || "[]");
    for (const row of rows) {
      if (
        !row ||
        !Object.hasOwn(airports, row.from) ||
        (row.to && !Object.hasOwn(airports, row.to))
      )
        continue;
      const { from, to, date } = row;
      $("previous").append(action(route(row) + " " + (date || ""), () => edit({ from, to, date })));
    }
    $("legacy").hidden = !$("previous").childElementCount;
  } catch {}
}

async function load() {
  $("retry").hidden = true;
  try {
    const [index, data] = await Promise.all([request("/airports"), request("/flights")]);
    airlines = data.airlines ?? {};
    airports = index;
    codes = Object.keys(airports);
    records = data.flights;
    render();
    showPrevious();
    busy(false);
    message("");
  } catch {
    message("無法載入飛行紀錄，請確認站主登入狀態。", true);
    $("retry").hidden = false;
  }
}
$("retry").onclick = load;
load();

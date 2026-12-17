// Shared by the public map and all three location fields in the owner UI.
// City names, aliases and rounded centers from GeoNames (CC BY 4.0).
const normalize = value => value.normalize("NFKD").replace(/\p{M}/gu, "")
  .trim().toLowerCase().replace(/臺/g, "台").replace(/\s+/g, " ");

const synonyms = new Map(Object.entries({
  "new york": "new york city", nyc: "new york city", "san fran": "san francisco",
  "台灣": "tw", "台湾": "tw", "日本": "jp", "美國": "us", "美国": "us",
  "英國": "gb", "法國": "fr", "韓國": "kr", "中國": "cn", usa: "us", uk: "gb",
}));

/** @typedef {{id:string,name:string,country:string,region:string,lat:number,lon:number}} City */
export function createPlaceLookup({ countries, regions, cities }) {
  const byName = new Map();
  const countryCodes = new Map();
  for (const [code, name] of Object.entries(countries)) {
    countryCodes.set(normalize(name), code);
    countryCodes.set(normalize(code), code);
  }
  for (const [id, name, country, region, lat, lon, aliases] of cities) {
    const entry = { id: String(id), name, country, region, lat, lon };
    for (const key of new Set([name, ...aliases].map(normalize))) {
      const list = byName.get(key) ?? [];
      list.push(entry);
      byName.set(key, list);
    }
  }

  /** @param {string} location @returns {City | undefined} */
  return function lookup(location) {
    const parts = location.split(/[,，、]/).map(normalize).filter(Boolean)
      .map(key => synonyms.get(key) ?? key);
    if (!parts.length) return;
    // Accept "city, region, country" and "landmark, city". Prefer a matching
    // region over a country abbreviation (e.g. Seattle, WA or Oakland, CA).
    const matches = (key, city) => normalize(regions[city.country + "." + city.region] ?? "") === key ||
      (city.country === "US" && normalize(city.region) === key);
    let country;
    const last = parts.at(-1);
    if (parts.length > 1 && !(byName.get(parts.at(-2)) ?? []).some(c => matches(last, c))) {
      country = countryCodes.get(last);
      if (country) parts.pop();
    }
    const candidates = parts.map(key => (byName.get(key) ?? []).filter(c => !country || country === c.country));
    const regional = candidates.flatMap((cities, i) => cities.filter(c => matches(parts[i + 1], c)));
    const choices = regional.length ? regional : candidates.find(list => list.length);
    if (choices?.length !== 1) return;
    const city = choices[0];
    return { ...city, region: regions[city.country + "." + city.region] ?? "" };
  };
}

let pending;
/** @returns {Promise<ReturnType<typeof createPlaceLookup>>} */
export function loadPlaces() {
  if (!pending) pending = fetch("/photo-cities.gz").then(async response => {
    if (!response.ok || !response.body) throw new Error("City index unavailable");
    const json = new Response(response.body.pipeThrough(new DecompressionStream("gzip")));
    return createPlaceLookup(await json.json());
  }).catch(error => { pending = undefined; throw error; });
  return pending;
}

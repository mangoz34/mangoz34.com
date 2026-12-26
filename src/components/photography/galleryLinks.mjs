/** @typedef {"photography" | "oshikatsu"} PhotoCollection */

/** @param {string} id @param {PhotoCollection} [collection] */
export function photoHref(id, collection = "photography") {
  const path = collection === "oshikatsu" ? "/oshikatsu/" : "/photography/";
  return path + "?" + new URLSearchParams({ photo: id });
}

/** @param {string} id @param {PhotoCollection} collection */
export function albumHref(id, collection) {
  return "/album/?" + new URLSearchParams({ collection, id });
}

/** @param {string} current @param {string} id */
export function photoLink(current, id) {
  const url = new URL(current);
  const album = url.searchParams.get("id") ?? "";
  if (url.pathname === "/album/" && /^[a-f0-9]{24}$/.test(album)) {
    const gallery = url.searchParams.get("collection") === "oshikatsu" ? "oshikatsu" : "photography";
    const link = new URL(albumHref(album, gallery), url.origin);
    link.searchParams.set("photo", id);
    return link.href;
  }
  const collection = /^\/oshikatsu\/?$/.test(url.pathname) ? "oshikatsu" : "photography";
  return new URL(photoHref(id, collection), url.origin).href;
}

export type PhotoCollection = "photography" | "oshikatsu";

export function photoHref(id: string, collection: PhotoCollection = "photography") {
  const path = collection === "oshikatsu" ? "/oshikatsu/" : "/photography/";
  return path + "?" + new URLSearchParams({ photo: id });
}

export function albumHref(id: string, collection: PhotoCollection) {
  return "/album/?" + new URLSearchParams({ collection, id });
}

export function photoLink(current: string, id: string) {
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

export function shuffleRound(ids: readonly string[], last?: string) {
  const order = [...ids];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  if (order.length > 1 && order[0] === last) {
    const j = 1 + Math.floor(Math.random() * (order.length - 1));
    [order[0], order[j]] = [order[j], order[0]];
  }
  return order;
}

export type GalleryContext = {
  album?: string | null;
  contact?: boolean;
  viewer?: boolean;
  origin?: string;
};

// Keep local browsing preferences out of copied links and leave router state to Next.
export function galleryContext(state: GalleryContext | null): GalleryContext {
  return {
    album: typeof state?.album === "string" ? state.album : null,
    contact: state?.contact === true,
    viewer: state?.viewer === true,
    origin: typeof state?.origin === "string" ? state.origin : undefined,
  };
}

export function placeLink(current: string, id: string, target: "photo-map" | "gallery") {
  const url = new URL(current);
  url.searchParams.delete("photo");
  if (id) url.searchParams.set("place", id);
  else url.searchParams.delete("place");
  url.hash = target;
  return url;
}

export interface Shuffle {
  order: string[];
  index: number;
  earlier: string[][];
  later: string[][];
}

export function beginShuffle(ids: readonly string[]): Shuffle {
  return { order: shuffleRound(ids), index: 0, earlier: [], later: [] };
}

// The same operation advances the open viewer and resumes a closed one.
// Keep a bounded number of rounds so crossing a boundary is reversible.
export function stepShuffle(state: Shuffle, direction: 1 | -1): Shuffle {
  const { order, earlier, later } = state;
  const index = state.index + direction;
  if (index >= 0 && index < order.length) return { ...state, index };
  if (direction === 1) {
    return {
      index: 0, order: later[0] ?? shuffleRound(order, order.at(-1)),
      earlier: [order, ...earlier.slice(0, 7)], later: later.slice(1),
    };
  }
  return {
    index: order.length - 1, order: earlier[0] ?? shuffleRound(order, order[0]).reverse(),
    earlier: earlier.slice(1), later: [order, ...later.slice(0, 7)],
  };
}

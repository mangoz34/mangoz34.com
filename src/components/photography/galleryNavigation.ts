export function photoLink(origin: string, id: string) {
  const url = new URL("/photography/", origin);
  url.searchParams.set("photo", id);
  return url.href;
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

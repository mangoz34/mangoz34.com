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

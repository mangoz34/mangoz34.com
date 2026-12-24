import type { Show } from "../../data/shows";

export interface ShowYear {
  year: string;
  entries: readonly Show[];
}

const SHOW_ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SHOW_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const INSTAGRAM_HOSTS = new Set(["instagram.com", "www.instagram.com"]);
const INSTAGRAM_POST_PATH = /^\/(p|reel)\/([A-Za-z0-9_-]+)\/?$/;

function formatEntryRef(index: number, id?: string): string {
  return id ? `shows[${index}] (id "${id}")` : `shows[${index}]`;
}

export function isValidShowDate(value: string): boolean {
  if (typeof value !== "string") return false;
  const match = SHOW_DATE_PATTERN.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;

  const check = new Date(Date.UTC(year, month - 1, day));
  return (
    check.getUTCFullYear() === year &&
    check.getUTCMonth() === month - 1 &&
    check.getUTCDate() === day
  );
}

export function formatShowDate(date: string): string {
  if (!isValidShowDate(date)) {
    throw new Error(`Invalid show date format (expected YYYY-MM-DD)`);
  }
  return `${date.slice(5, 7)}.${date.slice(8, 10)}`;
}

export function normalizeShowHref(
  raw: string | undefined,
  entryRef = "show",
): string | undefined {
  if (raw === undefined) return undefined;
  if (typeof raw !== "string") {
    throw new Error(`${entryRef}: field "href" must be a string`);
  }
  const trimmed = raw.trim();
  if (!trimmed) return undefined;

  if (trimmed.startsWith("//")) {
    throw new Error(`${entryRef}: field "href" must not be protocol-relative`);
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error(`${entryRef}: field "href" is not a valid URL`);
  }

  if (parsed.protocol !== "https:") {
    throw new Error(`${entryRef}: field "href" must use https`);
  }
  if (parsed.username !== "" || parsed.password !== "") {
    throw new Error(`${entryRef}: field "href" must not include credentials`);
  }
  if (parsed.port !== "") {
    throw new Error(`${entryRef}: field "href" must not specify a custom port`);
  }
  if (!INSTAGRAM_HOSTS.has(parsed.hostname.toLowerCase())) {
    throw new Error(
      `${entryRef}: field "href" must point to instagram.com or www.instagram.com`,
    );
  }

  const pathMatch = INSTAGRAM_POST_PATH.exec(parsed.pathname);
  if (!pathMatch) {
    throw new Error(
      `${entryRef}: field "href" must be an Instagram /p/<id>/ or /reel/<id>/ URL`,
    );
  }

  const [, kind, shortcode] = pathMatch;
  return `https://www.instagram.com/${kind}/${shortcode}/`;
}

function readRequiredText(
  value: unknown,
  field: string,
  entryRef: string,
): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`${entryRef}: field "${field}" is required`);
  }
  return value.trim();
}

function readOptionalText(
  value: unknown,
  field: string,
  entryRef: string,
): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "string") {
    throw new Error(`${entryRef}: field "${field}" must be a string`);
  }
  const trimmed = value.trim();
  return trimmed ? trimmed : undefined;
}

export function formatShowLinkLabel(show: Pick<Show, "artist" | "date" | "title">): string {
  const parts = [show.artist];
  if (show.title) parts.push(show.title);
  parts.push(show.date);
  return `${parts.join(", ")} (opens in a new tab)`;
}

export function groupShows(input: readonly Show[]): ShowYear[] {
  if (input.length === 0) return [];

  const seenIds = new Set<string>();
  const normalized: Show[] = input.map((entry, index) => {
    const rawId = typeof entry.id === "string" ? entry.id.trim() : "";
    const entryRef = formatEntryRef(index, rawId || undefined);

    if (!rawId) {
      throw new Error(`${entryRef}: field "id" is required`);
    }
    if (!SHOW_ID_PATTERN.test(rawId)) {
      throw new Error(
        `${entryRef}: field "id" must use lowercase letters, digits, and single hyphens`,
      );
    }
    if (seenIds.has(rawId)) {
      throw new Error(`${entryRef}: duplicate "id"`);
    }
    seenIds.add(rawId);

    if (typeof entry.date !== "string" || !isValidShowDate(entry.date)) {
      throw new Error(`${entryRef}: field "date" must be a valid YYYY-MM-DD date`);
    }

    const artist = readRequiredText(entry.artist, "artist", entryRef);
    const venue = readRequiredText(entry.venue, "venue", entryRef);
    const title = readOptionalText(entry.title, "title", entryRef);
    const city = readOptionalText(entry.city, "city", entryRef);
    const href = normalizeShowHref(entry.href, entryRef);

    const item: Show = {
      id: rawId,
      date: entry.date,
      artist,
      venue,
    };
    if (title !== undefined) item.title = title;
    if (city !== undefined) item.city = city;
    if (href !== undefined) item.href = href;
    return item;
  });

  normalized.sort((a, b) => b.date.localeCompare(a.date));

  const groups: ShowYear[] = [];
  for (const entry of normalized) {
    const year = entry.date.slice(0, 4);
    const current = groups.at(-1);
    if (current && current.year === year) {
      (current.entries as Show[]).push(entry);
    } else {
      groups.push({ year, entries: [entry] });
    }
  }

  return groups;
}

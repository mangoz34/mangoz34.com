// Only include public show dates and links Jerry has chosen to share.
export interface Show {
  id: string;
  date: string;
  artist: string;
  venue: string;
  title?: string;
  city?: string;
  href?: string;
  album?: string;
  count?: number;
}

export const shows: readonly Show[] = [];

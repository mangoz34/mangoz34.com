// Only include public show dates and links Jerry has chosen to share.
export interface Show {
  date: string;
  artist: string;
  venue: string;
  href?: string;
}

export const shows: Show[] = [];

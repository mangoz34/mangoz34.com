"use client";

import { useEffect } from "react";

// Fragments from old bookmarks are only visible in the browser.
export default function LegacyJournalLinks() {
  useEffect(() => {
    function forward() {
      const url = new URL(window.location.href);
      if (!["#flight-log", "#oshikatsu"].includes(url.hash) && !url.searchParams.has("airport")) return;
      url.pathname = "/journal/";
      if (!url.hash) url.hash = "flight-log";
      window.location.replace(url.href);
    }
    forward();
    window.addEventListener("hashchange", forward);
    return () => window.removeEventListener("hashchange", forward);
  }, []);
  return null;
}

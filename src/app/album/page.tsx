import { Suspense } from "react";
import AlbumView from "./AlbumView";

export const metadata = { title: "Album" };

export default function AlbumPage() {
  return <Suspense fallback={<p role="status">Loading album…</p>}><AlbumView /></Suspense>;
}

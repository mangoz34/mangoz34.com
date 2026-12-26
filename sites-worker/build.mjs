import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { extname, join } from "node:path";

const types = {
  ".css": "text/css; charset=utf-8",
  ".gz": "application/gzip",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".pdf": "application/pdf",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".xml": "application/xml; charset=utf-8",
};

async function addAsset(assets, url, file, type = types[extname(file)]) {
  if (!type) throw new Error(`Missing content type for ${file}`);
  assets[url] = [type, (await readFile(file)).toString("base64")];
}

async function addDirectory(assets, directory, prefix = "") {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = join(directory, entry.name);
    const url = `${prefix}/${entry.name}`;
    if (entry.isDirectory()) await addDirectory(assets, file, url);
    else if (entry.isFile()) await addAsset(assets, url, file);
  }
}

const assets = {};
// The current Next.js export is bundled with the Worker. Uploaded photos live in R2.
await addDirectory(assets, "out");
await addAsset(assets, "/photo-admin/index.html", "sites-worker/admin/index.html");
await addAsset(assets, "/photo-admin/admin.css", "sites-worker/admin/admin.css");
await addAsset(assets, "/photo-admin/admin.js", "sites-worker/admin/admin.js");
await addAsset(assets, "/photo-admin/exifr.js", "node_modules/exifr/dist/full.esm.js");
await addAsset(assets, "/photo-admin/heic-to.js", "node_modules/heic-to/dist/csp/heic-to.min.js");
await addAsset(assets, "/photo-admin/heic-to-license.txt", "node_modules/heic-to/LICENSE", types[".txt"]);

for (const file of ["review.html", "review.js", "shows.html", "shows.js", "clean-photo.js", "flights.html", "flights.js", "flights.css"]) {
  await addAsset(assets, "/photo-admin/" + file, "sites-worker/admin/" + file);
}
const airports = JSON.parse(await readFile("src/components/globe/airports.json", "utf8"));
const airlines = JSON.parse(await readFile("src/data/airlines.json", "utf8"));
// Inline the same URL builders used by the gallery into the single-file Worker.
const links = await readFile("src/components/photography/galleryLinks.mjs", "utf8");
const source = await readFile("sites-worker/index.mjs", "utf8");
await mkdir("dist/server", { recursive: true });
await writeFile("dist/server/index.js", `${links.replace(/^export /gm, "")}\n${source}\nconst airlineNames = ${JSON.stringify(airlines)};\nconst airportIndex = ${JSON.stringify(airports)};\nconst assets = ${JSON.stringify(assets)};\n`);

// Only process canvas output. Orientation has already been applied during decoding.
export async function cleanPhoto(blob) {
  const data = new Uint8Array(await blob.arrayBuffer());
  const view = new DataView(data.buffer);
  const invalid = () => { throw new Error("無法處理照片格式，請重新匯出後再試。"); };
  if (blob.type === "image/jpeg") {
    if (view.getUint16(0) !== 0xffd8) invalid();
    const parts = [];
    let start = 0;
    let offset = 2;
    while (offset < data.length) {
      const markerStart = offset;
      if (data[offset++] !== 255) invalid();
      while (data[offset] === 255) offset++;
      const marker = data[offset++];
      // Leave the compressed scan untouched. The Worker validates all scans.
      if (marker === 0xda) {
        if (!start) return blob;
        parts.push(data.subarray(start));
        return new Blob(parts, { type: blob.type });
      }
      if (offset + 2 > data.length) invalid();
      const length = view.getUint16(offset);
      if (length < 2 || offset + length > data.length) invalid();
      if (marker === 0xfe || (marker >= 0xe1 && marker <= 0xef && marker !== 0xe2 && marker !== 0xee)) {
        parts.push(data.subarray(start, markerStart));
        start = offset + length;
      }
      offset += length;
    }
    invalid();
  }
  if (blob.type !== "image/webp" || data.length < 20 ||
      view.getUint32(0) !== 0x52494646 || view.getUint32(8) !== 0x57454250) invalid();
  const parts = [data.subarray(0, 12)];
  let removed = 0;
  for (let offset = 12; offset < data.length;) {
    if (offset + 8 > data.length) invalid();
    const tag = String.fromCharCode(...data.subarray(offset, offset + 4));
    const size = view.getUint32(offset + 4, true);
    const end = offset + 8 + size + (size % 2);
    if (end > data.length) invalid();
    if (tag === "EXIF" || tag === "XMP ") {
      removed += end - offset;
    } else {
      if (tag === "VP8X" && size >= 1) data[offset + 8] &= ~0x0c;
      parts.push(data.subarray(offset, end));
    }
    offset = end;
  }
  if (!removed) return blob;
  view.setUint32(4, data.length - removed - 8, true);
  return new Blob(parts, { type: blob.type });
}

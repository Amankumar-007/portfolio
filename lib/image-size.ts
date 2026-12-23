import { closeSync, openSync, readSync } from "fs";
import { join } from "path";

/** Real pixel size of a file in /public (PNG or WebP), read at build time for accurate og:image tags. */
export function getImageSize(url: string): { width: number; height: number } {
  const file = join(process.cwd(), "public", decodeURI(url));
  const b = Buffer.alloc(32);
  const fd = openSync(file, "r");
  readSync(fd, b, 0, 32, 0);
  closeSync(fd);
  if (b.toString("ascii", 1, 4) === "PNG") return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
  if (b.toString("ascii", 8, 12) === "WEBP") {
    const kind = b.toString("ascii", 12, 16);
    if (kind === "VP8X") return { width: 1 + b.readUIntLE(24, 3), height: 1 + b.readUIntLE(27, 3) };
    if (kind === "VP8 ") return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
    if (kind === "VP8L") {
      const bits = b.readUInt32LE(21);
      return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
    }
  }
  throw new Error(`Unsupported image for og:image: ${url}`);
}

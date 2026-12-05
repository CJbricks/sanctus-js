/**
 * pngEncode.mjs
 * Deterministic PNG encoder for Sanctus art sheets (Node zlib only).
 *
 * WHY our own encoder:
 * npm PNG libraries can change filter choices or metadata between
 * versions. We always write the same IHDR/IDAT/IEND bytes for the same
 * pixels so `npm test` can assert byte-identical (or hash-identical) output.
 *
 * No colour profiles, no tEXt chunks — just RGBA filtered with "None".
 */

import zlib from "node:zlib";

/** CRC-32 table (ISO 3309 / PNG). Built once. */
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

/**
 * @param {Uint8Array} buf
 * @param {number} [start]
 * @param {number} [end]
 */
function crc32(buf, start = 0, end = buf.length) {
  let c = 0xffffffff;
  for (let i = start; i < end; i += 1) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

/**
 * Write one PNG chunk: length + type + data + crc.
 * @param {string} type  four-letter chunk type
 * @param {Uint8Array} data
 */
function chunk(type, data) {
  const typeBytes = Buffer.from(type, "ascii");
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  const forCrc = Buffer.concat([typeBytes, data]);
  crcBuf.writeUInt32BE(crc32(forCrc), 0);
  return Buffer.concat([len, typeBytes, data, crcBuf]);
}

/**
 * Encode an RGBA buffer as a PNG.
 * Compression uses a fixed zlib strategy so bytes stay stable.
 *
 * @param {number} width
 * @param {number} height
 * @param {Uint8ClampedArray|Uint8Array} rgba  length width*height*4
 * @returns {Buffer}
 */
export function encodePng(width, height, rgba) {
  // IHDR: width, height, 8-bit, RGBA, no interlace
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // colour type RGBA
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  // Raw image: each scanline starts with filter byte 0 (None).
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    const dest = y * (stride + 1);
    raw[dest] = 0;
    const src = y * stride;
    for (let i = 0; i < stride; i += 1) {
      raw[dest + 1 + i] = rgba[src + i];
    }
  }

  // WHY level 9 + Z_DEFAULT_STRATEGY: maximum compression, same settings
  // every run → same IDAT bytes for the same pixels.
  const compressed = zlib.deflateSync(raw, {
    level: 9,
    windowBits: 15,
    memLevel: 8,
    strategy: zlib.constants.Z_DEFAULT_STRATEGY,
  });

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    signature,
    chunk("IHDR", ihdr),
    chunk("IDAT", compressed),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

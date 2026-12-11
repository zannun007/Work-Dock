/*
 * Draw the Workdock app icons as PNG files, with no image library.
 * Run: node scripts/make-icons.mjs
 */
import { deflateSync } from 'node:zlib'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

const BG = [0x3e, 0x63, 0xdd]
const FG = [0xff, 0xff, 0xff]

const TABLE = (() => {
  const table = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    table[n] = c >>> 0
  }
  return table
})()

function crc32(buffer) {
  let crc = 0xffffffff
  for (const byte of buffer) crc = TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length, 0)
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body), 0)
  return Buffer.concat([length, body, crc])
}

function encodePng(size, pixels) {
  const header = Buffer.alloc(13)
  header.writeUInt32BE(size, 0)
  header.writeUInt32BE(size, 4)
  header[8] = 8 // bit depth
  header[9] = 6 // RGBA
  const raw = Buffer.alloc((size * 4 + 1) * size)
  for (let y = 0; y < size; y++) {
    const rowStart = y * (size * 4 + 1)
    raw[rowStart] = 0
    pixels.copy(raw, rowStart + 1, y * size * 4, (y + 1) * size * 4)
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

const clamp01 = (value) => Math.max(0, Math.min(1, value))

function roundedRect(x, y, half, radius) {
  const dx = Math.abs(x) - (half - radius)
  const dy = Math.abs(y) - (half - radius)
  const outside = Math.hypot(Math.max(dx, 0), Math.max(dy, 0))
  return outside + Math.min(Math.max(dx, dy), 0) - radius
}

function segmentDistance(x, y, ax, ay, bx, by) {
  const vx = bx - ax
  const vy = by - ay
  const wx = x - ax
  const wy = y - ay
  const t = clamp01((wx * vx + wy * vy) / (vx * vx + vy * vy))
  return Math.hypot(wx - vx * t, wy - vy * t)
}

const STROKE = [
  [0.26, 0.34, 0.38, 0.68],
  [0.38, 0.68, 0.5, 0.46],
  [0.5, 0.46, 0.62, 0.68],
  [0.62, 0.68, 0.74, 0.34],
]

/** Coverage of the white W at one point, 0 to 1. */
function markCoverage(x, y) {
  let best = 1
  for (const [ax, ay, bx, by] of STROKE) {
    const distance = segmentDistance(x, y, ax, ay, bx, by) - 0.045
    if (distance < best) best = distance
  }
  return best <= 0 ? 1 : 0
}

function draw(size) {
  const pixels = Buffer.alloc(size * size * 4)
  const samples = 3
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let inside = 0
      let mark = 0
      for (let sy = 0; sy < samples; sy++) {
        for (let sx = 0; sx < samples; sx++) {
          const u = (x + (sx + 0.5) / samples) / size
          const v = (y + (sy + 0.5) / samples) / size
          if (roundedRect(u - 0.5, v - 0.5, 0.5, 0.2) <= 0) inside += 1
          mark += markCoverage(u, v)
        }
      }
      const total = samples * samples
      const alpha = inside / total
      const white = mark / total
      const offset = (y * size + x) * 4
      for (let channel = 0; channel < 3; channel++) {
        pixels[offset + channel] = Math.round(BG[channel] * (1 - white) + FG[channel] * white)
      }
      pixels[offset + 3] = Math.round(alpha * 255)
    }
  }
  return encodePng(size, pixels)
}

mkdirSync(resolve(root, 'public'), { recursive: true })
for (const size of [192, 512]) {
  const file = resolve(root, 'public', `icon-${size}.png`)
  writeFileSync(file, draw(size))
  console.log(`wrote ${file}`)
}

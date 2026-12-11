import { readFile, mkdir, writeFile } from 'node:fs/promises'
import sharp from 'sharp'

/**
 * Build the Android icon and splash sources from `public/icon.svg`.
 * `@capacitor/assets` reads the files in `assets/` and writes every Android size.
 */

const iconSvg = await readFile('public/icon.svg', 'utf8')
const markPath =
  'M133 174 L195 348 L256 236 L317 348 L379 174'
const stroke =
  'fill="none" stroke="#ffffff" stroke-width="46" stroke-linecap="round" stroke-linejoin="round"'

const blue = '#3e63dd'
const dark = '#101216'

await mkdir('assets', { recursive: true })

/** The full tile: blue rounded square with the W mark. Used by older Android. */
await sharp(Buffer.from(iconSvg)).resize(1024, 1024).png().toFile('assets/icon-only.png')

/** The W mark alone, inside the adaptive icon safe zone. */
const foreground = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">
  <g transform="translate(512 512) scale(1.2) translate(-256 -256)">
    <path d="${markPath}" ${stroke} />
  </g>
</svg>`
await sharp(Buffer.from(foreground)).png().toFile('assets/icon-foreground.png')

/** Flat colour behind the foreground. */
await writeFile(
  'assets/icon-background.png',
  await sharp({
    create: { width: 1024, height: 1024, channels: 4, background: blue },
  })
    .png()
    .toBuffer(),
)

/** Splash: the W mark on the app background colour, one file per theme. */
function splashSvg(background, mark) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2732 2732" width="2732" height="2732">
  <rect width="2732" height="2732" fill="${background}" />
  <g transform="translate(1366 1366) scale(2.2) translate(-256 -256)">
    <path d="${markPath}" fill="none" stroke="${mark}" stroke-width="46" stroke-linecap="round" stroke-linejoin="round" />
  </g>
</svg>`
}

await sharp(Buffer.from(splashSvg('#f6f7f9', blue))).png().toFile('assets/splash.png')
await sharp(Buffer.from(splashSvg(dark, '#ffffff'))).png().toFile('assets/splash-dark.png')

console.log('Wrote assets/icon-only.png, icon-foreground.png, icon-background.png, splash.png, splash-dark.png')

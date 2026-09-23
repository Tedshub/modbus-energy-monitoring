/**
 * generate-favicon.js
 * Generates favicon.ico (16x16 + 32x32) and favicon.png (32x32)
 * matching the SICEKEL ApplicationLogo design:
 *   - slate-900 (#0f172a) rounded square background
 *   - sky-400  (#38bdf8) lightning bolt
 *   - emerald-500 (#10b981) pulse dot (top-right)
 *
 * Run: node generate-favicon.js
 * Requires: npm install sharp (already in most laravel setups via vite)
 */

const fs = require('fs');
const path = require('path');

// ------------------------------------------------------------------
// 1. Build an SVG string for a given pixel size
// ------------------------------------------------------------------
function buildSvg(size) {
    const r = Math.round(size * 0.22);   // corner radius ~22% of size
    const sw = size * 0.068;             // stroke-width
    const dotR = size * 0.11;            // pulse dot radius
    const dotCx = size * 0.845;
    const dotCy = size * 0.155;

    // Lightning path scaled from viewBox 0 0 24 24 → size×size
    // Original points: M13 2 L3 14 H12 L11 22 L21 10 H12 L13 2
    const s = size / 24;
    const pts = [
        [13, 2], [3, 14], [12, 14], [11, 22], [21, 10], [12, 10], [13, 2]
    ].map(([x, y]) => [x * s, y * s]);

    const d = `M${pts[0][0]} ${pts[0][1]} L${pts[1][0]} ${pts[1][1]} H${pts[2][0]} L${pts[3][0]} ${pts[3][1]} L${pts[4][0]} ${pts[4][1]} H${pts[5][0]} Z`;

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" fill="none">
  <rect width="${size}" height="${size}" rx="${r}" fill="#0f172a"/>
  <path d="${d}" stroke="#38bdf8" stroke-width="${sw.toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="${dotCx.toFixed(1)}" cy="${dotCy.toFixed(1)}" r="${dotR.toFixed(1)}" fill="#10b981"/>
</svg>`;
}

// ------------------------------------------------------------------
// 2. Try to generate PNG + ICO via sharp (if available)
// ------------------------------------------------------------------
async function main() {
    const outDir = path.join(__dirname, 'public');

    // Write clean SVG
    const svg32 = buildSvg(32);
    fs.writeFileSync(path.join(outDir, 'favicon.svg'), svg32, 'utf8');
    console.log('✓ favicon.svg written');

    let sharp;
    try {
        sharp = require('sharp');
    } catch {
        console.log('sharp not found — skipping PNG/ICO generation.');
        console.log('Run: npm install --save-dev sharp  then re-run this script.');
        return;
    }

    // 32×32 PNG
    const png32Buf = await sharp(Buffer.from(buildSvg(32))).png().toBuffer();
    fs.writeFileSync(path.join(outDir, 'favicon-32x32.png'), png32Buf);
    console.log('✓ favicon-32x32.png written');

    // 16×16 PNG
    const png16Buf = await sharp(Buffer.from(buildSvg(16))).png().toBuffer();
    fs.writeFileSync(path.join(outDir, 'favicon-16x16.png'), png16Buf);
    console.log('✓ favicon-16x16.png written');

    // ICO: a minimal single-image ICO containing the 32×32 PNG
    // ICO format: ICONDIR (6 bytes) + ICONDIRENTRY (16 bytes) + image data
    const img = png32Buf;
    const buf = Buffer.alloc(6 + 16 + img.length);
    // ICONDIR
    buf.writeUInt16LE(0,  0); // reserved
    buf.writeUInt16LE(1,  2); // type = 1 (icon)
    buf.writeUInt16LE(1,  4); // count = 1
    // ICONDIRENTRY
    buf.writeUInt8(32,    6); // width  (0 = 256)
    buf.writeUInt8(32,    7); // height
    buf.writeUInt8(0,     8); // color count
    buf.writeUInt8(0,     9); // reserved
    buf.writeUInt16LE(1, 10); // color planes
    buf.writeUInt16LE(32,12); // bits per pixel
    buf.writeUInt32LE(img.length, 14); // size of image data
    buf.writeUInt32LE(22, 18);         // offset of image data
    img.copy(buf, 22);

    fs.writeFileSync(path.join(outDir, 'favicon.ico'), buf);
    console.log('✓ favicon.ico written (32×32 PNG-in-ICO)');
}

main().catch(console.error);

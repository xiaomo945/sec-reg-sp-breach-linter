import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import assert from 'node:assert/strict';

const ROOT = path.resolve(import.meta.dirname, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
function crc32(b) { let c = 0xffffffff; for (let i = 0; i < b.length; i++) { c ^= b[i]; for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1); } return (c ^ 0xffffffff) >>> 0; }
function chunk(t, d) { const l = Buffer.alloc(4); l.writeUInt32BE(d.length, 0); const tb = Buffer.from(t, 'ascii'); const cr = Buffer.alloc(4); cr.writeUInt32BE(crc32(Buffer.concat([tb, d])), 0); return Buffer.concat([l, tb, d, cr]); }
function png(s = 128) {
  const raw = Buffer.alloc((s * 4 + 1) * s);
  for (let y = 0; y < s; y++) {
    const rs = y * (s * 4 + 1); raw[rs] = 0;
    for (let x = 0; x < s; x++) {
      const p = rs + 1 + x * 4, dx = x - s / 2, dy = y - s / 2, r = Math.sqrt(dx * dx + dy * dy);
      if (r < 22) { raw[p] = 239; raw[p + 1] = 68; raw[p + 2] = 68; raw[p + 3] = 255; }
      else if (r < 38 && r > 30) { raw[p] = 248; raw[p + 1] = 250; raw[p + 2] = 252; raw[p + 3] = 255; }
      else { raw[p] = r < 58 ? 30 : 2; raw[p + 1] = r < 58 ? 41 : 6; raw[p + 2] = r < 58 ? 59 : 23; raw[p + 3] = 255; }
    }
  }
  const ih = Buffer.alloc(13); ih.writeUInt32BE(s, 0); ih.writeUInt32BE(s, 4); ih[8] = 8; ih[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
function zip(es) {
  const ls = [], cs = []; let off = 0;
  for (const e of es) {
    const nb = Buffer.from(e.name, 'utf8'), raw = Buffer.isBuffer(e.data) ? e.data : Buffer.from(e.data, 'utf8'), cmp = zlib.deflateRawSync(raw, { level: 9 }), sum = crc32(raw);
    const l = Buffer.alloc(30); l.writeUInt32LE(0x04034b50, 0); l.writeUInt16LE(20, 4); l.writeUInt16LE(8, 8); l.writeUInt16LE(0x5821, 12); l.writeUInt32LE(sum, 14); l.writeUInt32LE(cmp.length, 18); l.writeUInt32LE(raw.length, 22); l.writeUInt16LE(nb.length, 26);
    ls.push(l, nb, cmp);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(8, 10); c.writeUInt16LE(0x5821, 14); c.writeUInt32LE(sum, 16); c.writeUInt32LE(cmp.length, 20); c.writeUInt32LE(raw.length, 24); c.writeUInt16LE(nb.length, 28); c.writeUInt32LE(off, 42);
    cs.push(c, nb); off += l.length + nb.length + cmp.length;
  }
  const cds = cs.reduce((a, b) => a + b.length, 0), eo = Buffer.alloc(22);
  eo.writeUInt32LE(0x06054b50, 0); eo.writeUInt16LE(es.length, 8); eo.writeUInt16LE(es.length, 10); eo.writeUInt32LE(cds, 12); eo.writeUInt32LE(off, 16);
  return Buffer.concat([...ls, ...cs, eo]);
}
const xe = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
fs.mkdirSync(path.join(ROOT, 'media'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'media/icon.png'), png(128));
const ct = `<?xml version="1.0" encoding="utf-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension=".json" ContentType="application/json"/><Default Extension=".js" ContentType="application/javascript"/><Default Extension=".md" ContentType="text/markdown"/><Default Extension=".png" ContentType="image/png"/><Default Extension=".svg" ContentType="image/svg+xml"/><Default Extension=".txt" ContentType="text/plain"/><Default Extension=".vsixmanifest" ContentType="text/xml"/></Types>`;
const mf = `<?xml version="1.0" encoding="utf-8"?><PackageManifest Version="2.0.0" xmlns="http://schemas.microsoft.com/developer/vsx-schema/2011"><Metadata><Identity Language="en-US" Id="${xe(pkg.name)}" Version="${xe(pkg.version)}" Publisher="${xe(pkg.publisher)}"/><DisplayName>${xe(pkg.displayName)}</DisplayName><Description xml:space="preserve">${xe(pkg.description)}</Description><Tags>${xe(pkg.keywords.join(','))}</Tags><Categories>${xe(pkg.categories.join(','))}</Categories><GalleryFlags>Public</GalleryFlags><Properties><Property Id="Microsoft.VisualStudio.Code.Engine" Value="${xe(pkg.engines.vscode)}"/><Property Id="Microsoft.VisualStudio.Services.Links.Source" Value="${xe(pkg.repository.url)}"/><Property Id="Microsoft.VisualStudio.Services.Links.Learn" Value="${xe(pkg.homepage)}"/></Properties><License>extension/LICENSE</License><Icon>extension/${xe(pkg.icon)}</Icon></Metadata><Installation><InstallationTarget Id="Microsoft.VisualStudio.Code"/></Installation><Dependencies/><Assets><Asset Type="Microsoft.VisualStudio.Code.Manifest" Path="extension/package.json" Addressable="true"/><Asset Type="Microsoft.VisualStudio.Services.Content.Details" Path="extension/README.md" Addressable="true"/><Asset Type="Microsoft.VisualStudio.Services.Content.Changelog" Path="extension/CHANGELOG.md" Addressable="true"/><Asset Type="Microsoft.VisualStudio.Services.Content.License" Path="extension/LICENSE" Addressable="true"/><Asset Type="Microsoft.VisualStudio.Services.Icons.Default" Path="extension/${xe(pkg.icon)}" Addressable="true"/></Assets></PackageManifest>`;
const entries = [{ name: '[Content_Types].xml', data: ct }, { name: 'extension.vsixmanifest', data: mf }];
for (const rel of ['package.json', 'README.md', 'CHANGELOG.md', 'LICENSE', 'src/regSpRules.js', 'src/extension.js', 'media/icon.png', 'media/banner.png', 'media/sidebar-icon.svg']) {
  const full = path.join(ROOT, rel);
  assert.ok(fs.existsSync(full), `Missing ${rel}`);
  entries.push({ name: `extension/${rel}`, data: fs.readFileSync(full) });
}
const out = path.join(ROOT, `${pkg.name}-${pkg.version}.vsix`);
const buf = zip(entries);
fs.writeFileSync(out, buf);
console.log(JSON.stringify({ ok: true, vsix: out, bytes: buf.length, entries: entries.length }));

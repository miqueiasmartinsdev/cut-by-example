// Uso: node tools/stills.mjs <composicao> <saida> <frames...>   (frames: 12 ou 10-20:5)
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition, openBrowser} from '@remotion/renderer';
import path from 'node:path';
import fs from 'node:fs';
const [comp, out, ...specs] = process.argv.slice(2);
const frames = [];
for (const s of specs) {
	const m = s.match(/^(\d+)-(\d+)(?::(\d+))?$/);
	if (m) { for (let f = +m[1]; f <= +m[2]; f += +(m[3] ?? 1)) frames.push(f); } else frames.push(+s);
}
fs.mkdirSync(out, {recursive: true});
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const browser = await openBrowser('chrome', {chromiumOptions: {gl: 'angle'}});
const composition = await selectComposition({serveUrl, id: comp, puppeteerInstance: browser, chromiumOptions: {gl: 'angle'}});
const t0 = Date.now();
for (const f of frames) {
	await renderStill({composition, serveUrl, frame: f, output: path.join(out, `r_${String(f).padStart(4, '0')}.jpg`), imageFormat: 'jpeg', jpegQuality: 90, puppeteerInstance: browser, onBrowserLog: (l) => { if (l.type === 'error' || l.type === 'warning') console.log('[browser]', l.type, l.text.slice(0, 300)); }, chromiumOptions: {gl: 'angle'}});
}
console.log(`${frames.length} frames em ${((Date.now() - t0) / 1000).toFixed(1)}s`);
await browser.close({silent: true});

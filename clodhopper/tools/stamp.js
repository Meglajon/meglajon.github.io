// Gives every file an address that changes when the game changes, so a phone never mixes
// saved old files with new ones. Run "npm run stamp" before putting a change online.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const root = new URL('../', import.meta.url), page = new URL('index.html', root);
const scripts = [...readdirSync(new URL('js/', root)).filter(f => f.endsWith('.js')).map(f => 'js/' + f), 'data/tracks.js'];
const hash = createHash('sha256');
for (const file of [...scripts, 'css/game.css', 'data/pace.json']) hash.update(file).update(readFileSync(new URL(file, root)));
const v = hash.digest('hex').slice(0, 8);
const map = JSON.stringify({ imports: Object.fromEntries(scripts.map(f => [`./${f}`, `./${f}?v=${v}`])) });
const html = readFileSync(page, 'utf8')
  .replace(/<html lang="en-GB"[^>]*>/, `<html lang="en-GB" data-version="${v}">`)
  .replace(/css\/game\.css[^"]*"/, `css/game.css?v=${v}"`)
  .replace(/\s*<script type="importmap">.*?<\/script>/s, '')
  .replace(/\s*<script type="module" src="js\/main\.js[^"]*"><\/script>/, `\n  <script type="importmap">${map}</script>\n  <script type="module" src="js/main.js?v=${v}"></script>`);
writeFileSync(page, html);
console.log('stamped', v);

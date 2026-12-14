/** Static deploy smoke checks; run after unit tests and before GitHub Pages upload. */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const required = [
  'index.html', '.nojekyll', 'assets/styles.css', 'assets/art-config.js',
  'src/main.js', 'src/quick-chat.js', 'src/fixed-game-config.js', 'src/resume-choice.js', 'src/room-join-status.js', 'src/room-roster.js', 'src/tile-order.js', 'src/match-result.js', 'src/online-core.js', 'src/relay-transport.js', 'src/peer-room.js', 'src/online-controller.js', 'src/rules.js', 'src/game.js', 'src/ai.js',
  'assets/jokers/joker_sanmao_smile.webp', 'assets/jokers/joker_sanmao_smirk.webp',
  'tests/quick-chat.test.mjs', 'tests/fixed-game-config.test.mjs', 'tests/resume-choice.test.mjs', 'tests/resume-controller.test.mjs', 'tests/room-roster.test.mjs', 'tests/room-join-status.test.mjs', 'tests/match-result.test.mjs', 'tests/game.test.mjs', 'tests/rules.test.mjs', 'tests/long-game.test.mjs', 'tests/online-core.test.mjs', 'tests/relay-transport.test.mjs', 'tests/online-integration.test.mjs', 'tests/tile-order.test.mjs',
];
for (const relativePath of required) {
  assert.ok(existsSync(resolve(root, relativePath)), `Missing deploy file: ${relativePath}`);
}
const html = readFileSync(resolve(root, 'index.html'), 'utf8');
assert.match(html, /猴三毛拉密/);
assert.match(html, /peerjs@1\.5\.5/);
assert.match(html, /id="create-room"/);
assert.match(html, /id="join-room"/);
assert.match(html, /id="host-start"/);
assert.match(html, /id="room-join-state"/);
assert.match(html, /id="room-player-count"/);
assert.match(html, /id="room-members"/);
assert.match(html, /id="room-ai-hint"/);
assert.match(html, /id="resume-overlay"/);
assert.match(html, /id="resume-previous"/);
assert.match(html, /id="resume-new"/);
const entry = readFileSync(resolve(root, 'src/main.js'), 'utf8');
assert.match(entry, /chooseResumeCandidate/);
assert.match(entry, /showResumeDecision\(startupCandidate\)/);
assert.doesNotMatch(entry, /online\.restoreHost\(\)\.catch/, 'Never auto-resume a saved host');
assert.doesNotMatch(entry, /if \(saved && !incomingRoom/, 'Never auto-resume a saved solo match');
assert.match(html, /固定 4 人對局/);
assert.doesNotMatch(html, /id="seat-count"/, 'Player count chooser must be removed.');
assert.match(html, /rel="canonical" href="https:\/\/yiq1796\.github\.io\/Rummikub_Web\/"/);
assert.match(html, /id="result-dialog"/);
assert.match(html, /id="result-banner"/);
assert.match(html, /id="quick-chat-title"/);
assert.match(html, /id="quick-taunts"/);
assert.match(html, /id="quick-emotes"/);
assert.match(html, /id="quick-chat-feed"/);
assert.match(html, /id="result-scores"/);
assert.match(html, /id="result-rematch"/);
assert.match(html, /id="banner-rematch"/);
assert.match(html, /id="rematch-status"/);
assert.match(html, /class="turn-console"/);
assert.match(html, /class="control-bank"/);
assert.match(html, /class="playfield"/);
assert.match(html, /class="lobby-hero"/);
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
assert.equal(new Set(ids).size, ids.length, 'No duplicate DOM IDs');
for (const match of entry.matchAll(/\$\('([^']+)'\)/g)) {
  assert.ok(ids.includes(match[1]), 'Missing DOM hook: ' + match[1]);
}
const styles = readFileSync(resolve(root, 'assets/styles.css'), 'utf8');
assert.match(styles, /--tile-band:#e31e36/);
assert.doesNotMatch(html + styles, /assets\/club\/|\.\/club\/|banana-color\/art|knowledge-arena\/art/);
assert.ok(!existsSync(resolve(root, 'assets/club')), 'Copied sibling game artwork must not remain');
assert.match(styles, /grid-template-areas:"rail hud" "rail board"/);
assert.match(styles, /--tile-band:#1266e0/);
assert.match(styles, /--tile-band:#ffbf00/);
assert.match(styles, /--tile-band:#161a21/);
assert.doesNotMatch(styles, /V0\.2\.8 — Sanmao woodland tabletop/);
assert.match(html, /type="module"\s+src="\.\/src\/main\.js(?:\?v=\d+)?"/);
assert.match(html, /<link\s+rel="stylesheet"\s+href="\.\/assets\/styles\.css(?:\?v=\d+)?"/);
assert.doesNotMatch(html, /<base\s+href=/i, 'Relative URLs must work on project Pages paths.');
const config = readFileSync(resolve(root, 'assets/art-config.js'), 'utf8');
for (const [slot, path] of Object.entries({
  jokerA: './assets/jokers/joker_sanmao_smile.webp',
  jokerB: './assets/jokers/joker_sanmao_smirk.webp'
})) {
  assert.ok(config.includes(`${slot}: '${path}'`), `${slot} must map to the approved image`);
  const data = readFileSync(resolve(root, path));
  assert.ok(data.length > 1000, `${slot} artwork is too small or invalid`);
  assert.equal(data.subarray(0, 4).toString(), 'RIFF', 'Expected WebP RIFF header');
  assert.equal(data.subarray(8, 12).toString(), 'WEBP', 'Expected WebP format');
}
assert.ok(!config.includes('jokerA: null') && !config.includes('jokerB: null'));
console.log('PASS - approved two Joker images replace placeholders, and relative URLs are valid');

// V0.5 asset gate — refuse a deploy with incomplete or altered binary art.
const artRoot=resolve(root,'assets/rummi-v050');
const {createHash}=await import('node:crypto');
const artManifest=JSON.parse(readFileSync(resolve(artRoot,'manifest.json'),'utf8'));
const artFiles=artManifest.files;
const faces=[];
for(const color of ['red','blue','yellow','black']) for(let n=1;n<=13;n++){
  const key='tiles/'+color+'-'+String(n).padStart(2,'0')+'.webp';
  assert.ok(artFiles[key], 'Missing numbered face: '+key);
  assert.deepEqual(artFiles[key].size,[192,256]);faces.push(artFiles[key].sha256);
}
assert.equal(new Set(faces).size,52);
for(const key of ['tiles/joker-a.webp','tiles/joker-b.webp','tiles/back.webp','scenes/lobby.webp','scenes/table.webp','scenes/victory.webp','scenes/defeat-candidate.webp','ui/rack.webp','ui/tray.webp','ui/dialog-candidate.webp']){
  assert.ok(artFiles[key],'Missing critical artwork: '+key);
}
for(const [key,meta] of Object.entries(artFiles)){
  assert.ok(!key.includes('..')&&!key.startsWith('/'));
  const bytes=readFileSync(resolve(artRoot,key));
  assert.equal(bytes.length,meta.bytes);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),meta.sha256);
  assert.equal(bytes.subarray(0,4).toString(),'RIFF');
  assert.equal(bytes.subarray(8,12).toString(),'WEBP');
}
console.log('PASS - independent artwork manifest, 52 unique faces, and WebP integrity');

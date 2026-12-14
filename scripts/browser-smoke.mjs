/** Real Chromium UI smoke test; no live multiplayer or external services required. */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.RUMMI_BROWSER_MODULE || 'playwright');
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.RUMMI_CHROME || undefined,
  args: ['--no-sandbox']
});
try {
  for (const viewport of [{width:1440,height:900},{width:390,height:844},{width:320,height:720},{width:844,height:390}]) {
    const context = await browser.newContext({viewport});
    try {
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      // Solo smoke must not depend on the remote signaling CDN.
      await page.route('https://cdn.jsdelivr.net/**', route => route.abort());
      await page.goto('http://127.0.0.1:8765/');
      assert.match(await page.title(), /V0\.5\.0/);
      await page.locator('#start-game .art-button-image').waitFor();
      assert.match(await page.locator('.lobby-hero').evaluate(el=>getComputedStyle(el).backgroundImage), /rummi-v050\/scenes\/lobby\.webp/);
      await page.locator('#start-game').click();
      await page.locator('#hand-tiles .tile').first().waitFor();
      assert.equal(await page.locator('#hand-tiles .tile').count(),14);
      assert.equal(await page.locator('#players .player-card').count(),4);
      assert.ok(await page.locator('#game.your-turn').count());
      await page.locator('#confirm-turn .art-button-image').waitFor();
      await page.locator('#hand-tiles .tile-art-image').first().waitFor();
      assert.equal(await page.locator('.seat-index').count(),4);
      assert.equal(await page.locator('#hand-tiles .tile-art-image').count(),14);
      await page.locator('#hand-tiles .tile-art-image').evaluateAll(images=>Promise.all(images.map(async img=>{await img.decode();if(img.naturalWidth!==192||img.naturalHeight!==256)throw new Error('invalid tile dimensions');})));
      assert.equal(await page.locator('#hand-tiles .tile .tile-number').count(),0);
      assert.match(await page.locator('.table-area').evaluate(el=>getComputedStyle(el).backgroundImage), /rummi-v050\/scenes\/table\.webp/);
      for (const id of ['create-meld','append-meld','stage-tiles','return-hand','sort-number','sort-color','reset-draft','draw-tile','confirm-turn']) {
        assert.equal(await page.locator('#'+id).count(),1);
        assert.ok(await page.locator('#'+id).isVisible(), 'Missing visible action: '+id);
        const box = await page.locator('#'+id).boundingBox();
        assert.ok(box.height>=44, 'Action too small: '+id);
      }
      await page.locator('#hand-tiles .tile').first().click();
      assert.equal(await page.locator('#hand-tiles .tile[aria-pressed="true"]').count(),1);
      await page.locator('#sort-color').click();
      assert.equal(await page.locator('#sort-color').getAttribute('aria-pressed'),'true');
      await page.locator('#sort-number').click();
      assert.equal(await page.locator('#sort-number').getAttribute('aria-pressed'),'true');
      const layout = await page.evaluate(() => {
        const rect = id => document.getElementById(id).getBoundingClientRect();
        const table = rect('table-melds'), hand = rect('hand-tiles'), controls = rect('confirm-turn');
        return {overflow:document.documentElement.scrollWidth-innerWidth,tableWidth:table.width,handTop:hand.top,tableTop:table.top,controlsTop:controls.top};
      });
      assert.ok(layout.overflow<=1,'Horizontal page overflow '+JSON.stringify(layout));
      assert.ok(layout.tableWidth>=viewport.width*(viewport.width>700?.65:.75),'Shared table is not full-width');
      assert.ok(layout.handTop>layout.tableTop && layout.controlsTop>layout.handTop,'Unexpected play section order');
      assert.deepEqual(errors,[]);
      console.log('PASS browser',viewport.width+'x'+viewport.height,JSON.stringify(layout));
    } finally { await context.close(); }
  }
} finally { await browser.close(); }

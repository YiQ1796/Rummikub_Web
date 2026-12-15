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
      const artwork = await page.locator('.hero-art img').evaluate(async img => {
        await img.decode();
        return {width: img.naturalWidth, height: img.naturalHeight, source: img.getAttribute('src')};
      });
      // The approved original Joker WebP is 96×96, not a full-size hero illustration.
      assert.deepEqual(artwork, {width:96,height:96,source:'./assets/jokers/joker_sanmao_smirk.webp'});
      assert.match(await page.title(), /V0\.4\.1/);
      assert.equal(await page.locator('.topbar').evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(255, 251, 245)');
      await page.locator('#start-game').click();
      await page.locator('#hand-tiles .tile').first().waitFor();
      assert.equal(await page.locator('#hand-tiles .tile').count(),14);
      assert.equal(await page.locator('.tile-suit').count(),0,'Rummikub has no suits');
      assert.ok(await page.locator('#hand-tiles .tile:not(.joker)').evaluateAll(tiles=>tiles.every(tile=>/^([1-9]|1[0-3])$/.test(tile.textContent.trim()))));
      assert.equal(await page.locator('#players .player-card').count(),4);
      assert.ok(await page.locator('#game.your-turn').count());
      const ui = await page.evaluate(() => ({
        grid: getComputedStyle(document.querySelector('.playfield')).gridTemplateAreas,
        button: getComputedStyle(document.querySelector('#confirm-turn')).borderBottomWidth,
        seatLabels: document.querySelectorAll('.seat-index').length,
        images: Array.from(document.images).map(img => img.getAttribute('src'))
      }));
      assert.equal(ui.seatLabels,4);
      assert.ok(parseFloat(ui.button)>=5);
      assert.match(await page.locator('#hand-tiles .tile').first().evaluate(el => getComputedStyle(el).backgroundImage), /linear-gradient/);
      assert.match(await page.locator('.playfield').evaluate(el => getComputedStyle(el).backgroundImage), /repeating-linear-gradient/);
      assert.ok(ui.grid.includes('rail') && ui.grid.includes('board'));
      assert.ok(ui.images.every(src=>src.startsWith('./assets/jokers/')));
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
        const colors = [];
        // Exercise actual CSS for all four colors regardless of random deal.
        for (const color of ['red','blue','yellow','black']) {
          const tile=document.createElement('button');
          tile.className='tile '+color;
          const number=document.createElement('span');
          number.className='tile-number'; number.textContent='13';
          tile.append(number); document.body.append(tile);
          const style=getComputedStyle(tile), ink=getComputedStyle(number).color;
          colors.push({color,ink,band:style.borderBottomColor,bandWidth:parseFloat(style.borderBottomWidth),background:style.backgroundColor});
          tile.remove();
        }
        return {overflow:document.documentElement.scrollWidth-innerWidth, tableWidth:table.width, handTop:hand.top, tableTop:table.top, controlsTop:controls.top, colors};
      });
      assert.ok(layout.overflow<=1,'Horizontal page overflow '+JSON.stringify(layout));
      assert.ok(layout.tableWidth>=viewport.width*(viewport.width>700?.65:.75),'Shared table is not full-width');
      assert.ok(layout.handTop>layout.tableTop && layout.controlsTop>layout.handTop,'Unexpected play section order');
      assert.equal(new Set(layout.colors.map(c=>c.ink)).size,4);
      assert.equal(new Set(layout.colors.map(c=>c.band)).size,4);
      const luminance=rgb=>{
        const values=rgb.match(/\d+/g).slice(0,3).map(x=>Number(x)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
        return .2126*values[0]+.7152*values[1]+.0722*values[2];
      };
      for(const c of layout.colors){
        const a=luminance(c.ink), b=luminance(c.background);
        assert.ok((Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5,'Low tile contrast: '+c.color);
        assert.ok(c.bandWidth>=6,'Missing color band: '+c.color);
      }
      assert.deepEqual(errors,[]);
      console.log('PASS browser',viewport.width+'x'+viewport.height,JSON.stringify(layout.colors));
    } finally { await context.close(); }
  }
} finally { await browser.close(); }

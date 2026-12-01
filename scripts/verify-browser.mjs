import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { FORTRESS } from '../web/turret-motion.mjs';
import { offenseUltimateCost, ULTIMATE_POINT_COST, UPGRADE_POINT_REQUIREMENTS, upgradeMaxRank } from '../dist/live.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const server = spawn(process.execPath, ['scripts/serve.mjs', '--port=48849'], { cwd: resolve(import.meta.dirname, '..'), stdio: ['ignore', 'pipe', 'inherit'] });
const output = process.env.KETHRA_SCREENSHOTS;
let browser;

async function serverUrl() {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Playtest server did not start')), 5000);
    server.once('error', reject);
    server.once('exit', code => reject(new Error(`Playtest server exited with ${code}`)));
    server.stdout.on('data', chunk => {
      const url = String(chunk).match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];
      if (url) {
        clearTimeout(timeout);
        resolve(url);
      }
    });
  });
}

async function capture(page, name) {
  if (output) await page.screenshot({ path: join(output, `${name}.png`), fullPage: true });
}

async function holdUpgrade(page, node, dialog, mobile) {
  const box = await node.boundingBox();
  const viewport = page.viewportSize();
  assert.ok(box && box.x >= 0 && box.y >= 0 && box.x + box.width <= viewport.width && box.y + box.height <= viewport.height, 'upgrade must already fit in the viewport');
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  if (mobile) {
    const cdp = await page.context().newCDPSession(page);
    try {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      await dialog.waitFor();
    } finally {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await cdp.detach();
    }
  } else {
    await page.mouse.move(x, y);
    await page.mouse.down();
    try {
      await dialog.waitFor();
    } finally {
      await page.mouse.up();
    }
  }
}

const familyNames = ['Offense', 'Mutation', 'Utility'];

async function waitForFamily(page, label) {
  await page.waitForFunction(name => document.querySelector('[data-family-name]').textContent === name &&
    document.querySelector('.upgrade-tree').getAnimations().length === 0, label);
}

async function chooseFamily(page, label, press = locator => locator.click()) {
  const current = await page.locator('[data-family-name]').textContent();
  if (current === label) return;
  const next = familyNames[(familyNames.indexOf(current) + 1) % familyNames.length];
  await press(page.locator(`[data-family-step="${label === next ? 1 : -1}"]`));
  await waitForFamily(page, label);
}

async function swipeSelection(page, x, y, dx) {
  const cdp = await page.context().newCDPSession(page);
  try {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (let step = 1; step <= 4; step++) {
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchMove', touchPoints: [{ x: x + dx * step / 4, y }]
      });
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  } finally {
    await cdp.detach();
  }
}

async function scenario(base, mobile, offline = false) {
  const page = await browser.newPage(mobile
    ? { viewport: { width: 390, height: 667 }, hasTouch: true, isMobile: true }
    : { viewport: { width: 1440, height: 1000 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    if (response.status() >= 400 && /\.(?:mjs|css|webp)$/.test(new URL(response.url()).pathname)) errors.push(response.url());
  });
  if (offline) page.on('request', request => { if (/^https?:/.test(request.url())) errors.push(request.url()); });
  page.setDefaultTimeout(6000);
  const press = locator => mobile ? locator.tap() : locator.click();
  const panel = page.locator('#upgrade-panel');
  const flux = async () => Number(await page.locator('#portrait-flux').textContent());
  const points = async () => Number(await page.locator('[data-upgrade-points]').textContent());
  const feedback = () => panel.locator('[data-upgrade-feedback]').textContent();
  const node = id => panel.locator(`[data-node="${id}"]`);
  const link = id => panel.locator(`[data-link="${id}"]`);
  const cost = () => panel.locator('[data-upgrade-cost]').textContent();
  const tones = () => page.evaluate(() => window.toneStarts);
  const name = () => panel.locator('[data-upgrade-name]').textContent();
  const level = id => node(id).locator('small').textContent();
  const start = page.locator('#start');
  const upgrades = page.locator('[data-open]');
  const description = panel.locator('#upgrade-description');
  const descriptionTitle = description.locator('h2');
  const mechanics = description.locator('.upgrade-description-facts');
  const ranks = description.locator('.upgrade-description-ranks');
  const requirement = description.locator('[data-description-requirement]');

  try {
    if (!offline) await exposeMatch(page);
    await page.addInitScript(() => {
      window.toneStarts = 0;
      const startTone = OscillatorNode.prototype.start;
      OscillatorNode.prototype.start = function (...args) {
        window.toneStarts++;
        return startTone.apply(this, args);
      };
    });
    await page.clock.install();
    await page.goto(base);
    if (!offline) assert.equal(new URL(page.url()).pathname, '/web/', 'the advertised root must land in the running game');
    await page.waitForFunction(standalone => {
      return ['#fortress-atlas', '.arena-terrain'].every(selector => {
        const art = document.querySelector(selector);
        return art?.naturalWidth > 0 && (!standalone || art.src.startsWith('data:image/webp;'));
      });
    }, offline);
    await start.waitFor();
    assert.equal(await flux(), 0);
    assert.equal(await page.locator('#field-tip').count(), 0, 'the battlefield must be clear of tutorial copy');
    assert.equal(await tones(), 0, 'audio must await a player gesture');
    assert.equal(await page.locator('#portrait-wave').textContent(), 'Wave 1 / 60');
    assert.equal(await page.locator('#strain-meter').getAttribute('max'), '100');
    assert.equal(await page.locator('#mode').count(), 0, 'the game has a single match mode');
    assert.equal(await page.locator('[data-rival]').isVisible(), true);
    assert.equal(await page.locator('[data-abilities]').count(), 0, 'combat abilities must not use a generic menu button');
    assert.equal(await page.locator('#action-dock').isVisible(), false, 'the dock appears when an ability is earned');
    if (mobile) {
      const available = await page.locator('main').evaluate(main => {
        const style = getComputedStyle(main);
        return main.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      });
      const arena = await page.locator('.arena-wrap').boundingBox();
      assert.ok(Math.abs(arena.width - available) < 1, 'the arena fills the usable phone width');
    }
    if (!mobile && !offline) await capture(page, 'desktop');

    await press(upgrades);
    if (mobile) {
      await page.locator('#upgrade-sheet[open]').waitFor();
    } else {
      assert.equal(await page.evaluate(() => document.activeElement.id), 'upgrade-title');
    }
    const [basicRow, specialRow, ultimateRow] = await Promise.all([1, 2, 3].map(tier => panel.locator(`.tree-row[data-tier="${tier}"]`).boundingBox()));
    assert.ok(basicRow.y > specialRow.y && specialRow.y > ultimateRow.y, 'all three tiers must be visible, rising upward');
    const colors = await panel.locator('.tree-tier').evaluateAll(tiers => tiers.map(tier => getComputedStyle(tier).color));
    assert.equal(new Set(colors).size, 3, 'each tier must have a distinct color');
    const tierPrices = panel.locator('[data-tier-price]');
    assert.deepEqual(await tierPrices.allTextContents(), [offenseUltimateCost(0) + ' Flux', '95 Flux', 'Free']);
    assert.equal(await panel.locator('.tree-node').count(), 9);
    assert.deepEqual(await panel.locator('[data-family-name]').allTextContents(), ['Offense']);
    assert.deepEqual(await panel.locator('[data-families] button span').allTextContents(), ['Ordnance', 'Cadence', 'Precision']);
    await chooseFamily(page, 'Mutation', press);
    assert.deepEqual(await tierPrices.allTextContents(), [ULTIMATE_POINT_COST + ' points', '1 point', '1 point']);
    assert.deepEqual(await panel.locator('[data-families] button span').allTextContents(), ['Carapace', 'Kinesis', 'Vital Mass']);
    await chooseFamily(page, 'Offense', press);
    assert.equal(await panel.locator('#upgrade-detail').isVisible(), false);
    assert.equal(await panel.locator('.upgrade-help').count(), 0);
    await press(node('damage'));
    assert.match(await panel.locator('[data-upgrade-effect]').textContent(), /Each shot deals more damage/);
    const detailsButton = panel.locator('[data-open-description]');
    await press(detailsButton);
    assert.equal(await descriptionTitle.textContent(), 'Ordnance');
    assert.equal(await ranks.locator('tbody tr').count(), 5);
    assert.match(await ranks.locator('tbody tr').first().textContent(), /20–33/);
    await press(description.locator('[data-close-description]'));
    await description.waitFor({ state:'hidden' });
    await page.waitForFunction(() => document.activeElement.hasAttribute('data-open-description'));
    if (!mobile) {
      await node('damage').press('Shift+Enter');
      assert.equal(await descriptionTitle.textContent(), 'Ordnance');
      assert.equal(await ranks.locator('tbody tr').count(), 5);
    assert.match(await ranks.locator('tbody tr').first().textContent(), /20–33/);
      assert.equal(await requirement.isVisible(), false);
      await page.keyboard.press('Escape');
      await description.waitFor({ state:'hidden' });
      await page.waitForFunction(() => document.activeElement.dataset.node === 'damage');
    }
    await chooseFamily(page, 'Utility', press);
    assert.deepEqual(await panel.locator('[data-families] button span').allTextContents(), ['Reserves', 'Surge Core', 'Control Nexus']);
    await press(node('overdrive'));
    assert.equal(await cost(), '1 point');
    await press(node('overdrive'));
    assert.equal(await level('overdrive'), '1 point', 'show the price before the match without buying');
    assert.equal(await tones(), 0, 'selecting or trying an upgrade before the match stays silent');
    await press(node('salvo'));
    assert.equal(await cost(), 'Reach rank 2 in the basic upgrade first.');
    await press(node('orbitalBreach'));
    assert.equal(await name(), 'Orbital Breach');
    const centers = await Promise.all(['overdrive', 'salvo', 'orbitalBreach'].map(async id => {
      const { x, width } = await node(id).boundingBox();
      return x + width / 2;
    }));
    assert.ok(centers.every(center => Math.abs(center - centers[0]) < 1), 'the central active path is vertical');
    assert.equal(await cost(), 'Reach rank 3 in this specialization first.');
    assert.equal(await panel.locator('.tree-node[aria-pressed="true"]').count(), 1);
    assert.equal(await panel.locator('[data-link][data-owned]').count(), 0);
    await holdUpgrade(page, node('orbitalBreach'), description, mobile);
    assert.equal(await descriptionTitle.textContent(), 'Orbital Breach');
    assert.match(await mechanics.textContent(), /0\.65 s/);
    assert.equal(await requirement.textContent(), 'Requires Saturation Burst at rank 3.');
    await press(description.locator('[data-close-description]'));
    if (mobile) await press(panel.locator('[data-close-upgrade]'));

    await press(start);
    assert.equal(await start.textContent(), 'Pause');
    await page.waitForFunction(() => window.toneStarts === 2);
    if (!offline) {
      await page.evaluate(() => {
        const player = window.aimingTestMatch.players.human;
        player.upgradePoints = 4;
        player.upgradePointsEarned = 3;
      });
      await page.waitForFunction(() => document.querySelector('[data-upgrade-points]').textContent === '4');
    }
    await press(start);
    assert.equal(await start.textContent(), 'Resume');
    const timer = await page.locator('#incursion-next').textContent();
    await page.clock.fastForward(10_000);
    assert.equal(await page.locator('#incursion-next').textContent(), timer, 'pausing must freeze the next-wave timer');
    if (mobile) await press(upgrades);
    await chooseFamily(page, 'Offense', press);
    await press(node('damage'));
    assert.equal(await cost(), 'Free');
    await press(node('damage'));
    assert.equal(await flux(), 0);
    assert.equal(await points(), offline ? 1 : 4, 'Offense purchases leave points intact');
    await press(node('damage'));
    await press(node('attackSpeed'));
    await press(node('attackSpeed'));
    assert.equal(await level('attackSpeed'), '1 / 5');
    await press(node('damage'));
    assert.equal(await cost(), '55 Flux · Need 55 Flux.');
    assert.equal(await panel.locator('#tree-tier-1 span').textContent(), 'Tier I · 3/10');
    assert.equal(await panel.locator('#tree-tier-1 [data-tier-price]').textContent(), '55 Flux');
    assert.equal(await level('crit'), 'Locked');
    await press(node('crit'));
    assert.equal(await cost(), 'You can upgrade only two Tier I families per category.');
    await press(node('crit'));
    assert.equal(await flux(), 0);
    assert.equal(await level('crit'), 'Locked');
    if (offline) {
      assert.deepEqual(errors, []);
      console.log('PASS: the offline game loads and buys the free ranks without network access.');
      return;
    }
    await chooseFamily(page, 'Utility', press);
    assert.equal(await panel.locator('[data-panel-flux]').textContent(), '4 points');
    assert.equal(await panel.locator('[data-point-progress]').isVisible(), true);
    assert.equal(await panel.locator('[data-point-progress]').getAttribute('max'), String(UPGRADE_POINT_REQUIREMENTS[3]));
    await press(node('overdrive'));
    assert.equal(await cost(), '1 point');
    assert.equal(await level('overdrive'), '1 point', 'the first press must only select the upgrade');
    const beforePurchaseCue = await tones();
    await press(node('overdrive'));
    assert.equal(await tones(), beforePurchaseCue + 2, 'successful purchases play the confirmation sound');
    assert.equal(await level('overdrive'), '1 / 5', 'players can plan and purchase while paused');
    assert.match(await feedback(), /Unlocked · 1 point/);
    assert.equal(await level('salvo'), 'Locked');
    await press(node('overdrive'));
    assert.equal(await level('overdrive'), '2 / 5');
    assert.equal(await level('salvo'), '1 point');
    assert.equal(await link('salvo').getAttribute('data-owned'), null, 'unlocking the parent does not light its child');
    const before = await points();
    const fluxBeforeUtility = await flux();
    await press(node('salvo'));
    assert.equal(await points(), before);
    assert.equal(await level('salvo'), '1 point');
    if (!mobile && !offline) {
      const box = await node('salvo').boundingBox();
      const x = box.x + box.width / 2, y = box.y + box.height / 2;
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + 18, y);
      await page.clock.runFor(650);
      await page.mouse.up();
      assert.equal(await description.isVisible(), false, 'moving the pointer cancels the hold');
      assert.equal(await points(), before, 'releasing a drag on the same node must not buy it');
    }
    await holdUpgrade(page, node('salvo'), description, mobile);
    assert.equal(await description.isVisible(), true, 'releasing the hold keeps the description open');
    assert.equal(await descriptionTitle.textContent(), 'Saturation Burst');
    assert.match(await ranks.locator('tbody tr').first().textContent(), /125%/);
    assert.match(await mechanics.textContent(), /Cooldown\s*48 s/);
    assert.equal(await requirement.textContent(), 'Requires Surge Core at rank 2.');
    assert.equal(await points(), before, 'releasing a long press must not buy a selected upgrade');
    assert.equal(await level('salvo'), '1 point');
    if (!offline && output) await page.screenshot({ path: join(output, mobile ? 'mobile-upgrade-description.png' : 'desktop-upgrade-description.png') });
    await page.keyboard.press('Escape');
    await description.waitFor({ state:'hidden' });
    if (mobile) assert.equal(await page.locator('#upgrade-sheet').isVisible(), true, 'closing details keeps the upgrade drawer open');
    await press(node('salvo'));
    assert.equal(before - await points(), 1, 'Saturation Burst debits one point');
    assert.equal(await level('salvo'), '1 / 3');
    assert.match(await feedback(), /Unlocked · 1 point/);
    assert.equal(await link('salvo').getAttribute('data-owned'), '');
    assert.notEqual(await link('salvo').evaluate(edge => getComputedStyle(edge).filter), 'none');
    assert.equal(await link('adrenaline').evaluate(edge => getComputedStyle(edge).filter), 'none');
    assert.equal(await link('adrenaline').getAttribute('data-owned'), null);
    assert.equal(await link('orbitalBreach').getAttribute('data-owned'), null);
    if (!offline) await capture(page, mobile ? 'mobile-upgrades' : 'desktop-upgrades');

    await press(node('salvo'));
    assert.equal(await cost(), 'Need 1 point.');
    assert.equal(await level('salvo'), '2 / 3', 'every additional tap buys the next rank');
    assert.equal(before - await points(), 2, 'each of the two ranks is charged exactly once');
    assert.equal(await flux(), fluxBeforeUtility, 'Utility purchases leave Flux intact');
    const remaining = await points();
    const beforeBlockedCue = await tones();
    await press(node('salvo'));
    await press(node('salvo'));
    assert.equal(await tones(), beforeBlockedCue, 'blocked purchases stay silent');
    assert.equal(await points(), remaining, 'reselecting a blocked upgrade must not spend points');
    await press(node('interest'));
    assert.equal(await link('salvo').count(), 0, 'choosing another basic upgrade changes the displayed path');
    await press(node('overdrive'));
    assert.equal(await link('salvo').getAttribute('data-owned'), '', 'revisiting a basic upgrade restores its earned connections');
    if (mobile) await press(panel.locator('[data-close-upgrade]'));
    const active = page.locator('[data-active="salvo"]');
    assert.equal(await active.isEnabled(), false);
    await press(start);
    assert.equal(await active.isVisible(), true, 'the earned ability is already visible on the battlefield');
    assert.equal(await active.isEnabled(), true);
    if (mobile) await capture(page, 'mobile');

    const beforeAbilityCue = await tones();
    await press(active);
    assert.equal(await tones(), beforeAbilityCue + 2, 'a fired ability has its own sound');
    assert.match(await active.locator('small').textContent(), /^4[78] s$/);
    assert.equal(await active.isEnabled(), false);
    await press(page.locator('[data-open-dialog="match-settings"]'));
    const sound = page.locator('#sound-effects');
    assert.equal(await sound.isChecked(), true);
    await press(sound);
    assert.equal(await sound.isChecked(), false);
    await press(page.locator('#match-settings [data-close-dialog]'));
    const mutedTones = await tones();
    if (mobile) {
      await press(page.locator('[data-stats]'));
      await press(page.locator('[data-view="match"]'));
      await press(page.locator('.overview-restart'));
    } else {
      await press(page.locator('[data-open-dialog="match-settings"]'));
      await press(page.locator('#restart'));
    }
    assert.equal(await flux(), 0);
    assert.equal(await points(), 1);
    assert.equal(await tones(), mutedTones, 'restarting a muted match plays no cue');
    assert.equal(await active.count(), 0, 'restart must reset a purchased ability');

    const opponent = page.locator('[data-rival]');
    assert.equal(await opponent.isEnabled(), true);
    await press(opponent);
    assert.equal(await page.locator('#portrait-map').textContent(), 'Your fortress');
    await press(opponent);
    assert.equal(await page.locator('#portrait-map').textContent(), 'Opponent');
    if (!offline) {
      await page.reload();
      await press(page.locator('[data-open-dialog="match-settings"]'));
      assert.equal(await sound.isChecked(), false, 'the sound setting persists across reload');
    }
    assert.deepEqual(errors, []);
    console.log(`PASS: ${offline ? 'offline' : mobile ? 'touch' : 'desktop'} upgrade tree, hold-to-read, consecutive rank purchases, paid links, pause, restart and opponent view.`);
  } finally {
    await page.close();
  }
}

async function verifyTwoPointFamilies(base) {
  const page = await browser.newPage({ viewport:{ width:390, height:667 }, hasTouch:true, isMobile:true });
  const node = id => page.locator(`[data-node="${id}"]`);
  const level = id => node(id).locator('small');
  const press = locator => locator.tap();
  try {
    await exposeMatch(page);
    await page.goto(base);
    await press(page.locator('#start'));
    await page.evaluate(() => { window.aimingTestMatch.players.human.upgradePoints = 12; });
    await page.waitForFunction(() => document.querySelector('[data-upgrade-points]').textContent === '12');
    await press(page.locator('#start'));
    await press(page.locator('[data-open]'));
    for (const [category, first, second, third] of [
      ['Mutation', ['armor', 'armorNet'], ['speed', 'phaseSkip'], 'maxHp'],
      ['Utility', ['overdrive', 'salvo'], ['rewardFloor', 'expandedField'], 'interest']
    ]) {
      await chooseFamily(page, category, press);
      for (const [basic] of [first, second]) {
        await press(node(basic));
        await press(node(basic));
        await press(node(basic));
        assert.equal(await level(basic).textContent(), '2 / 5');
      }
      const points = page.locator('[data-panel-flux]');
      const before = await points.textContent();
      await press(node(third));
      assert.equal(await page.locator('[data-upgrade-cost]').textContent(), 'You can upgrade only two Tier I families per category.');
      await press(node(third));
      assert.equal(await level(third).textContent(), 'Locked');
      assert.equal(await points.textContent(), before);
      for (const [basic, specialization] of [first, second]) {
        await press(node(basic));
        await press(node(specialization));
        await press(node(specialization));
        assert.equal(await level(specialization).textContent(), '1 / 3');
      }
    }
    assert.equal(await page.locator('[data-panel-flux]').textContent(), '0 points');
    console.log('PASS: touch purchases unlock both Tier II paths in Mutation and Utility with six points each.');
  } finally {
    await page.close();
  }
}

async function verifyTurretArt(base) {
  const page = await browser.newPage({ viewport: { width:1440, height:1000 } });
  try {
    await page.addInitScript(() => {
      window.muzzleFlashes = [];
      window.shotSounds = 0;
      const playBuffer = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        window.shotSounds++;
        return playBuffer.apply(this, args);
      };
      let fortressFrame;
      const drawImage = CanvasRenderingContext2D.prototype.drawImage;
      CanvasRenderingContext2D.prototype.drawImage = function (source, ...args) {
        if (this.canvas.id === 'arena' && source.id === 'fortress-atlas' && args.length === 8) {
          const [tileX, , , tileHeight, x, y, width, height] = args;
          const matrix = this.getTransform();
          const angle = Math.atan2(-matrix.d, -matrix.c);
          if (tileX === 0) {
            fortressFrame = { foundation: [matrix.a, matrix.b, matrix.c, matrix.d, matrix.e, matrix.f] };
          } else if (tileX === 450) {
            const tip = new DOMPoint(x + width / 2, y + 6 * height / tileHeight).matrixTransform(matrix);
            fortressFrame.barrel = { angle, x: tip.x, y: tip.y };
          } else if (tileX === 294) {
            fortressFrame.turret = angle;
            window.fortressFrame = fortressFrame;
          }
        }
        return drawImage.call(this, source, ...args);
      };
      const original = CanvasRenderingContext2D.prototype.createRadialGradient;
      CanvasRenderingContext2D.prototype.createRadialGradient = function (...args) {
        if (this.canvas.id === 'arena' && args.slice(0,5).every(value => value === 0) && args[5] > 12 && args[5] <= 20) {
          const aim = this.getTransform();
          window.muzzleFlashes.push({ x:aim.e, y:aim.f, angle:Math.atan2(aim.b,aim.a), sprites: fortressFrame });
        }
        return original.apply(this, args);
      };
    });
    await page.clock.install();
    await page.goto(base);
    await page.waitForFunction(() => window.fortressFrame?.barrel);
    const idle = await page.evaluate(() => window.fortressFrame);
    await page.locator('#start').click();
    const now = await page.evaluate(() => Date.now());
    await page.clock.pauseAt(now + 500);
    await page.clock.runFor(20_000);
    let flashes = await page.evaluate(() => window.muzzleFlashes);
    for (let step = 0; !flashes.length && step < 120; step++) {
      await page.clock.runFor(25);
      flashes = await page.evaluate(() => window.muzzleFlashes);
    }
    assert.ok(flashes.length, 'the real match must draw its first muzzle flash');
    assert.ok(await page.evaluate(() => window.shotSounds > 0), 'the real cannon shot must play a sound');
    const flash = flashes[0];
    assert.ok(Math.abs(flash.x - 210) > 3, 'the cannon must turn off its idle bearing on the first shot');
    assert.ok(flash.y < 575 && Math.sin(flash.angle) < 0, 'the muzzle points toward the actual firing sector');
    assert.deepEqual(flash.sprites.foundation, idle.foundation, 'the foundation must stay in place');
    assert.ok(Math.abs(flash.sprites.turret - idle.turret) > .1, 'the whole turret housing follows the target');
    assert.ok(Math.abs(flash.sprites.turret - flash.sprites.barrel.angle) < .001);
    assert.ok(Math.abs(flash.angle - flash.sprites.barrel.angle) < .001);
    assert.ok(Math.hypot(flash.x - flash.sprites.barrel.x, flash.y - flash.sprites.barrel.y) < .5, 'the flash must be drawn on the sprite tip');
    await capture(page, 'turret-firing');
    console.log('PASS: the browser drew a fixed foundation, a rotating turret and barrel, and a flash on the sprite tip.');
  } finally {
    await page.close();
  }
}

async function verifyTreeDetailsAndPortals(base) {
  const page = await browser.newPage({ viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true });
  try {
    await page.addInitScript(() => {
      window.portalLabels = new Set();
      const fillText = CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText = function (label, ...args) {
        if (['BREACH', 'LOOP GATE'].includes(label)) window.portalLabels.add(label);
        return fillText.call(this, label, ...args);
      };
    });
    await page.clock.install();
    await page.goto(base);
    await page.waitForFunction(() => window.portalLabels.size === 2);
    const breachPixels = () => page.locator('#arena').evaluate(canvas =>
      Array.from(canvas.getContext('2d').getImageData(47, 605, 42, 42).data));
    const before = await breachPixels();
    await page.clock.runFor(240);
    assert.notDeepEqual(await breachPixels(), before, 'Breach animates even before the match starts');

    await page.locator('[data-open]').tap();
    const tree = page.locator('.upgrade-tree');
    assert.equal(await page.locator('[data-family-name]').count(), 1);
    const alignment = await tree.evaluate(element => {
      const tiers = [...element.querySelectorAll('.tree-row')];
      const center = box => box.x + box.width / 2;
      const tile = element.parentElement.querySelector('.family-tile').getBoundingClientRect();
      const root = tiers.at(-1).querySelectorAll('.tree-node')[1].getBoundingClientRect();
      const links = element.querySelector('.family-links');
      const connector = links.getBoundingClientRect();
      return {
        order: tiers.map(tier => tier.dataset.tier),
        heading: tiers.every(tier => tier.querySelector('h3').getBoundingClientRect().bottom <=
          tier.querySelector('.tree-nodes').getBoundingClientRect().top + .5),
        offset: Math.abs(center(tile) - center(root)),
        connected: Math.abs(root.bottom - connector.top) < .5 && Math.abs(tile.top - connector.bottom) < .5 &&
          links.children.length === 3 && getComputedStyle(links.children[1], '::before').width === '3px'
      };
    });
    assert.deepEqual(alignment.order, ['3', '2', '1']);
    assert.ok(alignment.heading && alignment.connected && alignment.offset < .5);
    assert.equal(await page.locator('.family-tile').evaluate(tile => getComputedStyle(tile, '::after').animationName), 'family-pulse');

    await page.locator('[data-family-step="-1"]').tap();
    await waitForFamily(page, 'Utility');

    const selectedLinks = () => tree.locator('[data-link][data-path]').evaluateAll(edges =>
      edges.map(edge => edge.dataset.link).sort());
    const chooseNode = id => tree.locator(`[data-node="${id}"]`).tap();
    await chooseNode('overdrive');
    assert.deepEqual(await selectedLinks(), ['overdrive']);
    await chooseNode('salvo');
    assert.deepEqual(await selectedLinks(), ['overdrive', 'salvo']);
    await chooseNode('orbitalBreach');
    assert.deepEqual(await selectedLinks(), ['orbitalBreach', 'overdrive', 'salvo']);
    assert.equal(await tree.locator('[data-node="orbitalBreach"]').getAttribute('data-locked'), '');
    assert.equal(await page.locator('.family-tile').getAttribute('data-path'), '');
    assert.equal(await tree.locator('.tree-node[data-path]').count(), 3);

    const strokes = await tree.locator('[data-link][data-path]').evaluateAll(edges => edges.map(edge => {
      const before = getComputedStyle(edge, '::before');
      const after = getComputedStyle(edge, '::after');
      const bent = edge.dataset.bend !== 'straight';
      return { thickness: parseInt(bent ? before.borderBottomWidth : before.width), glow: getComputedStyle(edge).filter,
        rounded: !bent || [before.borderBottomLeftRadius, before.borderBottomRightRadius,
          after.borderTopLeftRadius, after.borderTopRightRadius].filter(value => parseFloat(value) > 0).length === 2 };
    }));
    assert.ok(strokes.every(path => path.thickness === 5 && path.glow !== 'none' && path.rounded));
    assert.equal(await tree.locator('[data-link="adrenaline"]').evaluate(edge => getComputedStyle(edge).filter), 'none');

    await chooseNode('interest');
    await chooseNode('bioforgeProgram');
    assert.deepEqual(await selectedLinks(), ['battery', 'bioforgeProgram', 'interest']);
    await page.locator('[data-family-step="1"]').tap();
    await waitForFamily(page, 'Offense');
    assert.deepEqual(await selectedLinks(), []);
    assert.equal(await page.locator('.family-tile').getAttribute('data-path'), null);

    const animated = await page.locator('[data-family-step="1"]').evaluate(button => {
      button.click();
      return document.querySelector('.upgrade-tree').getAnimations().length > 0;
    });
    assert.equal(animated, true, 'family change animates the tree');
    await waitForFamily(page, 'Mutation');

    const node = tree.locator('[data-families] button').first();
    const nodeBox = await node.boundingBox();
    await swipeSelection(page, nodeBox.x + nodeBox.width / 2, nodeBox.y + nodeBox.height / 2, 135);
    await waitForFamily(page, 'Offense');
    assert.equal(await page.locator('#upgrade-detail').isVisible(), false, 'a swipe across a tile does not select it');

    const heading = await page.locator('.upgrade-heading').boundingBox();
    await swipeSelection(page, heading.x + heading.width * .8, heading.y + heading.height / 2, -140);
    await waitForFamily(page, 'Mutation');

    const sheet = await page.locator('#upgrade-sheet').boundingBox();
    await swipeSelection(page, 68, sheet.y / 2, 142);
    await waitForFamily(page, 'Offense');

    await page.locator('[data-family-step="1"]').evaluate(button => {
      button.click();
      button.click();
      button.click();
    });
    await waitForFamily(page, 'Offense');

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.locator('[data-family-step="1"]').press('ArrowLeft');
    await waitForFamily(page, 'Utility');
    assert.equal(await page.locator('.family-tile').evaluate(tile => getComputedStyle(tile, '::after').animationName), 'none');

    const dialog = page.locator('#upgrade-description');
    async function verifyDescription(node, expectedRows) {
      const title = await node.locator('span').textContent();
      await node.press('Shift+Enter');
      await dialog.waitFor();
      assert.equal(await dialog.locator('h2').textContent(), title, 'rapid opening must show the requested ability');
      const layout = await dialog.evaluate(details => {
        const bounds = details.getBoundingClientRect();
        return {
          rows: details.querySelectorAll('tbody tr').length,
          fits: bounds.bottom <= innerHeight + .5 && bounds.right <= innerWidth + .5 &&
            details.scrollHeight <= details.clientHeight + 1 && details.scrollWidth <= details.clientWidth + 1
        };
      });
      assert.ok(layout.fits, (await node.textContent()) + ' fits without scrolling on a 320px phone');
      if (expectedRows !== undefined) assert.equal(layout.rows, expectedRows);
      await page.keyboard.press('Escape');
      await dialog.waitFor({ state: 'hidden' });
    }
    for (const family of familyNames) {
      await chooseFamily(page, family, locator => locator.tap());
      for (let root = 0; root < 3; root++) {
        const node = tree.locator('[data-families] button').nth(root);
        await node.tap();
        const id = await node.getAttribute('data-node');
        await verifyDescription(node, upgradeMaxRank(id, 1));
        for (let column = 0; column < 3; column++) {
          await verifyDescription(tree.locator('[data-specializations] button').nth(column), upgradeMaxRank(id, 2));
          await verifyDescription(tree.locator('[data-ultimates] button').nth(column));
        }
      }
    }
    console.log('PASS: family carousel wraps, animates, and responds to touch and keyboard; all 63 descriptions fit on a phone.');
  } finally {
    await page.close();
  }
}

async function exposeMatch(page) {
  await page.route('**/dist/live.mjs', async route => {
    const response = await route.fetch();
    await route.fulfill({ response, body: `${await response.text()}
      const readSnapshot = LiveMatch.prototype.snapshot;
      LiveMatch.prototype.snapshot = function () {
        window.aimingTestMatch = this;
        return readSnapshot.call(this);
      };` });
  });
}

async function verifyRhythmCounter(base) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  try {
    await exposeMatch(page);
    await page.addInitScript(() => {
      window.rhythmCounter = null;
      const fillText = CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText = function (label, x, y, ...args) {
        if (this.canvas.id === 'arena' && label.endsWith('/20')) window.rhythmCounter = { label, x, y };
        return fillText.call(this, label, x, y, ...args);
      };
    });
    await page.goto(base);
    assert.equal(await page.evaluate(() => window.rhythmCounter), null);
    await page.locator('#start').tap();
    await page.evaluate(() => {
      const match = window.aimingTestMatch;
      const player = match.players.human;
      player.tier2.attackSpeed.rhythm = 1;
      player.rhythmStacks = 2 + 1 / 3;
      player.rhythmLast = match.time;
    });
    await page.waitForFunction(() => window.rhythmCounter?.label === '2⅓/20');
    const { x, y } = await page.evaluate(() => window.rhythmCounter);
    assert.ok(Math.hypot(x - FORTRESS.x, y - FORTRESS.y) < 70, 'the stack counter is attached to the tower');
    await page.evaluate(() => {
      const match = window.aimingTestMatch;
      match.players.human.rhythmLast = match.time - 3;
    });
    await page.waitForFunction(() => window.rhythmCounter?.label === '0/20');
  } finally {
    await page.close();
  }
}

async function verifyCritLabels(base) {
  const page = await browser.newPage({ viewport: { width: 390, height: 667 }, hasTouch: true, isMobile: true });
  try {
    await exposeMatch(page);
    await page.addInitScript(() => {
      window.critLabels = new Set();
      window.dischargeStrokes = 0;
      const stroke = CanvasRenderingContext2D.prototype.stroke;
      CanvasRenderingContext2D.prototype.stroke = function (...args) {
        if (this.canvas.id === 'arena' && this.strokeStyle === '#e5faff') window.dischargeStrokes++;
        return stroke.apply(this, args);
      };
      const fillText = CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText = function (label, ...args) {
        if (this.canvas.id === 'arena' && label.startsWith('Crit!')) window.critLabels.add(label);
        return fillText.call(this, label, ...args);
      };
    });
    await page.goto(base);
    await page.locator('#start').tap();
    await page.waitForFunction(() => window.aimingTestMatch.players.human.creeps.length);
    await page.evaluate(() => {
      const match = window.aimingTestMatch;
      const human = match.players.human;
      Object.assign(human.creeps[0], { progress: .5, hp: 10000, maxHp: 10000, baseSpeed: 0 });
      human.tower.crit = 1;
      human.tier2.crit.critMultiplier = 3;
      match.random.next = () => 0;
    });
    await page.waitForFunction(() => window.critLabels.has('Crit!'));
    assert.deepEqual(await page.evaluate(() => [...window.critLabels]), ['Crit!']);
    await page.evaluate(() => {
      const match = window.aimingTestMatch;
      const human = match.players.human;
      human.tier3.crit.entropyVector = 1;
      human.nextReadyAt = match.time;
      const rolls = [0, .95, 0];
      match.random.next = () => rolls.shift() ?? 0;
    });
    await page.waitForFunction(() => window.critLabels.has('Crit! ×7'));
    await page.evaluate(() => {
      const match = window.aimingTestMatch;
      const player = match.players.human;
      player.tier2.crit.staticCharge = 3;
      const target = player.creeps[0];
      Object.assign(target, { progress:.5, baseSpeed:0, hp:10000 });
      for (const [i, progress] of [.52, .55, .585].entries()) {
        player.creeps.push({ ...structuredClone(target), id:800 + i, progress });
      }
      player.nextReadyAt = match.time;
      match.random.next = () => 0;
    });
    await page.waitForFunction(() => window.dischargeStrokes > 0);
    console.log('PASS: fixed and rolled crit labels, with a visible Static Discharge chain on the mobile canvas.');
  } finally {
    await page.close();
  }
}

async function verifyAiming(base) {
  const fluxCost = offenseUltimateCost(upgradeMaxRank('damage', 2));
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  try {
    await exposeMatch(page);
    await page.goto(base);
    await page.locator('#start').click();
    await page.evaluate(cost => {
      const player = window.aimingTestMatch.players.human;
      player.tower.damage = 2;
      player.upgradePoints = 3;
      player.energy = cost - 1;
    }, fluxCost);
    const splitVolley = page.locator('[data-node="multishot"]');
    await splitVolley.click();
    assert.equal(await splitVolley.getAttribute('data-locked'), '');
    assert.equal(await page.locator('[data-upgrade-cost]').textContent(), 'Reach rank 3 in the basic upgrade first.');
    await splitVolley.click();
    assert.equal(await splitVolley.getAttribute('data-owned'), null);
    await page.evaluate(() => { window.aimingTestMatch.players.human.tower.damage = 3; });
    await page.waitForFunction(() => !document.querySelector('[data-node="multishot"]').hasAttribute('data-locked'));
    await page.evaluate(() => { window.aimingTestMatch.players.human.tier2.damage.multishot = 3; });
    const vector = page.locator('[data-node="vectorReversal"]');
    await vector.click();
    await page.waitForFunction(() => document.querySelector('[data-node="vectorReversal"]').hasAttribute('data-unaffordable'));
    assert.equal(await vector.getAttribute('data-locked'), null);
    assert.equal(await vector.locator('small').textContent(), fluxCost + ' Flux');
    assert.equal(await vector.getAttribute('data-unaffordable'), '');
    assert.equal(await page.locator('[data-panel-flux]').textContent(), (fluxCost - 1) + ' Flux');
    await vector.click();
    assert.equal(await vector.getAttribute('data-owned'), null);
    await page.evaluate(cost => { window.aimingTestMatch.players.human.energy = cost; }, fluxCost);
    await page.waitForFunction(() => !document.querySelector('[data-node="vectorReversal"]').hasAttribute('data-unaffordable'));
    await vector.click();
    assert.equal(await vector.locator('small').textContent(), 'Unlocked');
    assert.equal(await page.locator('#portrait-flux').textContent(), '0');
    assert.match(await page.locator('#portrait-wave').textContent(), /^Wave 1 /);
    assert.equal(await page.locator('[data-panel-flux]').textContent(), '0 Flux');
    assert.equal(await page.evaluate(() => window.aimingTestMatch.players.human.upgradePoints), 3);
    await page.evaluate(() => { window.aimingTestMatch.players.human.upgradePoints = 5; });
    await chooseFamily(page, 'Utility');
    const root = page.locator('[data-node="overdrive"]');
    await root.click();
    await root.press('Enter');
    assert.equal(await root.locator('small').textContent(), '1 / 5');
    await root.press('Enter');
    assert.equal(await root.locator('small').textContent(), '2 / 5');
    const salvo = page.locator('[data-node="salvo"]');
    await salvo.click();
    for (let rank = 1; rank <= upgradeMaxRank('overdrive', 2); rank++) {
      await salvo.click();
      assert.equal(await salvo.locator('small').textContent(), rank === 3 ? 'Max rank' : rank + ' / 3');
    }
    const orbital = page.locator('[data-node="orbitalBreach"]');
    const edge = page.locator('[data-link="orbitalBreach"]');
    await page.waitForFunction(() => document.querySelector('[data-node="orbitalBreach"]').hasAttribute('data-unaffordable'));
    await orbital.click();
    assert.equal(await orbital.getAttribute('data-locked'), null, 'an eligible Ultimate short on points is not locked');
    assert.equal(await orbital.locator('small').textContent(), ULTIMATE_POINT_COST + ' points');
    assert.equal(await page.locator('[data-upgrade-cost]').textContent(), 'Need ' + ULTIMATE_POINT_COST + ' points.');
    await orbital.click();
    assert.equal(await orbital.getAttribute('data-owned'), null);
    assert.equal(await page.evaluate(() => window.aimingTestMatch.players.human.upgradePoints), 0);
    await page.evaluate(cost => { window.aimingTestMatch.players.human.upgradePoints = cost; }, ULTIMATE_POINT_COST);
    await page.waitForFunction(() => !document.querySelector('[data-node="orbitalBreach"]').hasAttribute('data-unaffordable'));
    assert.equal(await edge.getAttribute('data-owned'), null);
    assert.equal(await page.locator('[data-aim-ultimate="orbitalBreach"]').count(), 0);
    await orbital.click();
    assert.equal(await orbital.locator('small').textContent(), 'Unlocked');
    assert.equal(await edge.getAttribute('data-owned'), '');
    assert.notEqual(await edge.evaluate(link => getComputedStyle(link).filter), 'none');
    assert.equal(await page.locator('[data-link="conjunctionSpheres"]').getAttribute('data-owned'), null);
    await capture(page, 'desktop-ultimate');

    const aim = page.locator('[data-aim-ultimate="orbitalBreach"]');
    const canvas = page.locator('#arena');
    const cancel = page.locator('#cancel-aim');

    await aim.click();
    await cancel.waitFor();
    assert.equal(await canvas.getAttribute('aria-label'), 'Aim Orbital Breach');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'arena');
    await page.keyboard.press('Escape');
    assert.equal(await cancel.isVisible(), false);
    assert.equal(await aim.isEnabled(), true);
    assert.equal(await aim.getAttribute('aria-pressed'), 'false');

    await aim.click();
    const { width, height } = await canvas.boundingBox();
    await canvas.click({ position: { x: width / 2, y: height / 2 } });
    assert.equal(await cancel.isVisible(), true, 'clicking outside the track must not spend the ability');
    await cancel.click();

    await aim.click();
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('Enter');
    assert.equal(await cancel.isVisible(), false);
    assert.match(await aim.locator('small').textContent(), /^\d+ s$/);
    const progress = await page.evaluate(() => window.aimingTestMatch.players.human.breachScars[0].progress);
    assert.equal(progress, .48, 'the cast must land at the selected track position');
    await page.evaluate(() => {
      window.aimingTestMatch.players.human.tower.rewardFloor = 4;
      window.aimingTestMatch.players.human.upgradePoints = 1;
    });
    const nexus = page.locator('[data-node="rewardFloor"]');
    await nexus.click();
    assert.equal(await page.locator('[data-upgrade-effect]').textContent(), 'Slows Kethra inside the firing sector.');
    await nexus.click();
    assert.equal(await nexus.locator('small').textContent(), 'Max rank');
    assert.equal(await page.locator('[data-upgrade-effect]').textContent(), 'Slows Kethra inside the firing sector.');
    console.log('PASS: keyboard and Tier III purchases, exact Ultimate link, and targeted ability aim, cancel and cast.');
  } finally {
    await page.close();
  }
}

async function verifyAbilityChoices(base) {
  const page = await browser.newPage({ viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true });
  try {
    await exposeMatch(page);
    await page.goto(base);
    const start = page.locator('#start');
    await start.tap();
    await page.waitForFunction(() => {
      const match = window.aimingTestMatch;
      return match.botProfile === 'balanced' && !match.balanceConfig.soloProgression &&
        match.balanceConfig.botEnabled && match.players.bot.purchaseLog.length > 0;
    });
    await page.locator('[data-open-dialog="match-settings"]').tap();
    await page.locator('#bot-profile').selectOption('aggressive');
    assert.equal(await start.textContent(), 'Start match');
    assert.equal(await page.evaluate(() => window.aimingTestMatch.botProfile), 'aggressive');
    await page.locator('#restart').tap();
    await page.waitForFunction(() => window.aimingTestMatch.players.bot.purchaseLog.length > 0);

    for (const [root, path, ultimate] of [
      ['overdrive', 'phaseShield', 'conjunctionSpheres'],
      ['rewardFloor', 'expandedField', 'commandOverride'],
      ['interest', 'battery', 'bioforgeProgram']
    ]) {
      if (root !== 'overdrive') {
        await page.locator('[data-open-dialog="match-settings"]').tap();
        await page.locator('#restart').tap();
      }
      await page.evaluate(([root, path, ultimate]) => {
        const match = window.aimingTestMatch;
        match.players.human.upgradePoints = 20;
        for (let rank = 0; rank < 2; rank++) match.buy('tower', 'overdrive');
        if (root !== 'overdrive') for (let rank = 0; rank < 2; rank++) match.buy('tower', root);
        match.buyTier2('overdrive', 'salvo');
        for (let rank = 0; rank < 3; rank++) match.buyTier2(root, path);
        match.buyTier3(root, ultimate);
      }, [root, path, ultimate]);
      const dock = page.locator('#action-dock');
      const options = page.locator('#ability-options');
      const choice = root === 'overdrive'
        ? dock.locator('[data-ultimate="conjunctionSpheres"][data-side="right"]')
        : dock.locator(`[data-ability-options="${root === 'interest' ? 'bioforge' : 'priority'}"]`);
      await choice.waitFor();
      assert.equal(await dock.locator('button').count(), root === 'overdrive' ? 5 : 3);
      await dock.evaluate(element => {
        const bounds = element.getBoundingClientRect();
        const canvas = document.querySelector('#arena').getBoundingClientRect();
        if (bounds.top < canvas.bottom || bounds.bottom > innerHeight || document.scrollingElement.scrollHeight > innerHeight) {
          throw new Error('Combat abilities must fit below the arena without scrolling or covering the track');
        }
        for (const button of element.querySelectorAll('button')) {
          const rect = button.getBoundingClientRect();
          if (rect.height < 44 || rect.right > innerWidth || rect.bottom > innerHeight) {
            throw new Error('Combat ability must stay usable as a direct touch target');
          }
        }
      });
      if (root === 'overdrive') await capture(page, 'phone-active-abilities');
      await choice.tap();

      if (root === 'overdrive') {
        assert.equal(await options.isVisible(), false);
        assert.equal(await choice.isEnabled(), false, 'Conjunction starts its shared cooldown directly from the battlefield');
        assert.equal(await dock.locator('[data-side="left"]').isEnabled(), false);
      } else {
        assert.equal(await options.isVisible(), true);
        assert.equal(await options.locator('.ability-options-list button').count(), 5);
        if (root === 'rewardFloor') {
          await options.locator('[data-priority="manual"]').tap();
          assert.equal(await page.evaluate(() => window.aimingTestMatch.players.human.priorityMode), 'manual');
        } else {
          await options.locator('[data-bioforge="speed"]').tap();
          assert.equal(await page.evaluate(() => window.aimingTestMatch.players.human.purchaseLog.at(-1).label), 'Bioforge +15% speed');
        }
        assert.equal(await options.isVisible(), false);
      }
    }
    console.log('PASS: the default bot buys upgrades, profile switching restarts the match, and the full combat dock fits a 320 px phone.');
  } finally {
    await page.close();
  }
}

async function verifySoundtrack(base, offline = false) {
  const page = await browser.newPage({ viewport:{ width:320, height:568 }, isMobile:true, hasTouch:true });
  const external = [];
  if (offline) page.on('request', request => { if (/^https?:/.test(request.url())) external.push(request.url()); });
  try {
    await page.addInitScript(() => {
      window.mix = [];
      const createGain = AudioContext.prototype.createGain;
      AudioContext.prototype.createGain = function () {
        const gain = createGain.call(this);
        window.mix.push(gain);
        return gain;
      };
    });
    await page.goto(base);
    const start = page.locator('#start');
    const settings = page.locator('#match-settings');
    const music = settings.locator('#music-enabled');
    const effects = settings.locator('#sound-effects');
    const musicVolume = settings.locator('#music-volume');
    const effectsVolume = settings.locator('#sound-volume');
    const showSettings = () => page.locator('[data-open-dialog="match-settings"]').tap();
    const closeSettings = () => settings.locator('[data-close-dialog]').tap();
    const playingTrack = index => page.waitForFunction(index => {
      const media = document.querySelector('#background-music');
      const track = media.dataset.tracks.split(/\s+/)[index];
      return !media.paused && media.currentTime > 0 && media.currentSrc === new URL(track, document.baseURI).href;
    }, index);

    await showSettings();
    await playingTrack(0);
    assert.equal(await start.textContent(), 'Start match', 'music can play before the match');
    assert.equal(await music.isChecked(), true);
    assert.equal(await effects.isChecked(), true);
    assert.equal(await musicVolume.inputValue(), '16');
    assert.equal(await effectsVolume.inputValue(), '80');
    assert.equal(await settings.locator('#bot-profile').inputValue(), 'balanced');
    await closeSettings();
    await start.tap();
    await playingTrack(0);

    await page.evaluate(() => {
      const musicGain = window.mix[1];
      window.musicProbe = musicGain.context.createAnalyser();
      musicGain.connect(window.musicProbe);
      document.querySelector('#background-music').currentTime = 24;
    });
    await page.waitForFunction(() => {
      const media = document.querySelector('#background-music');
      const samples = new Float32Array(window.musicProbe.fftSize);
      window.musicProbe.getFloatTimeDomainData(samples);
      return !media.seeking && media.currentTime >= 24 && samples.some(sample => Math.abs(sample) > .001);
    });

    if (offline) {
      assert.deepEqual(external, []);
      console.log('PASS: offline soundtrack emits audio through the music gain, without network requests.');
      return;
    }

    await showSettings();
    await musicVolume.fill('24');
    await effectsVolume.fill('55');
    assert.equal(await settings.locator('#music-level').textContent(), '24%');
    assert.equal(await settings.locator('#sound-level').textContent(), '55%');
    await page.waitForFunction(() => Math.abs(window.mix[1].gain.value - .24) < .01 &&
      Math.abs(window.mix[0].gain.value - .42 * .55) < .01);
    await effects.tap();
    assert.equal(await effectsVolume.isDisabled(), true);
    await playingTrack(0);
    await page.waitForFunction(() => window.mix[0].gain.value < .005);
    await music.tap();
    assert.equal(await musicVolume.isDisabled(), true);
    await page.waitForFunction(() => document.querySelector('#background-music').paused);
    await music.tap();
    await playingTrack(0);
    assert.equal(await effects.isChecked(), false);
    assert.equal(await musicVolume.inputValue(), '24');

    for (const next of [1, 0]) {
      await page.evaluate(() => {
        const media = document.querySelector('#background-music');
        media.currentTime = media.duration - .12;
      });
      await playingTrack(next);
    }
    await closeSettings();
    await start.tap();
    await page.waitForFunction(() => document.querySelector('#background-music').paused);
    await start.tap();
    await playingTrack(0);

    await showSettings();
    await music.tap();
    await page.reload();
    await showSettings();
    assert.equal(await music.isChecked(), false);
    assert.equal(await effects.isChecked(), false);
    assert.equal(await musicVolume.inputValue(), '24');
    assert.equal(await effectsVolume.inputValue(), '55');
    await closeSettings();
    await start.tap();
    assert.equal(await page.locator('#background-music').getAttribute('src'), null);
    console.log('PASS: mobile soundtrack rotation, independent mute, live mixer levels, pause, and saved settings.');
  } finally {
    await page.close();
  }
}

async function verifyFixedViewports(base) {
  const cases = [
    { width: 320, height: 568, touch: true },
    { width: 390, height: 667, touch: true },
    { width: 390, height: 844, touch: true },
    { width: 667, height: 375, touch: true },
    { width: 740, height: 300, touch: true },
    { width: 844, height: 390, touch: true },
    { width: 1024, height: 600 },
    { width: 1440, height: 900 },
  ];
  for (const { width, height, touch } of cases) {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: touch, isMobile: touch, reducedMotion:'reduce' });
    const checkFit = async (label, selectors) => {
      const failures = await page.evaluate(selectors => {
        const overflow = [];
        const root = document.scrollingElement;
        if (root.scrollHeight > innerHeight + 1 || root.scrollWidth > innerWidth + 1 || scrollX || scrollY) {
          overflow.push('document');
        }
        for (const selector of selectors) {
          const element = document.querySelector(selector);
          const rect = element.getBoundingClientRect();
          if (!rect.width || !rect.height || rect.x < -.5 || rect.y < -.5 ||
              rect.bottom > innerHeight + .5 || rect.right > innerWidth + .5 ||
              element.scrollHeight > element.clientHeight + 1 || element.scrollWidth > element.clientWidth + 1) {
            overflow.push({ selector, bounds:rect.toJSON(), client:[element.clientWidth, element.clientHeight], scroll:[element.scrollWidth, element.scrollHeight] });
          }
        }
        return overflow;
      }, selectors);
      assert.deepEqual(failures, [], `${width}×${height} ${label} must fit without scrolling`);
    };
    try {
      await page.goto(base);
      const arena = page.locator('#arena');
      await checkFit('battlefield', ['main', '#arena', '.game-toolbar']);
      await page.waitForFunction(() => document.querySelector('.arena-terrain').naturalWidth > 0);
      assert.ok(await page.locator('.arena-terrain').evaluate(image => {
        const { width, height } = image.getBoundingClientRect();
        const arena = image.parentElement;
        return getComputedStyle(image).objectFit === 'cover' &&
          Math.abs(width - arena.clientWidth) < 1 && Math.abs(height - arena.clientHeight) < 1;
      }), 'alien terrain must fill the entire arena');
      const field = await arena.boundingBox();
      await page.mouse.move(field.x + field.width / 2, field.y + field.height / 2);
      await page.mouse.wheel(500, 500);
      await checkFit('after wheel', ['main', '#arena']);
      const world = await arena.evaluate(element => ({ width: element.width, height: element.height }));
      assert.equal(world.width / world.height, .6, 'the game world must stay in portrait orientation');
      assert.ok(Math.abs(field.width / field.height - .6) < .02, 'displayed arena must keep the portrait proportions');
      await arena.click({ position: { x: field.width * FORTRESS.x / world.width, y: field.height * FORTRESS.y / world.height } });
      if (width < 1120 || height < 660) await page.locator('#upgrade-sheet[open]').waitFor();
      await checkFit('upgrades', ['#upgrade-panel', '.upgrade-tree']);
      if (touch && width < height) {
        const sheet = await page.locator('#upgrade-sheet').boundingBox();
        const tree = await page.locator('.upgrade-tree').boundingBox();
        assert.ok(sheet.height >= height * .74 && sheet.height <= height * .84);
        assert.ok(sheet.y >= 112 && sheet.x >= 8);
        assert.ok(tree.height > sheet.height * .6, 'the tree uses the available vertical space');
        const layout = await page.locator('.upgrade-tree').evaluate(element => ({
          tiles: [...element.querySelectorAll('.tree-node')].map(tile => tile.getBoundingClientRect().height),
          links: [...element.querySelectorAll('.tree-links')].map(link => link.getBoundingClientRect().height),
          title: parseFloat(getComputedStyle(element.querySelector('.tree-tier')).fontSize),
          price: parseFloat(getComputedStyle(element.querySelector('[data-tier-price]')).fontSize),
          divider: getComputedStyle(element.querySelector('.tree-tier'), '::after').content
        }));
        assert.ok(layout.tiles.every(size => size >= 48 && size <= 63), 'portrait tiles stay compact');
        assert.ok(layout.links.every(size => size >= 35), 'spare height goes to the connectors');
        assert.ok(layout.title >= 16 && layout.price >= 15);
        assert.equal(layout.divider, 'none');
      }
      await page.locator('[data-node="damage"]').click();
      await checkFit('selected upgrade', ['#upgrade-panel', '.upgrade-tree', '.upgrade-detail']);
      for (const family of ['Mutation', 'Utility', 'Offense']) {
        await chooseFamily(page, family);
        await checkFit(`${family} upgrade branch`, ['#upgrade-panel', '.upgrade-tree']);
        if (width === 320 && family === 'Utility') {
          await page.locator('[data-node="overdrive"]').tap();
          await page.locator('[data-node="conjunctionSpheres"]').tap();
          await checkFit('selected Ultimate', ['#upgrade-panel', '.upgrade-tree', '.upgrade-detail']);
          const overflow = await page.locator('.tree-node').evaluateAll(nodes => nodes
            .filter(node => node.offsetHeight < 44 || node.scrollHeight > node.clientHeight + 1)
            .map(node => ({ id:node.dataset.node, tile:node.offsetHeight, available:node.clientHeight, content:node.scrollHeight })));
          assert.deepEqual(overflow, [], 'short phone tiles and labels still fit with a long detail open');
        }
      }
      await page.locator('[data-node="damage"]').press('Shift+Enter');
      await checkFit('upgrade description', ['#upgrade-description', '.upgrade-description-content']);
      if (width === 1440) {
        await page.setViewportSize({ width: 667, height: 375 });
        await page.locator('#upgrade-sheet:modal').waitFor();
        await page.locator('#upgrade-description:modal').waitFor();
        await checkFit('open description after shrinking', ['#upgrade-description']);
        assert.equal(await page.evaluate(() => document.activeElement.hasAttribute('data-close-description')), true);
        await page.setViewportSize({ width, height });
        await page.locator('#upgrade-description:modal').waitFor();
        await page.locator('#upgrade-sheet').waitFor({ state: 'hidden' });
        await checkFit('open description after growing', ['#upgrade-description']);
      }
      await page.keyboard.press('Escape');
      if (await page.locator('#upgrade-sheet').isVisible()) await page.keyboard.press('Escape');
      await page.locator('[data-stats]').click();
      for (const section of ['income', 'match', 'combat']) {
        await page.locator(`[data-view="${section}"]`).click();
        await checkFit(`stats ${section}`, ['#match-overview', `[data-screen="${section}"]`]);
      }
      await page.keyboard.press('Escape');
      await page.locator('[data-open-dialog="match-settings"]').click();
      await checkFit('settings', ['#match-settings', '#bot-profile', '#music-enabled', '#music-volume', '#sound-effects', '#sound-volume', '#restart']);
      await page.keyboard.press('Escape');
      await checkFit('opponent controls', ['main', '#arena', '[data-rival]']);
    } finally {
      await page.close();
    }
  }
  console.log('PASS: battlefield, upgrades, descriptions, stats and settings fit eight viewports without scrolling.');
}

try {
  const base = await serverUrl();
  if (output) await mkdir(output, { recursive:true });
  assert.equal((await fetch(`${base}/web`, { redirect:'manual' })).headers.get('location'), '/web/');
  assert.equal((await fetch(`${base}/scripts/`)).status, 404, 'directories other than the game index are not streamed');
  assert.equal((await fetch(`${base}/web/art/fortress-atlas.webp`, { method: 'HEAD' })).headers.get('content-type'), 'image/webp');
  assert.equal((await fetch(`${base}/web/art/kethra-terrain.webp`, { method: 'HEAD' })).headers.get('content-type'), 'image/webp');
  assert.equal((await fetch(base + '/web/audio/subterranean-relay.m4a', { method:'HEAD' })).headers.get('content-type'), 'audio/mp4');
  const range = await fetch(base + '/web/audio/containment-breach.m4a', { headers:{ Range:'bytes=0-15' } });
  assert.equal(range.status, 206);
  assert.equal((await range.arrayBuffer()).byteLength, 16);
  browser = await chromium.launch({ executablePath: process.env.KETHRA_BROWSER || undefined });
  await verifySoundtrack(base);
  await verifyFixedViewports(base);
  await verifyTreeDetailsAndPortals(base);
  await scenario(base, false);
  await scenario(base, true);
  await verifyTwoPointFamilies(base);
  await verifyTurretArt(base);
  await verifyAiming(base);
  await verifyCritLabels(base);
  await verifyRhythmCounter(base);
  await verifyAbilityChoices(base);
  if (process.env.KETHRA_PREVIEW_FILE) {
    const preview = pathToFileURL(resolve(process.env.KETHRA_PREVIEW_FILE)).href;
    await verifySoundtrack(preview, true);
    await scenario(preview, false, true);
  }
} finally {
  await browser?.close();
  server.kill();
}

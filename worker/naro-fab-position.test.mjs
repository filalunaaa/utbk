import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const root = new URL('../', import.meta.url);
const helperSource = readFileSync(new URL('../js/naro-fab-position.js', import.meta.url), 'utf8');
const appSource = readFileSync(new URL('../js/naro-ai.js', import.meta.url), 'utf8');
const htmlSource = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const sandbox = {};
vm.runInNewContext(helperSource, sandbox);
const { clampPosition, parseStoredPosition, hasVisibleRect, isUsableLegacyPosition } = sandbox.NaroFabPosition;

test('clampPosition keeps the smaller floating logo fully inside the horizontal viewport', () => {
  assert.deepEqual(
    JSON.parse(JSON.stringify(clampPosition(390, 240, 400, 800, 56, 8))),
    { left: 336, top: 240 }
  );
});

test('clampPosition never produces negative coordinates on a viewport smaller than the launcher', () => {
  assert.deepEqual(
    JSON.parse(JSON.stringify(clampPosition(0, 0, 48, 42, 56, 8))),
    { left: 8, top: 8 }
  );
});

test('parseStoredPosition restores only finite saved coordinates', () => {
  assert.deepEqual(
    JSON.parse(JSON.stringify(parseStoredPosition('{"left":126,"top":438}'))),
    { left: 126, top: 438 }
  );
  assert.equal(parseStoredPosition('{"left":0,"top":"bad"}'), null);
  assert.equal(parseStoredPosition('invalid'), null);
});

test('hidden launcher rectangles are never eligible to overwrite the saved position', () => {
  assert.equal(hasVisibleRect({ left: 0, top: 0, width: 0, height: 0 }), false);
  assert.equal(hasVisibleRect({ left: 0, top: 0, width: 56, height: 56 }), true);
  assert.equal(hasVisibleRect(null), false);
});

test('position migration uses a new storage key and preserves only safe legacy coordinates', () => {
  assert.match(appSource, /naro_mobile_fab_position_v2/);
  assert.match(appSource, /NaroFabPosition\\.isUsableLegacyPosition\\(legacy, 8\\)/);
});

test('mobile launcher is reparented to body so header flex bounds cannot clip it', () => {
  assert.match(appSource, /document\.body\.appendChild\(naroFabButton\)/);
  assert.match(appSource, /naroFabPlaceholder\.parentNode\.insertBefore\(naroFabButton/);
});

test('viewport resize never persists a zero-sized hidden launcher rectangle', () => {
  assert.match(appSource, /if \(!NaroFabPosition\.hasVisibleRect\(rect\)\) return;/);
  assert.doesNotMatch(appSource, /const rect = naroFabButton\.getBoundingClientRect\(\);\s*saveNaroFabPosition\(rect\.left, rect\.top\);/);
});

test('floating logo uses a 56px transparent touch target', () => {
  assert.match(htmlSource, /width: 56px !important;[\s\S]*?height: 56px !important;/);
  assert.match(htmlSource, /background: transparent !important;/);
  assert.match(htmlSource, /\/js\/naro-fab-position\.js\?v=/);
});

test('legacy top-left coordinates from the hidden-element bug are rejected during migration', () => {
  assert.equal(isUsableLegacyPosition({ left: 8, top: 8 }, 8), false);
  assert.equal(isUsableLegacyPosition({ left: 126, top: 438 }, 8), true);
});

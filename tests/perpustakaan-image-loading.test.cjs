const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function loadHelper() {
  const context = {
    window: { innerHeight: 600, requestAnimationFrame: (callback) => callback() },
    MutationObserver: class { observe() {} }
  };
  vm.runInNewContext(fs.readFileSync(require.resolve('../js/perpustakaan-image-loading.js'), 'utf8'), context);
  return context.window.NalarineLibraryImageLoading;
}

function makeImage({ top, bottom = top + 100, complete = false, hidden = false } = {}) {
  return {
    complete,
    naturalWidth: complete ? 400 : 0,
    loading: 'lazy',
    fetchPriority: 'auto',
    decoding: 'async',
    closest: () => hidden ? {} : null,
    getClientRects: () => hidden ? [] : [{}],
    getBoundingClientRect: () => ({ top, bottom })
  };
}

test('prioritizes only the first two unloaded images near the viewport', () => {
  const helper = loadHelper();
  const first = makeImage({ top: 100 });
  const second = makeImage({ top: 500 });
  const third = makeImage({ top: 700 });
  const far = makeImage({ top: 1400 });
  const done = makeImage({ top: 120, complete: true });
  const hidden = makeImage({ top: 50, hidden: true });
  const root = { querySelectorAll: () => [first, second, third, far, done, hidden] };

  helper.prioritizeVisible(root, 600);

  assert.equal(first.loading, 'eager');
  assert.equal(first.fetchPriority, 'high');
  assert.equal(second.loading, 'eager');
  assert.equal(second.fetchPriority, 'auto');
  assert.equal(third.loading, 'lazy');
  assert.equal(far.loading, 'lazy');
  assert.equal(done.loading, 'lazy');
  assert.equal(hidden.loading, 'lazy');
});

(function () {
  'use strict';

  function prioritizeVisible(root, viewportHeight) {
    if (!root || typeof root.querySelectorAll !== 'function') return 0;
    const height = Number.isFinite(viewportHeight) ? viewportHeight : (window.innerHeight || 0);
    let prioritized = 0;

    root.querySelectorAll('img').forEach((img) => {
      if (prioritized >= 2) return;
      if (img.closest && img.closest('[hidden]')) return;
      if (img.getClientRects && img.getClientRects().length === 0) return;
      if (img.complete && img.naturalWidth > 0) return;
      if (img.loading === 'eager') return;

      const rect = img.getBoundingClientRect ? img.getBoundingClientRect() : null;
      if (!rect || rect.bottom <= 0 || rect.top > height * 1.5) return;

      img.loading = 'eager';
      img.decoding = 'async';
      img.fetchPriority = prioritized === 0 ? 'high' : 'auto';
      prioritized += 1;
    });

    return prioritized;
  }

  function observe(root) {
    if (!root) return null;
    const schedule = () => {
      if (typeof window.requestAnimationFrame === 'function') {
        window.requestAnimationFrame(() => prioritizeVisible(root));
      } else {
        prioritizeVisible(root);
      }
    };
    prioritizeVisible(root);
    if (typeof MutationObserver === 'undefined') return null;
    const observer = new MutationObserver(schedule);
    observer.observe(root, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['hidden']
    });
    return observer;
  }

  window.NalarineLibraryImageLoading = { prioritizeVisible, observe };
})();

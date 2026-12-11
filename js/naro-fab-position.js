(function (root) {
  function clampPosition(x, y, viewportWidth, viewportHeight, size = 56, gap = 8) {
    const maxLeft = Math.max(gap, Number(viewportWidth) - size - gap);
    const maxTop = Math.max(gap, Number(viewportHeight) - size - gap);
    const safeX = Number.isFinite(Number(x)) ? Number(x) : gap;
    const safeY = Number.isFinite(Number(y)) ? Number(y) : gap;
    return {
      left: Math.min(maxLeft, Math.max(gap, safeX)),
      top: Math.min(maxTop, Math.max(gap, safeY))
    };
  }

  function parseStoredPosition(serialized) {
    try {
      const value = JSON.parse(serialized);
      if (!value || !Number.isFinite(value.left) || !Number.isFinite(value.top)) return null;
      return { left: value.left, top: value.top };
    } catch {
      return null;
    }
  }

  function hasVisibleRect(rect) {
    return !!rect && Number(rect.width) > 0 && Number(rect.height) > 0;
  }

  function isUsableLegacyPosition(position, gap = 8) {
    return !!position
      && Number.isFinite(position.left)
      && Number.isFinite(position.top)
      && !(position.left <= gap && position.top <= gap);
  }

  root.NaroFabPosition = Object.freeze({ clampPosition, parseStoredPosition, hasVisibleRect, isUsableLegacyPosition });
})(globalThis);

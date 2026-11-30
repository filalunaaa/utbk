(function (global) {
  const NODES = Array.from({ length: 61 }, (_, i) => -4.5 + i * 0.15);
  const PRIOR = (() => {
    const weights = NODES.map((theta) => Math.exp(-0.5 * theta * theta));
    const total = weights.reduce((sum, value) => sum + value, 0);
    return weights.map((weight) => weight / total);
  })();

  function eapScore(responses, items, minItems = 5) {
    const logs = NODES.map((theta, index) => Math.log(PRIOR[index]));
    let used = 0;
    for (let i = 0; i < items.length; i++) {
      const response = responses[i];
      const item = items[i];
      if (response === null || response === undefined || !item ||
          !Number.isFinite(item.a) || !Number.isFinite(item.b)) continue;
      used++;
      for (let q = 0; q < NODES.length; q++) {
        const z = item.a * (NODES[q] - item.b);
        const p = Math.min(1 - 1e-12, Math.max(1e-12, 1 / (1 + Math.exp(-z))));
        logs[q] += response === 1 ? Math.log(p) : Math.log1p(-p);
      }
    }
    if (used < minItems) return { status: "unavailable", reason: "butir_terjawab_kurang", used };
    const maximum = Math.max(...logs);
    const weights = logs.map((value) => Math.exp(value - maximum));
    const total = weights.reduce((sum, value) => sum + value, 0);
    const posterior = weights.map((weight) => weight / total);
    const theta = posterior.reduce((sum, probability, index) => sum + probability * NODES[index], 0);
    const se = Math.sqrt(posterior.reduce((sum, probability, index) =>
      sum + probability * (NODES[index] - theta) ** 2, 0));
    return { status: "computed", theta, se, used };
  }

  global.PytagoIRTEAP = Object.freeze({ eapScore });
})(window);

// Penilaian IRT 2PL: EAP kemampuan (theta) peserta dari parameter butir TERKALIBRASI.
// Prior N(0,1) pada kuadratur yang sama dengan kalibrasi (61 titik, -4.5..4.5). Jawaban kosong/tidak valid (null) diabaikan.
// Mengembalikan theta (rata-rata posterior), se (simpangan baku posterior), dan jumlah butir yang dipakai. Tidak ada skala UTBK di sini.
const NODES = Array.from({ length: 61 }, (_, i) => -4.5 + i * 0.15);
const PRIOR = (() => { const w = NODES.map((t) => Math.exp(-0.5 * t * t)); const s = w.reduce((a, b) => a + b, 0); return w.map((x) => x / s); })();
export type ItemParam = { a: number; b: number } | null;
export function eapScore(responses: Array<number | null>, items: ItemParam[], minItems = 5) {
  const logs = NODES.map((t, q) => Math.log(PRIOR[q]));
  let used = 0;
  for (let i = 0; i < items.length; i++) {
    const r = responses[i], it = items[i];
    if (r === null || r === undefined || !it || !Number.isFinite(it.a) || !Number.isFinite(it.b)) continue;
    used++;
    for (let q = 0; q < NODES.length; q++) {
      const z = it.a * (NODES[q] - it.b);
      const p = Math.min(1 - 1e-12, Math.max(1e-12, 1 / (1 + Math.exp(-z))));
      logs[q] += r === 1 ? Math.log(p) : Math.log1p(-p);
    }
  }
  if (used < minItems) return { status: "unavailable" as const, reason: "butir_terjawab_kurang", used };
  const m = Math.max(...logs), w = logs.map((l) => Math.exp(l - m)), s = w.reduce((a, b) => a + b, 0);
  const post = w.map((x) => Math.exp(x - m) / s);
  const theta = post.reduce((a, p, q) => a + p * NODES[q], 0);
  const sd = Math.sqrt(post.reduce((a, p, q) => a + p * (NODES[q] - theta) ** 2, 0));
  return { status: "computed" as const, theta, se: sd, used };
}

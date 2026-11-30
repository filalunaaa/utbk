/* Penilaian Try Out berbasis IRT 2PL.
 *
 * Model: P(benar | theta) = 1 / (1 + exp(-a * (theta - b)))
 * Kemampuan peserta (theta) diestimasi dengan EAP (Expected A Posteriori), prior N(0,1), grid -4.5..4.5 langkah 0,1.
 * Parameter butir (a, b) memakai hasil kalibrasi MML-EM di kolom tryout_soal.irt_a / irt_b (fungsi irt-calibrate).
 * Butir yang belum terkalibrasi memakai parameter sementara a=1, b=0 sehingga skor tetap bisa dihitung,
 * tetapi hasilnya diberi label "estimasi awal".
 *
 * Aturan skor: butir dianggap benar hanya jika benar penuh (jawaban parsial = salah). Soal kosong dihitung salah,
 * karena jika dianggap data hilang, melewatkan soal sulit justru bisa menaikkan skor.
 * Skala laporan: 500 + 100 * theta, dibatasi 200-800 (rentang skor per subtes UTBK). Ini estimasi skala Nalarin,
 * bukan skor resmi UTBK.
 */
(function (root) {
  'use strict';
  var A_SEMENTARA = 1, B_SEMENTARA = 0;
  var SKOR_MIN = 200, SKOR_MAX = 800, SKOR_TENGAH = 500, SKOR_SIMPANGAN = 100;
  var NODES = [], PRIOR = [];
  (function () {
    var total = 0, i, t;
    for (i = 0; i <= 90; i++) { t = -4.5 + i * 0.1; NODES.push(t); PRIOR.push(Math.exp(-0.5 * t * t)); total += PRIOR[i]; }
    for (i = 0; i < PRIOR.length; i++) PRIOR[i] /= total;
  })();

  function sigmoid(z) { return z > 35 ? 1 : z < -35 ? 0 : 1 / (1 + Math.exp(-z)); }
  function angka(v) { if (v === null || v === undefined || v === '') return null; var n = Number(v); return isFinite(n) ? n : null; }

  // Parameter butir: terkalibrasi jika a>0 dan b terisi
  function parameterButir(irtA, irtB) {
    var a = angka(irtA), b = angka(irtB);
    if (a !== null && b !== null && a > 0) return { a: a, b: b, terkalibrasi: true };
    return { a: A_SEMENTARA, b: B_SEMENTARA, terkalibrasi: false };
  }

  // butir: [{a, b, benar: 0|1}]
  function estimasiTheta(butir) {
    var logPost = NODES.map(function (t, q) {
      var v = Math.log(PRIOR[q]);
      for (var i = 0; i < butir.length; i++) {
        var p = Math.min(1 - 1e-12, Math.max(1e-12, sigmoid(butir[i].a * (t - butir[i].b))));
        v += butir[i].benar ? Math.log(p) : Math.log(1 - p);
      }
      return v;
    });
    var mx = Math.max.apply(null, logPost), w = logPost.map(function (v) { return Math.exp(v - mx); });
    var z = w.reduce(function (s, v) { return s + v; }, 0), mean = 0, m2 = 0;
    w = w.map(function (v) { return v / z; });
    w.forEach(function (v, q) { mean += v * NODES[q]; });
    w.forEach(function (v, q) { m2 += v * Math.pow(NODES[q] - mean, 2); });
    return { theta: mean, se: Math.sqrt(m2) };
  }

  function keSkor(theta) {
    return Math.round(Math.min(SKOR_MAX, Math.max(SKOR_MIN, SKOR_TENGAH + SKOR_SIMPANGAN * theta)));
  }

  function tingkat(skor) {
    if (skor >= 700) return 'Sangat tinggi';
    if (skor >= 600) return 'Tinggi';
    if (skor >= 500) return 'Menengah atas';
    if (skor >= 400) return 'Menengah';
    return 'Perlu penguatan';
  }

  // soal: [{irt_a, irt_b}], benar: [boolean] sejajar dengan soal
  function hitung(soal, benar) {
    var butir = soal.map(function (s, i) {
      var p = parameterButir(s.irt_a, s.irt_b);
      return { a: p.a, b: p.b, benar: benar[i] ? 1 : 0, terkalibrasi: p.terkalibrasi };
    });
    var kal = butir.filter(function (b) { return b.terkalibrasi; }).length;
    var e = estimasiTheta(butir), skor = keSkor(e.theta);
    var status = kal === 0 ? 'estimasi_awal' : kal < butir.length ? 'sebagian_terkalibrasi' : 'terkalibrasi';
    return {
      theta: e.theta, se: e.se, skor: skor, skorSE: Math.round(e.se * SKOR_SIMPANGAN),
      butirTerkalibrasi: kal, butirTotal: butir.length, status: status, tingkat: tingkat(skor)
    };
  }

  root.IRTSkor = { hitung: hitung, estimasiTheta: estimasiTheta, keSkor: keSkor, parameterButir: parameterButir, tingkat: tingkat };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.IRTSkor;
})(typeof window !== 'undefined' ? window : globalThis);

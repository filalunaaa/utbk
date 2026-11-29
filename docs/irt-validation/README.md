# Validasi IRT 2PL Pytago (2026-11-29)

Folder ini berisi skrip eksperimen dan ringkasan hasil untuk pemeriksaan komputasional estimator 2PL dan eksperimen eksploratif S-X2.

## Batas interpretasi

- Hasil simulasi dan perbandingan komputasional bukan bukti kesesuaian model terhadap data peserta nyata.
- Belum ada bukti empiris dari tryout selesai yang dapat dipakai untuk menyatakan model fit.
- Status paket setelah kalibrasi wajib tetap `perlu_tinjauan`.
- Konvergensi estimator bukan bukti model fit atau kesiapan produksi.
- S-X2 tidak diintegrasikan ke jalur produksi. Tidak ada diagnostik S-X2, Q3, atau PPD yang ditambahkan ke produksi.
- Beberapa perintah/hasil sumber merujuk direktori `raw/` atau berkas data antara yang tidak disertakan dalam ZIP. Reproduksi penuh dari input mentah belum dapat diverifikasi.

## Hasil EAP

Ringkasan simulasi EAP tersedia di `results/eap_test_results.json`. Untuk k=20, RMSE 0.3619 dan coverage interval posterior 95% 0.9465; untuk k=40, RMSE 0.2496 dan coverage 0.959. Angka ini berasal dari simulasi sintetis, bukan data peserta Pytago.

## Hasil eksplorasi S-X2

Ringkasan tersedia di `results/results_v3_sx2_summary.txt`. Pada kondisi null, varian df=sel-3 menunjukkan tingkat penolakan item 0.05 sekitar 0.0828–0.0865 untuk N=300/500, sehingga belum memenuhi sasaran nominal 0.05. Varian df=sel-1 bersifat post-hoc dan belum divalidasi dengan seed baru. Karena itu S-X2 tetap tidak dipakai dalam produksi.

## Kelengkapan artefak

Branch ini belum memuat seluruh isi folder `docs/irt-validation/` dari ZIP. Berkas yang belum disalin ke branch: `scripts/core_prod.ts`, `scripts/sx2.ts`, `scripts/test_patch.mjs`, `scripts/v1_stress.mjs`, `scripts/v2_analyze.py`, `scripts/v2_mc.mjs`, `scripts/v3_analyze.py`, `scripts/v3_sx2_mc.mjs`, `scripts/v3_variant.py`, serta `results/v1_results.json`, `results/v1_stress_results.json`, `results/v2_results.json`, dan `results/v3_results.json`. Selain itu, `eap_test.mjs` merujuk `eap.ts`, tetapi file tersebut memang tidak ada dalam ZIP. Direktori `raw/` dan beberapa data antara juga tidak disertakan. Karena itu folder ini adalah dokumentasi dan skrip parsial, bukan paket reproduksi penuh.

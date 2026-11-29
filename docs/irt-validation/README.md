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

ZIP sumber tidak memuat seluruh data mentah/antara yang diperlukan untuk menjalankan ulang setiap eksperimen. Beberapa skrip yang disalin juga memiliki dependensi pada file yang tidak ada di ZIP (misalnya `eap.ts`, `core_prod.ts`, atau `sx2.ts` pada sebagian harness). Karena itu folder ini adalah dokumentasi hasil dan skrip parsial, bukan paket reproduksi penuh.

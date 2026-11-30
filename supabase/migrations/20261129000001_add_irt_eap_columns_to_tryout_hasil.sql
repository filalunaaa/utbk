-- STATUS: DRAFT. BELUM DITERAPKAN KE DATABASE MANAPUN.
-- Kolom tambahan untuk menyimpan estimasi kemampuan EAP pada hasil tryout paket.
-- Nilai ini adalah informasi tambahan; tidak menggantikan skor tryout yang sudah ada.
-- Tidak ada konversi ke skala UTBK pada migrasi ini.

alter table public.tryout_hasil
  add column if not exists irt_theta double precision,
  add column if not exists irt_se double precision,
  add column if not exists irt_eap_used integer;

comment on column public.tryout_hasil.irt_theta is
  'Estimasi kemampuan peserta (theta) dengan EAP 2PL; informasi tambahan, bukan skor UTBK.';
comment on column public.tryout_hasil.irt_se is
  'Simpangan baku posterior EAP untuk theta; bukan standard error parameter butir.';
comment on column public.tryout_hasil.irt_eap_used is
  'Jumlah butir pilihan ganda terjawab yang digunakan dalam estimasi EAP.';

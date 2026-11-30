-- Skor IRT per percobaan Try Out. Hanya menambah kolom opsional; data lama tidak berubah.
alter table public.tryout_hasil
  add column if not exists skor_irt numeric,
  add column if not exists theta numeric,
  add column if not exists theta_se numeric,
  add column if not exists irt_butir_terkalibrasi integer,
  add column if not exists irt_butir_total integer,
  add column if not exists irt_metode text
    check (irt_metode is null or irt_metode in ('estimasi_awal','sebagian_terkalibrasi','terkalibrasi'));
comment on column public.tryout_hasil.skor_irt is 'Skor IRT 2PL (EAP) skala 200-800, estimasi Nalarin';
comment on column public.tryout_hasil.irt_metode is 'Seberapa banyak butir yang sudah terkalibrasi saat skor dihitung';

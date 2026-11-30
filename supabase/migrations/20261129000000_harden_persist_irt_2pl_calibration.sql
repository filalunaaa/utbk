-- STATUS: DRAFT UNTUK TINJAUAN. BELUM DITERAPKAN KE DATABASE MANAPUN DAN BELUM DIUJI SECARA EKSEKUSI.
-- Uji dulu di Supabase development branch / basis data salinan sebelum diterapkan ke produksi.
--
-- Perubahan terhadap definisi yang aktif sekarang (diambil 2026-11-29), tanpa mengubah signature:
--  1. Rentang parameter divalidasi sama dengan batas estimator: 0.05 <= a <= 5, |a*b| <= 20, bukan NaN.
--     (sebelumnya hanya a > 0)
--  2. p_sample_size harus sama dengan sample_size yang tercatat pada catatan kalibrasi 'berjalan'.
--  3. Butir paket yang TIDAK ikut dalam p_items dikembalikan ke NULL (irt_a, irt_b, irt_calibration_id),
--     sehingga tidak ada parameter lama yang tersisa dengan rujukan kalibrasi yang sudah usang.
--     Ini sejalan dengan prinsip: parameter hanya ada bila berasal dari kalibrasi empiris yang berhasil.
--  4. Duplikat item_id pada p_items ditolak secara eksplisit.
--  5. Paket selalu berstatus 'perlu_tinjauan'; konvergensi estimator bukan bukti model fit atau kesiapan produksi.
-- Semua perubahan dijalankan dalam satu transaksi fungsi (atomik): jika salah satu pemeriksaan gagal,
-- tidak ada baris yang berubah.
--
-- CREATE OR REPLACE mempertahankan pemilik dan GRANT yang ada. Setelah menerapkan, verifikasi ulang
-- bahwa EXECUTE hanya dimiliki postgres dan service_role:
--   select grantee, privilege_type from information_schema.routine_privileges
--   where routine_schema='public' and routine_name='persist_irt_2pl_calibration';

create or replace function public.persist_irt_2pl_calibration(
  p_calibration_id uuid,
  p_package_id uuid,
  p_items jsonb,
  p_sample_size integer,
  p_iterations integer,
  p_log_likelihood numeric,
  p_metadata jsonb
)
returns void
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_run public.tryout_irt_kalibrasi%rowtype;
  v_updated integer;
begin
  if p_items is null or jsonb_typeof(p_items) is distinct from 'array' then
    raise exception 'Daftar parameter butir kosong atau tidak valid.';
  end if;
  if jsonb_array_length(p_items) = 0 then
    raise exception 'Daftar parameter butir kosong atau tidak valid.';
  end if;

  select * into v_run
  from public.tryout_irt_kalibrasi
  where id = p_calibration_id
    and paket_id = p_package_id
    and model = '2PL'
    and status = 'berjalan'
  for update;

  if not found then
    raise exception 'Catatan kalibrasi tidak ditemukan atau bukan berstatus berjalan.';
  end if;

  if p_sample_size is distinct from v_run.sample_size then
    raise exception 'Ukuran sampel (%) tidak sama dengan yang tercatat pada kalibrasi (%).', p_sample_size, v_run.sample_size;
  end if;

  if exists (
    select 1
    from jsonb_to_recordset(p_items) as x(item_id uuid, a numeric, b numeric)
    where x.item_id is null or x.a is null or x.b is null
       or x.a = 'NaN'::numeric or x.b = 'NaN'::numeric
       or x.a < 0.05 or x.a > 5
       or abs(x.a * x.b) > 20
  ) then
    raise exception 'Parameter butir mengandung nilai tidak valid atau di luar rentang estimator (0.05 <= a <= 5, |a*b| <= 20).';
  end if;

  if (select count(distinct x.item_id) from jsonb_to_recordset(p_items) as x(item_id uuid)) <> jsonb_array_length(p_items) then
    raise exception 'Daftar parameter butir mengandung item_id ganda.';
  end if;

  update public.tryout_soal as s
  set irt_a = x.a,
      irt_b = x.b,
      irt_calibration_id = p_calibration_id
  from jsonb_to_recordset(p_items) as x(item_id uuid, a numeric, b numeric)
  where s.id = x.item_id
    and s.paket_id = p_package_id;

  get diagnostics v_updated = row_count;
  if v_updated <> jsonb_array_length(p_items) then
    raise exception 'Jumlah butir yang diperbarui tidak cocok dengan hasil kalibrasi.';
  end if;

  -- Butir paket yang tidak ikut dikalibrasi pada putaran ini tidak boleh menyimpan parameter usang.
  update public.tryout_soal as s
  set irt_a = null,
      irt_b = null,
      irt_calibration_id = null
  where s.paket_id = p_package_id
    and (s.irt_a is not null or s.irt_b is not null or s.irt_calibration_id is not null)
    and s.id not in (select x.item_id from jsonb_to_recordset(p_items) as x(item_id uuid));

  update public.tryout_irt_kalibrasi
  set status = 'berhasil',
      sample_size = p_sample_size,
      convergence = true,
      iterations = p_iterations,
      log_likelihood = p_log_likelihood,
      metadata = p_metadata,
      completed_at = now(),
      error_message = null
  where id = p_calibration_id;

  update public.tryout_paket
  set irt_status = 'perlu_tinjauan',
      irt_sample_size = p_sample_size,
      irt_calibrated_at = now(),
      irt_calibration_version = irt_calibration_version + 1
  where id = p_package_id;
end;
$function$;

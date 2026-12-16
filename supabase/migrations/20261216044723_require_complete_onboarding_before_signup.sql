CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS private.pytago_signup_intents (
  email text PRIMARY KEY,
  provider text NOT NULL CHECK (provider IN ('email', 'google')),
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON TABLE private.pytago_signup_intents FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.pytago_prepare_signup(
  p_email text,
  p_provider text,
  p_profile jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, private
AS $function$
DECLARE
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_profile jsonb := coalesce(p_profile, '{}'::jsonb);
  v_status text := coalesce(v_profile->>'status_pendidikan', '');
  v_nama text := btrim(coalesce(v_profile->>'nama', ''));
  v_username text := lower(btrim(coalesce(v_profile->>'username', '')));
  v_sekolah text := btrim(coalesce(v_profile->>'sekolah', ''));
  v_jurusan text := btrim(coalesce(v_profile->>'jurusan', ''));
  v_target text := btrim(coalesce(v_profile->>'target', ''));
  v_npsn text := btrim(coalesce(v_profile->>'perguruan_tinggi_npsn', ''));
  v_prodi_id text := btrim(coalesce(v_profile->>'program_studi_id', ''));
BEGIN
  IF v_email = '' OR v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' THEN
    RAISE EXCEPTION 'Email pendaftaran tidak valid.' USING ERRCODE = '22023';
  END IF;

  IF p_provider NOT IN ('email', 'google') THEN
    RAISE EXCEPTION 'Metode pendaftaran tidak didukung.' USING ERRCODE = '22023';
  END IF;

  IF char_length(v_nama) < 2 THEN
    RAISE EXCEPTION 'Lengkapi nama pada onboarding.' USING ERRCODE = '22023';
  END IF;
  IF v_username !~ '^[a-z0-9_]{3,20}$' THEN
    RAISE EXCEPTION 'Username onboarding belum valid.' USING ERRCODE = '22023';
  END IF;
  IF v_status NOT IN ('smp', 'sma10', 'sma11', 'sma12', 'lulus', 'mahasiswa', 'alumni', 'lainnya') THEN
    RAISE EXCEPTION 'Pilih status pendidikan pada onboarding.' USING ERRCODE = '22023';
  END IF;
  IF char_length(v_sekolah) < 2 OR char_length(v_jurusan) < 2 THEN
    RAISE EXCEPTION 'Lengkapi sekolah/kampus dan jurusan pada onboarding.' USING ERRCODE = '22023';
  END IF;

  IF v_status IN ('mahasiswa', 'alumni') THEN
    IF v_npsn = '' OR v_prodi_id !~ '^[0-9]+$' THEN
      RAISE EXCEPTION 'Lengkapi perguruan tinggi dan program studi pada onboarding.' USING ERRCODE = '22023';
    END IF;
  ELSE
    IF v_target = '' OR position(',' in v_target) = 0 THEN
      RAISE EXCEPTION 'Lengkapi PTN dan program studi tujuan pada onboarding.' USING ERRCODE = '22023';
    END IF;
  END IF;

  INSERT INTO private.pytago_signup_intents (email, provider, expires_at, created_at)
  VALUES (v_email, p_provider, now() + interval '15 minutes', now())
  ON CONFLICT (email) DO UPDATE
    SET provider = EXCLUDED.provider,
        expires_at = EXCLUDED.expires_at,
        created_at = now();

  RETURN jsonb_build_object('ok', true, 'expires_in_seconds', 900);
END;
$function$;

REVOKE ALL ON FUNCTION public.pytago_prepare_signup(text, text, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.pytago_prepare_signup(text, text, jsonb) TO anon, authenticated;

CREATE OR REPLACE FUNCTION private.enforce_pytago_onboarding_before_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, private
AS $function$
DECLARE
  v_provider text := coalesce(NEW.raw_app_meta_data->>'provider', 'email');
  v_allowed boolean := false;
BEGIN
  IF v_provider NOT IN ('email', 'google') THEN
    RETURN NEW;
  END IF;

  IF NEW.email IS NULL OR btrim(NEW.email) = '' THEN
    RAISE EXCEPTION 'PYTAGO_ONBOARDING_REQUIRED'
      USING ERRCODE = 'P0001',
            DETAIL = 'Selesaikan 12 langkah onboarding sebelum membuat akun Pytago.';
  END IF;

  DELETE FROM private.pytago_signup_intents
  WHERE email = lower(btrim(NEW.email))
    AND provider = v_provider
    AND expires_at > now()
  RETURNING true INTO v_allowed;

  IF NOT coalesce(v_allowed, false) THEN
    RAISE EXCEPTION 'PYTAGO_ONBOARDING_REQUIRED'
      USING ERRCODE = 'P0001',
            DETAIL = 'Selesaikan 12 langkah onboarding sebelum membuat akun Pytago.';
  END IF;

  NEW.raw_user_meta_data :=
    coalesce(NEW.raw_user_meta_data, '{}'::jsonb)
    || jsonb_build_object('pytago_onboarding_completed', true);

  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION private.enforce_pytago_onboarding_before_auth_user() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS pytago_require_onboarding_before_auth_user ON auth.users;
CREATE TRIGGER pytago_require_onboarding_before_auth_user
BEFORE INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION private.enforce_pytago_onboarding_before_auth_user();

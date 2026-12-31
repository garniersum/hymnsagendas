BEGIN;

LOCK TABLE auth.users IN SHARE ROW EXCLUSIVE MODE;
LOCK TABLE
  public.app_settings,
  public.agendas,
  public.agenda_hymns,
  public.agenda_speakers,
  public.speakers,
  public.leaders
IN ACCESS EXCLUSIVE MODE;

DO $preflight$
DECLARE
  admin_id uuid;
  auth_user_count integer;
BEGIN
  SELECT count(*) INTO auth_user_count FROM auth.users;
  SELECT id INTO admin_id
  FROM auth.users
  WHERE lower(email) = lower('carlos.gomez.mobile@gmail.com');

  IF admin_id IS NULL OR auth_user_count <> 1 THEN
    RAISE EXCEPTION
      'Expected the designated administrator to be the only production Auth user; found % Auth users.',
      auth_user_count;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.leaders
    WHERE lower(pg_catalog.btrim(role)) NOT IN (
      'obispo',
      '1° cons',
      '1° cons, relevado',
      '2° cons, relevado',
      'presidente de estaca',
      '1° cons de estaca',
      '2° cons de estaca',
      'unit_presiding',
      'unit_first_counsellor',
      'unit_second_counsellor',
      'stake_president',
      'stake_first_counsellor',
      'stake_second_counsellor'
    )
  ) THEN
    RAISE EXCEPTION 'Found a leader role that is not covered by the production role mapping.';
  END IF;
END;
$preflight$;

CREATE TABLE IF NOT EXISTS public.app_admins (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT pg_catalog.timezone('utc'::text, pg_catalog.now())
);

ALTER TABLE public.app_settings
  ADD COLUMN IF NOT EXISTS owner_id uuid;
ALTER TABLE public.agendas
  ADD COLUMN IF NOT EXISTS owner_id uuid;
ALTER TABLE public.speakers
  ADD COLUMN IF NOT EXISTS owner_id uuid;
ALTER TABLE public.leaders
  ADD COLUMN IF NOT EXISTS owner_id uuid,
  ADD COLUMN IF NOT EXISTS unit_scope text,
  ADD COLUMN IF NOT EXISTS effective_from date,
  ADD COLUMN IF NOT EXISTS relieved_at date;

DO $preflight_owners$
DECLARE
  admin_id uuid;
BEGIN
  SELECT id INTO admin_id
  FROM auth.users
  WHERE lower(email) = lower('carlos.gomez.mobile@gmail.com');

  IF EXISTS (SELECT 1 FROM public.app_settings WHERE owner_id IS NOT NULL AND owner_id <> admin_id)
    OR EXISTS (SELECT 1 FROM public.agendas WHERE owner_id IS NOT NULL AND owner_id <> admin_id)
    OR EXISTS (SELECT 1 FROM public.speakers WHERE owner_id IS NOT NULL AND owner_id <> admin_id)
    OR EXISTS (SELECT 1 FROM public.leaders WHERE owner_id IS NOT NULL AND owner_id <> admin_id)
  THEN
    RAISE EXCEPTION 'Found existing production rows owned by a different account; refusing to reassign them.';
  END IF;
END;
$preflight_owners$;

UPDATE public.app_settings SET owner_id = (
  SELECT id FROM auth.users WHERE lower(email) = lower('carlos.gomez.mobile@gmail.com')
) WHERE owner_id IS NULL;
UPDATE public.agendas SET owner_id = (
  SELECT id FROM auth.users WHERE lower(email) = lower('carlos.gomez.mobile@gmail.com')
) WHERE owner_id IS NULL;
UPDATE public.speakers SET owner_id = (
  SELECT id FROM auth.users WHERE lower(email) = lower('carlos.gomez.mobile@gmail.com')
) WHERE owner_id IS NULL;
UPDATE public.leaders SET owner_id = (
  SELECT id FROM auth.users WHERE lower(email) = lower('carlos.gomez.mobile@gmail.com')
) WHERE owner_id IS NULL;

UPDATE public.leaders
SET role = CASE lower(pg_catalog.btrim(role))
    WHEN 'obispo' THEN 'unit_presiding'
    WHEN 'unit_presiding' THEN 'unit_presiding'
    WHEN '1° cons' THEN 'unit_first_counsellor'
    WHEN '1° cons, relevado' THEN 'unit_first_counsellor'
    WHEN 'unit_first_counsellor' THEN 'unit_first_counsellor'
    WHEN '2° cons, relevado' THEN 'unit_second_counsellor'
    WHEN 'unit_second_counsellor' THEN 'unit_second_counsellor'
    WHEN 'presidente de estaca' THEN 'stake_president'
    WHEN 'stake_president' THEN 'stake_president'
    WHEN '1° cons de estaca' THEN 'stake_first_counsellor'
    WHEN 'stake_first_counsellor' THEN 'stake_first_counsellor'
    WHEN '2° cons de estaca' THEN 'stake_second_counsellor'
    WHEN 'stake_second_counsellor' THEN 'stake_second_counsellor'
  END,
  unit_scope = CASE lower(pg_catalog.btrim(role))
    WHEN 'obispo' THEN 'unit'
    WHEN 'unit_presiding' THEN 'unit'
    WHEN '1° cons' THEN 'unit'
    WHEN '1° cons, relevado' THEN 'unit'
    WHEN 'unit_first_counsellor' THEN 'unit'
    WHEN '2° cons, relevado' THEN 'unit'
    WHEN 'unit_second_counsellor' THEN 'unit'
    WHEN 'presidente de estaca' THEN 'stake'
    WHEN 'stake_president' THEN 'stake'
    WHEN '1° cons de estaca' THEN 'stake'
    WHEN 'stake_first_counsellor' THEN 'stake'
    WHEN '2° cons de estaca' THEN 'stake'
    WHEN 'stake_second_counsellor' THEN 'stake'
  END;

UPDATE public.speakers
SET name = pg_catalog.btrim(name)
WHERE name IS DISTINCT FROM pg_catalog.btrim(name);

UPDATE public.leaders
SET name = 'Carlos Gómez'
WHERE name = 'Carlos Gomez'
  AND role IN ('unit_first_counsellor', 'unit_second_counsellor');

UPDATE public.leaders
SET relieved_at = COALESCE(relieved_at, DATE '2026-09-20')
WHERE name = 'Jorge Perez'
  AND role = 'unit_first_counsellor'
  AND is_active = false;

UPDATE public.leaders
SET relieved_at = COALESCE(relieved_at, DATE '2026-08-16')
WHERE name = 'Gustavo Morales'
  AND role = 'unit_second_counsellor'
  AND is_active = false;

UPDATE public.leaders
SET effective_from = COALESCE(effective_from, DATE '2026-08-16'),
    relieved_at = COALESCE(relieved_at, DATE '2026-09-20')
WHERE name = 'Carlos Gómez'
  AND role = 'unit_second_counsellor'
  AND is_active = false;

UPDATE public.leaders
SET effective_from = COALESCE(effective_from, DATE '2026-09-20')
WHERE name = 'Carlos Gómez'
  AND role = 'unit_first_counsellor'
  AND is_active = true;

ALTER TABLE public.app_settings
  ALTER COLUMN owner_id SET DEFAULT auth.uid(),
  ALTER COLUMN owner_id SET NOT NULL;
ALTER TABLE public.agendas
  ALTER COLUMN owner_id SET DEFAULT auth.uid(),
  ALTER COLUMN owner_id SET NOT NULL,
  DROP CONSTRAINT IF EXISTS agendas_date_key;
ALTER TABLE public.speakers
  ALTER COLUMN owner_id SET DEFAULT auth.uid(),
  ALTER COLUMN owner_id SET NOT NULL;
ALTER TABLE public.leaders
  ALTER COLUMN owner_id SET DEFAULT auth.uid(),
  ALTER COLUMN owner_id SET NOT NULL;

DO $foreign_keys$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_catalog.pg_constraint
    WHERE conrelid = 'public.app_settings'::regclass
      AND conname = 'app_settings_owner_id_fkey'
  ) THEN
    ALTER TABLE public.app_settings
      ADD CONSTRAINT app_settings_owner_id_fkey
      FOREIGN KEY (owner_id) REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_catalog.pg_constraint
    WHERE conrelid = 'public.agendas'::regclass
      AND conname = 'agendas_owner_id_fkey'
  ) THEN
    ALTER TABLE public.agendas
      ADD CONSTRAINT agendas_owner_id_fkey
      FOREIGN KEY (owner_id) REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_catalog.pg_constraint
    WHERE conrelid = 'public.speakers'::regclass
      AND conname = 'speakers_owner_id_fkey'
  ) THEN
    ALTER TABLE public.speakers
      ADD CONSTRAINT speakers_owner_id_fkey
      FOREIGN KEY (owner_id) REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_catalog.pg_constraint
    WHERE conrelid = 'public.leaders'::regclass
      AND conname = 'leaders_owner_id_fkey'
  ) THEN
    ALTER TABLE public.leaders
      ADD CONSTRAINT leaders_owner_id_fkey
      FOREIGN KEY (owner_id) REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_catalog.pg_constraint
    WHERE conrelid = 'public.leaders'::regclass
      AND conname = 'leaders_unit_scope_check'
  ) THEN
    ALTER TABLE public.leaders
      ADD CONSTRAINT leaders_unit_scope_check
      CHECK (unit_scope IS NULL OR unit_scope IN ('unit', 'stake'));
  END IF;
END;
$foreign_keys$;

CREATE UNIQUE INDEX IF NOT EXISTS app_settings_owner_id_key
  ON public.app_settings (owner_id)
  WHERE owner_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS agendas_owner_date_key
  ON public.agendas (owner_id, date)
  WHERE owner_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS leaders_owner_active_scope_role_key
  ON public.leaders (owner_id, unit_scope, role)
  WHERE owner_id IS NOT NULL
    AND unit_scope IS NOT NULL
    AND role IS NOT NULL
    AND is_active = true;

INSERT INTO public.leaders (
  name,
  role,
  owner_id,
  unit_scope,
  is_active,
  effective_from
)
SELECT
  'Sin llamar',
  'unit_second_counsellor',
  id,
  'unit',
  true,
  DATE '2026-09-20'
FROM auth.users AS admin
WHERE lower(admin.email) = lower('carlos.gomez.mobile@gmail.com')
  AND NOT EXISTS (
    SELECT 1 FROM public.leaders
    WHERE owner_id = admin.id
      AND unit_scope = 'unit'
      AND role = 'unit_second_counsellor'
      AND is_active = true
  );

UPDATE public.app_settings
SET barrio_name = 'Cuyotenango',
    stake_name = 'Mazatenango'
WHERE owner_id = (
  SELECT id FROM auth.users
  WHERE lower(email) = lower('carlos.gomez.mobile@gmail.com')
);

INSERT INTO public.app_settings (owner_id, default_unit_type)
SELECT id, 'barrio'
FROM auth.users
WHERE lower(email) = lower('carlos.gomez.mobile@gmail.com')
ON CONFLICT (owner_id) WHERE owner_id IS NOT NULL DO NOTHING;

INSERT INTO public.app_admins (user_id)
SELECT id
FROM auth.users
WHERE lower(email) = lower('carlos.gomez.mobile@gmail.com')
ON CONFLICT (user_id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.is_catalog_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM public.app_admins AS admins
    WHERE admins.user_id = (SELECT auth.uid())
  );
$function$;

CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  INSERT INTO public.app_settings (owner_id, default_unit_type)
  VALUES (NEW.id, 'barrio')
  ON CONFLICT (owner_id) WHERE owner_id IS NOT NULL DO NOTHING;
  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS on_auth_user_created_create_app_settings ON auth.users;
CREATE TRIGGER on_auth_user_created_create_app_settings
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

CREATE OR REPLACE FUNCTION public.replace_unit_leader(
  p_scope text,
  p_role text,
  p_name text,
  p_effective_date date
)
RETURNS SETOF public.leaders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  current_owner_id uuid := auth.uid();
  current_leader public.leaders%ROWTYPE;
  replacement public.leaders%ROWTYPE;
BEGIN
  IF current_owner_id IS NULL THEN
    RAISE EXCEPTION 'Authentication is required to replace a unit leader.';
  END IF;

  IF NOT (
    (p_scope = 'unit' AND p_role IN (
      'unit_presiding',
      'unit_first_counsellor',
      'unit_second_counsellor'
    ))
    OR
    (p_scope = 'stake' AND p_role IN (
      'stake_president',
      'stake_first_counsellor',
      'stake_second_counsellor'
    ))
  ) THEN
    RAISE EXCEPTION 'The leader role does not belong to the selected scope.';
  END IF;

  IF NULLIF(pg_catalog.btrim(p_name), '') IS NULL THEN
    RAISE EXCEPTION 'Enter the successor name before completing the relief.';
  END IF;

  IF p_effective_date IS NULL OR p_effective_date > CURRENT_DATE THEN
    RAISE EXCEPTION 'The effective date must be today or earlier.';
  END IF;

  SELECT *
  INTO current_leader
  FROM public.leaders
  WHERE owner_id = current_owner_id
    AND unit_scope = p_scope
    AND role = p_role
    AND is_active = true
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'There is no active leader in this role to replace.';
  END IF;

  UPDATE public.leaders
  SET is_active = false,
      relieved_at = p_effective_date
  WHERE id = current_leader.id
    AND owner_id = current_owner_id;

  INSERT INTO public.leaders (
    name,
    role,
    owner_id,
    unit_scope,
    is_active,
    effective_from
  )
  VALUES (
    pg_catalog.btrim(p_name),
    p_role,
    current_owner_id,
    p_scope,
    true,
    p_effective_date
  )
  RETURNING * INTO replacement;

  RETURN NEXT replacement;
  RETURN;
END;
$function$;

CREATE OR REPLACE FUNCTION public.rename_active_unit_leader(
  p_scope text,
  p_role text,
  p_name text
)
RETURNS SETOF public.leaders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  current_owner_id uuid := auth.uid();
  current_leader public.leaders%ROWTYPE;
  updated_leader public.leaders%ROWTYPE;
BEGIN
  IF current_owner_id IS NULL THEN
    RAISE EXCEPTION 'Authentication is required to edit a unit leader.';
  END IF;

  IF NOT (
    (p_scope = 'unit' AND p_role IN (
      'unit_presiding',
      'unit_first_counsellor',
      'unit_second_counsellor'
    ))
    OR
    (p_scope = 'stake' AND p_role IN (
      'stake_president',
      'stake_first_counsellor',
      'stake_second_counsellor'
    ))
  ) THEN
    RAISE EXCEPTION 'The leader role does not belong to the selected scope.';
  END IF;

  IF NULLIF(pg_catalog.btrim(p_name), '') IS NULL THEN
    RAISE EXCEPTION 'A leader name cannot be empty.';
  END IF;

  SELECT *
  INTO current_leader
  FROM public.leaders
  WHERE owner_id = current_owner_id
    AND unit_scope = p_scope
    AND role = p_role
    AND is_active = true
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'There is no active leader in this role to edit.';
  END IF;

  UPDATE public.leaders
  SET name = pg_catalog.btrim(p_name),
      updated_at = pg_catalog.timezone('utc'::text, pg_catalog.now())
  WHERE id = current_leader.id
    AND owner_id = current_owner_id
    AND is_active = true
  RETURNING * INTO updated_leader;

  RETURN NEXT updated_leader;
  RETURN;
END;
$function$;

REVOKE ALL ON FUNCTION public.is_catalog_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_catalog_admin() TO authenticated;
REVOKE ALL ON FUNCTION public.handle_new_auth_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.replace_unit_leader(text, text, text, date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.replace_unit_leader(text, text, text, date) TO authenticated;
REVOKE ALL ON FUNCTION public.rename_active_unit_leader(text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rename_active_unit_leader(text, text, text) TO authenticated;

DROP POLICY IF EXISTS "Himns: Acceso completo" ON public.hymns;
DROP POLICY IF EXISTS "Collections: Acceso completo" ON public.hymn_collections;
DROP POLICY IF EXISTS "Topics: Acceso completo" ON public.hymn_topics;
DROP POLICY IF EXISTS "Speakers: Acceso completo" ON public.speakers;
DROP POLICY IF EXISTS "Leaders: Acceso completo" ON public.leaders;
DROP POLICY IF EXISTS "Agendas: Acceso completo" ON public.agendas;
DROP POLICY IF EXISTS "Agenda hymns: Acceso completo" ON public.agenda_hymns;
DROP POLICY IF EXISTS "Agenda speakers: Acceso completo" ON public.agenda_speakers;
DROP POLICY IF EXISTS "app_settings: Acceso completo" ON public.app_settings;

ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agendas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.speakers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leaders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hymns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hymn_collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hymn_topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agenda_hymns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agenda_speakers ENABLE ROW LEVEL SECURITY;

CREATE POLICY app_settings_owner_access ON public.app_settings
  FOR ALL TO authenticated
  USING (owner_id = (SELECT auth.uid()))
  WITH CHECK (owner_id = (SELECT auth.uid()));

CREATE POLICY agendas_owner_access ON public.agendas
  FOR ALL TO authenticated
  USING (owner_id = (SELECT auth.uid()))
  WITH CHECK (owner_id = (SELECT auth.uid()));

CREATE POLICY speakers_owner_access ON public.speakers
  FOR ALL TO authenticated
  USING (owner_id = (SELECT auth.uid()))
  WITH CHECK (owner_id = (SELECT auth.uid()));

CREATE POLICY leaders_owner_access ON public.leaders
  FOR ALL TO authenticated
  USING (owner_id = (SELECT auth.uid()))
  WITH CHECK (owner_id = (SELECT auth.uid()));

CREATE POLICY app_admins_read_self ON public.app_admins
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE POLICY hymns_authenticated_read ON public.hymns
  FOR SELECT TO authenticated
  USING (true);
CREATE POLICY hymns_admin_insert ON public.hymns
  FOR INSERT TO authenticated
  WITH CHECK (public.is_catalog_admin());
CREATE POLICY hymns_admin_update ON public.hymns
  FOR UPDATE TO authenticated
  USING (public.is_catalog_admin())
  WITH CHECK (public.is_catalog_admin());
CREATE POLICY hymns_admin_delete ON public.hymns
  FOR DELETE TO authenticated
  USING (public.is_catalog_admin());

CREATE POLICY hymn_collections_authenticated_read ON public.hymn_collections
  FOR SELECT TO authenticated
  USING (true);
CREATE POLICY hymn_collections_admin_insert ON public.hymn_collections
  FOR INSERT TO authenticated
  WITH CHECK (public.is_catalog_admin());
CREATE POLICY hymn_collections_admin_update ON public.hymn_collections
  FOR UPDATE TO authenticated
  USING (public.is_catalog_admin())
  WITH CHECK (public.is_catalog_admin());
CREATE POLICY hymn_collections_admin_delete ON public.hymn_collections
  FOR DELETE TO authenticated
  USING (public.is_catalog_admin());

CREATE POLICY hymn_topics_authenticated_read ON public.hymn_topics
  FOR SELECT TO authenticated
  USING (true);
CREATE POLICY hymn_topics_admin_insert ON public.hymn_topics
  FOR INSERT TO authenticated
  WITH CHECK (public.is_catalog_admin());
CREATE POLICY hymn_topics_admin_update ON public.hymn_topics
  FOR UPDATE TO authenticated
  USING (public.is_catalog_admin())
  WITH CHECK (public.is_catalog_admin());
CREATE POLICY hymn_topics_admin_delete ON public.hymn_topics
  FOR DELETE TO authenticated
  USING (public.is_catalog_admin());

CREATE POLICY agenda_hymns_owner_access ON public.agenda_hymns
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.agendas
      WHERE agendas.id = agenda_hymns.agenda_id
        AND agendas.owner_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.agendas
      WHERE agendas.id = agenda_hymns.agenda_id
        AND agendas.owner_id = (SELECT auth.uid())
    )
  );

CREATE POLICY agenda_speakers_owner_access ON public.agenda_speakers
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.agendas
      JOIN public.speakers ON speakers.id = agenda_speakers.speaker_id
      WHERE agendas.id = agenda_speakers.agenda_id
        AND agendas.owner_id = (SELECT auth.uid())
        AND speakers.owner_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.agendas
      JOIN public.speakers ON speakers.id = agenda_speakers.speaker_id
      WHERE agendas.id = agenda_speakers.agenda_id
        AND agendas.owner_id = (SELECT auth.uid())
        AND speakers.owner_id = (SELECT auth.uid())
    )
  );

REVOKE ALL PRIVILEGES ON TABLE
  public.app_settings,
  public.agendas,
  public.speakers,
  public.leaders,
  public.app_admins,
  public.hymns,
  public.hymn_collections,
  public.hymn_topics,
  public.agenda_hymns,
  public.agenda_speakers
FROM anon, authenticated, PUBLIC;

REVOKE SELECT (id, default_unit_type, created_at, updated_at, barrio_name, stake_name),
       UPDATE (id, default_unit_type, created_at, updated_at, barrio_name, stake_name)
ON public.app_settings FROM anon;

REVOKE ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public FROM anon, PUBLIC;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.app_settings,
  public.agendas,
  public.speakers,
  public.agenda_hymns,
  public.agenda_speakers
TO authenticated;
GRANT SELECT, INSERT ON TABLE public.leaders TO authenticated;
GRANT SELECT ON TABLE
  public.hymns,
  public.hymn_collections,
  public.hymn_topics,
  public.app_admins
TO authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE
  public.hymns,
  public.hymn_collections,
  public.hymn_topics
TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

REVOKE UPDATE, DELETE ON TABLE public.leaders FROM authenticated;

DO $verify$
DECLARE
  admin_id uuid;
BEGIN
  SELECT id INTO admin_id
  FROM auth.users
  WHERE lower(email) = lower('carlos.gomez.mobile@gmail.com');

  IF EXISTS (SELECT 1 FROM public.app_settings WHERE owner_id IS DISTINCT FROM admin_id)
    OR EXISTS (SELECT 1 FROM public.agendas WHERE owner_id IS DISTINCT FROM admin_id)
    OR EXISTS (SELECT 1 FROM public.speakers WHERE owner_id IS DISTINCT FROM admin_id)
    OR EXISTS (SELECT 1 FROM public.leaders WHERE owner_id IS DISTINCT FROM admin_id)
    OR NOT EXISTS (SELECT 1 FROM public.app_admins WHERE user_id = admin_id)
    OR NOT EXISTS (
      SELECT 1 FROM public.app_settings
      WHERE owner_id = admin_id
        AND barrio_name = 'Cuyotenango'
        AND stake_name = 'Mazatenango'
    )
    OR NOT EXISTS (
      SELECT 1 FROM public.leaders
      WHERE owner_id = admin_id
        AND name = 'Sin llamar'
        AND role = 'unit_second_counsellor'
        AND unit_scope = 'unit'
        AND is_active = true
        AND effective_from = DATE '2026-09-20'
    )
    OR EXISTS (
      SELECT 1 FROM public.speakers
      WHERE name IS DISTINCT FROM pg_catalog.btrim(name)
    )
    OR EXISTS (
      SELECT 1 FROM public.leaders
      WHERE unit_scope IS NULL OR role IS NULL
    )
    OR EXISTS (
      SELECT 1 FROM public.agenda_speakers AS assignment
      JOIN public.agendas AS agenda ON agenda.id = assignment.agenda_id
      JOIN public.speakers AS speaker ON speaker.id = assignment.speaker_id
      WHERE agenda.owner_id <> speaker.owner_id
    )
  THEN
    RAISE EXCEPTION 'Production ownership, role mapping, or admin verification failed.';
  END IF;
END;
$verify$;

COMMIT;

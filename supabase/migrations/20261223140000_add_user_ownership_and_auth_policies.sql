ALTER TABLE public.app_settings
  ADD COLUMN owner_id uuid DEFAULT auth.uid(),
  ADD CONSTRAINT app_settings_owner_id_fkey
    FOREIGN KEY (owner_id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE public.agendas
  ADD COLUMN owner_id uuid DEFAULT auth.uid(),
  ADD CONSTRAINT agendas_owner_id_fkey
    FOREIGN KEY (owner_id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE public.speakers
  ADD COLUMN owner_id uuid DEFAULT auth.uid(),
  ADD CONSTRAINT speakers_owner_id_fkey
    FOREIGN KEY (owner_id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE public.leaders
  ADD COLUMN owner_id uuid DEFAULT auth.uid(),
  ADD COLUMN unit_scope text,
  ADD CONSTRAINT leaders_owner_id_fkey
    FOREIGN KEY (owner_id) REFERENCES auth.users(id) ON DELETE CASCADE,
  ADD CONSTRAINT leaders_unit_scope_check
    CHECK (unit_scope IS NULL OR unit_scope IN ('unit', 'stake'));

ALTER TABLE public.agendas DROP CONSTRAINT agendas_date_key;

CREATE UNIQUE INDEX app_settings_owner_id_key
  ON public.app_settings (owner_id)
  WHERE owner_id IS NOT NULL;
CREATE UNIQUE INDEX agendas_owner_date_key
  ON public.agendas (owner_id, date)
  WHERE owner_id IS NOT NULL;
CREATE UNIQUE INDEX leaders_owner_scope_role_key
  ON public.leaders (owner_id, unit_scope, role)
  WHERE owner_id IS NOT NULL AND unit_scope IS NOT NULL AND role IS NOT NULL;

CREATE TABLE public.app_admins (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE FUNCTION public.is_catalog_admin()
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

CREATE FUNCTION public.handle_new_auth_user()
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

CREATE TRIGGER on_auth_user_created_create_app_settings
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

INSERT INTO public.app_settings (owner_id, default_unit_type)
SELECT id, 'barrio'
FROM auth.users
ON CONFLICT (owner_id) WHERE owner_id IS NOT NULL DO NOTHING;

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

GRANT EXECUTE ON FUNCTION public.is_catalog_admin() TO authenticated;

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
FROM anon;
REVOKE SELECT (id, default_unit_type, created_at, updated_at, barrio_name, stake_name),
       UPDATE (id, default_unit_type, created_at, updated_at, barrio_name, stake_name)
ON public.app_settings FROM anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.app_settings,
  public.agendas,
  public.speakers,
  public.leaders,
  public.agenda_hymns,
  public.agenda_speakers
TO authenticated;
GRANT SELECT ON TABLE
  public.hymns,
  public.hymn_collections,
  public.hymn_topics
TO authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE
  public.hymns,
  public.hymn_collections,
  public.hymn_topics
TO authenticated;
GRANT SELECT ON TABLE public.app_admins TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

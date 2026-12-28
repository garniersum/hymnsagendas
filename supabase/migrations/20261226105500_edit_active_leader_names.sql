CREATE FUNCTION public.rename_active_unit_leader(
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

REVOKE ALL ON FUNCTION public.rename_active_unit_leader(text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rename_active_unit_leader(text, text, text) TO authenticated;

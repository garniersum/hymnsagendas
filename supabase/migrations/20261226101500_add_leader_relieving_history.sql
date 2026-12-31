ALTER TABLE public.leaders
  ADD COLUMN effective_from date,
  ADD COLUMN relieved_at date;

DROP INDEX public.leaders_owner_scope_role_key;

CREATE UNIQUE INDEX leaders_owner_active_scope_role_key
  ON public.leaders (owner_id, unit_scope, role)
  WHERE owner_id IS NOT NULL
    AND unit_scope IS NOT NULL
    AND role IS NOT NULL
    AND is_active = true;

CREATE FUNCTION public.replace_unit_leader(
  p_scope text,
  p_role text,
  p_name text,
  p_effective_date date
)
RETURNS SETOF public.leaders
LANGUAGE plpgsql
SECURITY INVOKER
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
  WHERE id = current_leader.id;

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

REVOKE ALL ON FUNCTION public.replace_unit_leader(text, text, text, date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.replace_unit_leader(text, text, text, date) TO authenticated;

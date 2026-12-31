INSERT INTO public.app_settings (id, default_unit_type)
VALUES (1, 'barrio')
ON CONFLICT (id) DO NOTHING;

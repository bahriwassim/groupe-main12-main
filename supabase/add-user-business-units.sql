-- Initialisation des unités/marques accessibles dans les métadonnées utilisateurs Supabase Auth
-- Le front stocke ces valeurs dans auth.users.raw_user_meta_data -> business_units
-- Valeurs attendues: STD, SPACE, Sipa, Superb, Le Gourmet

update auth.users
set raw_user_meta_data =
  coalesce(raw_user_meta_data, '{}'::jsonb) ||
  jsonb_build_object(
    'business_units',
    case
      when jsonb_typeof(coalesce(raw_user_meta_data, '{}'::jsonb) -> 'business_units') = 'array'
        then coalesce(raw_user_meta_data, '{}'::jsonb) -> 'business_units'
      else '[]'::jsonb
    end
  )
where true;

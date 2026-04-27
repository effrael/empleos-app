-- ============================================================
-- MIGRATION 004: Un solo registro de suscripción por usuario
-- ============================================================
-- Elimina duplicados existentes (si los hay) conservando el más reciente

DELETE FROM public.subscriptions
WHERE id NOT IN (
  SELECT DISTINCT ON (user_id) id
  FROM public.subscriptions
  ORDER BY user_id, created_at DESC
);

-- Agrega constraint UNIQUE en user_id
ALTER TABLE public.subscriptions
  ADD CONSTRAINT subscriptions_user_id_unique UNIQUE (user_id);

-- ============================================================
-- MIGRATION 003: Permitir INSERT desde anon/authenticated en subscriptions
-- ============================================================
-- CONTEXTO:
-- La ruta /api/checkout usa el cliente autenticado del usuario (anon key)
-- para insertar la suscripción. La migración 002 solo permite service_role.
--
-- OPCIÓN A (recomendada para producción):
--   Usar SUPABASE_SERVICE_ROLE_KEY en /api/checkout para saltarse RLS.
--   No ejecutar este archivo.
--
-- OPCIÓN B (más simple para desarrollo/MVP):
--   Ejecutar este archivo para permitir que el usuario autenticado
--   inserte solo su propia suscripción.
-- ============================================================

-- Elimina la política restrictiva de 002
DROP POLICY IF EXISTS "subscriptions: insert service_role only" ON public.subscriptions;

-- Permite al usuario autenticado insertar solo con su propio user_id
CREATE POLICY "subscriptions: insert own authenticated"
  ON public.subscriptions
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- NOTA: UPDATE sigue siendo solo service_role (para webhooks de MP)
-- Cuando integres Mercado Pago, el webhook usará service_role para
-- cambiar estado de 'pendiente' → 'activo' tras confirmar el pago.

-- ============================================================
-- MIGRATION 012: Eliminar "Todo el país" de departamentos
--
-- Se elimina la opción "00" / "Todo el país" del catálogo.
-- Los usuarios deben seleccionar departamentos específicos.
-- ============================================================

DELETE FROM public.departamentos WHERE codigo = '00';

# Migraciones Supabase

Ejecutar en orden desde el **SQL Editor** de Supabase (https://supabase.com/dashboard → SQL Editor).

## Orden de ejecución

### 001 — `create_user_onboarding`
Crea la tabla que almacena los datos del formulario `/form`.
- Una fila por usuario (`UNIQUE user_id`)
- RLS: el usuario solo lee/escribe su propio registro
- Trigger `updated_at` automático

### 002 — `create_subscriptions`
Crea la tabla de suscripciones con tipos enumerados.
- Campos para Mercado Pago (`mp_payment_id`, `mp_preference_id`)
- RLS: usuario puede leer sus suscripciones; INSERT/UPDATE restringido a `service_role`

### 003 — `api_checkout_fix`
**Leer antes de ejecutar.** Dos opciones:

| Opción | Cuándo usar | Qué hacer |
|--------|-------------|-----------|
| A (producción) | Cuando integres MP | No ejecutar. Usar `SUPABASE_SERVICE_ROLE_KEY` en el backend |
| B (desarrollo/MVP) | Ahora para probar el flujo | Ejecutar este archivo |

---

## Flujo de validación completo

```
Usuario se registra (Google OAuth)
        ↓
/form → guarda en user_onboarding (upsert)
        ↓
/checkout → usuario ve el pricing
        ↓
[Clic en pagar]
        ↓
  (MVP/dev)          (producción con MP)
INSERT directo   →   Crea preference MP → redirige a MP
estado='activo'      Webhook IPN → UPDATE estado='activo'
        ↓
/dashboard → proxy verifica:
  1. ¿Existe fila en user_onboarding? → si no: /form
  2. ¿Existe fila en subscriptions con estado='activo'? → si no: /checkout
```

## Variables de entorno necesarias

```env
# Ya existentes
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...

# Agregar para el webhook de Mercado Pago (cuando se integre)
SUPABASE_SERVICE_ROLE_KEY=...   # Settings → API → service_role key
MP_ACCESS_TOKEN=...              # Mercado Pago → Credenciales
MP_WEBHOOK_SECRET=...            # Mercado Pago → Webhooks
```

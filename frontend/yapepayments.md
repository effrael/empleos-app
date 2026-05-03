# Yape Payments — Diagnóstico y Estado

## Integración implementada

- **Tipo:** Checkout API (no Checkout Pro ni Checkout Bricks)
- **Frontend:** SDK JS v2 (`https://sdk.mercadopago.com/js/v2`) — genera token con `mp.yape({ otp, phoneNumber }).create()`
- **Backend:** `POST /v1/payments` vía SDK Node.js `mercadopago`

### Payload enviado a MP

```json
{
  "token": "<yape_token_generado>",
  "transaction_amount": 12,
  "description": "Plan Mensual",
  "installments": 1,
  "payment_method_id": "yape",
  "payer": { "email": "usuario@email.com" }
}
```

### Archivos relevantes

- Frontend: `app/checkout/CheckoutForm.tsx` — formulario OTP + teléfono, generación de token
- Backend: `app/api/checkout/route.ts` — procesamiento del pago Yape

---

## Problema actual

Todos los pagos Yape en **producción** son rechazados con `cc_rejected_high_risk`, independientemente del número de teléfono del pagador.

### Evidencia

- Con credenciales TEST + teléfonos de prueba oficiales (`111111111` / OTP `123456`) → **funciona correctamente**
- Con credenciales de producción + números Yape reales → **rechazado siempre**
- `processing_mode` en la respuesta de MP: `"aggregator"` — indica que la cuenta opera como agregador, con controles antifraude más estrictos
- `payer.email` en la respuesta de MP aparece como `null` — MP no asocia el email enviado

### x-request-id de rechazos (para soporte MP)

- `62687346-fa80-4833-9a14-b050a02e0f84`
- `990eb21a-6170-47ce-9438-f0c6d1f9eb88`

---

## Datos de la cuenta

- **Collector ID:** `1186530705`
- **Application ID:** `476635113810215`
- **Processing mode:** `aggregator`

---

## Mensaje para soporte de MP

> "Todos mis pagos Yape en producción son rechazados con `cc_rejected_high_risk`. El `processing_mode` que devuelve MP es `aggregator`. He probado con múltiples números de teléfono Yape reales y todos son rechazados. El flujo con credenciales TEST funciona correctamente. Necesito que revisen si mi cuenta (collector_id: 1186530705) tiene Yape habilitado en modo aggregator para producción. Los x-request-id de los rechazos son: `62687346-fa80-4833-9a14-b050a02e0f84` y `990eb21a-6170-47ce-9438-f0c6d1f9eb88`."

---

## Documentación oficial

- [Integración Yape - Checkout API (PE)](https://www.mercadopago.com.pe/developers/es/docs/checkout-api-payments/integration-configuration/yape)

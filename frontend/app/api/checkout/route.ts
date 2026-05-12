import { MercadoPagoConfig, Payment, PreApproval } from "mercadopago"
import { createSupabaseServerClient } from "@/lib/server"
import { createClient } from "@supabase/supabase-js"
import { NextRequest, NextResponse } from "next/server"
import { v4 as uuidv4 } from "uuid"

const mp = new MercadoPagoConfig({ accessToken: process.env.MP_ACCESS_TOKEN! })

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
)

const PLANES = {
  mensual: { monto: 12, dias: 30, label: "Plan Mensual", frecuencia: 1 },
  trimestral: { monto: 30, dias: 90, label: "Plan Trimestral", frecuencia: 3 },
} as const

type Plan = keyof typeof PLANES

function addDays(days: number) {
  return new Date(Date.now() + days * 86400000).toISOString()
}

const MP_API = "https://api.mercadopago.com"

// Cache de plan IDs en memoria (se repopula si el servidor reinicia)
const planIdCache: Record<string, string> = {}

async function getOrCreatePlanId(plan: Plan): Promise<string> {
  const envKey = plan === "mensual" ? process.env.MP_PLAN_MENSUAL_ID : process.env.MP_PLAN_TRIMESTRAL_ID
  if (envKey) return envKey
  if (planIdCache[plan]) return planIdCache[plan]

  const config = PLANES[plan]
  const backUrl = (process.env.NEXT_PUBLIC_APP_URL ?? "https://trabajape.com")
    .replace(/\/$/, "")
    .replace(/^http:\/\/localhost(:\d+)?/, "https://trabajape.com")

  const res = await fetch(`${MP_API}/preapproval_plan`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.MP_ACCESS_TOKEN}`,
    },
    body: JSON.stringify({
      reason: `${config.label} — Trabajape`,
      auto_recurring: {
        frequency: config.frecuencia,
        frequency_type: "months",
        transaction_amount: config.monto,
        currency_id: "PEN",
      },
      back_url: backUrl,
    }),
  })

  const data = await res.json()
  if (!res.ok) throw new Error(`Plan creation failed: ${JSON.stringify(data)}`)

  const id = String(data.id)
  planIdCache[plan] = id
  {/** console.log(`[checkout] Plan creado para ${plan}: ${id} — agrégalo a .env como MP_PLAN_${plan.toUpperCase()}_ID`) */ }
  return id
}

export async function POST(req: NextRequest) {
  const supabase = await createSupabaseServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 })

  const { data: existing } = await supabase
    .from("subscriptions")
    .select("id")
    .eq("user_id", user.id)
    .eq("estado", "activo")
    .maybeSingle()
  if (existing) return NextResponse.json({ redirectUrl: "/dashboard" })

  const body = await req.json()
  const plan: Plan = body.plan ?? "mensual"
  const metodo: string = body.metodo ?? "tarjeta"
  const config = PLANES[plan]

  // ── Tarjeta: suscripción recurrente con PreApproval ───────────────────────
  if (metodo === "tarjeta") {
    if (!body.token) {
      return NextResponse.json({ error: "Falta el token de tarjeta" }, { status: 400 })
    }

    let result
    try {
      const planId = await getOrCreatePlanId(plan)
      const backUrl = (process.env.NEXT_PUBLIC_APP_URL ?? "https://trabajape.com")
        .replace(/\/$/, "")
        .replace(/^http:\/\/localhost(:\d+)?/, "https://trabajape.com") + "/checkout/success"

      const preApproval = new PreApproval(mp)
      result = await preApproval.create({
        body: {
          preapproval_plan_id: planId,
          reason: `${config.label} — Trabajape`,
          external_reference: user.id,
          payer_email: user.email!,
          card_token_id: body.token,
          auto_recurring: {
            frequency: config.frecuencia,
            frequency_type: "months",
            transaction_amount: config.monto,
            currency_id: "PEN",
          },
          back_url: backUrl,
          status: "authorized",
        },
      })
    } catch (err: unknown) {
      const errObj = err && typeof err === "object" ? err : {}
      const allKeys = Object.getOwnPropertyNames(errObj)
      console.error("[checkout/tarjeta] MP error completo:", JSON.stringify(errObj, allKeys, 2))
      // @ts-ignore
      if (errObj.cause) console.error("[checkout/tarjeta] cause:", JSON.stringify(errObj.cause, null, 2))
      // @ts-ignore
      if (errObj.error) console.error("[checkout/tarjeta] error detail:", JSON.stringify(errObj.error, null, 2))
      const msg = err instanceof Error ? err.message : "Error al procesar el pago"
      await supabaseAdmin.from("payment_attempts").insert({
        user_id: user.id,
        metodo: "tarjeta",
        plan,
        monto: config.monto,
        status: "error",
        error_detail: msg,
      })
      if (msg === "local_rate_limited") {
        return NextResponse.json({ error: "rate_limited" }, { status: 429 })
      }
      return NextResponse.json({ error: msg }, { status: 500 })
    }

    if (result.status === "cancelled") {
      await supabaseAdmin.from("payment_attempts").insert({
        user_id: user.id,
        metodo: "tarjeta",
        plan,
        monto: config.monto,
        status: "rejected",
        error_detail: result.status,
      })
      return NextResponse.json({ error: "Suscripción rechazada", detail: result.status }, { status: 402 })
    }

    const now = new Date()
    await supabaseAdmin.from("subscriptions").upsert(
      {
        user_id: user.id,
        tipo: plan,
        estado: result.status === "authorized" ? "activo" : "pendiente",
        metodo_pago: "tarjeta",
        mp_subscription_id: String(result.id),
        fecha_inicio: now.toISOString(),
        fecha_expiracion: result.status === "authorized" ? addDays(config.dias) : null,
        fecha_proximo_cobro: result.status === "authorized" ? addDays(config.dias) : null,
        monto: config.monto,
        moneda: "PEN",
        updated_at: now.toISOString(),
      },
      { onConflict: "user_id" },
    )

    return NextResponse.json({ redirectUrl: "/checkout/success" })
  }

  // ── Yape: pago único con número de teléfono ────────────────────────────────
  if (metodo === "yape") {
    if (!body.token) return NextResponse.json({ error: "Falta token de Yape" }, { status: 400 })

    let result
    try {
      const payment = new Payment(mp)
      const paymentBody = {
        token: body.token,
        transaction_amount: config.monto,
        description: config.label,
        installments: 1,
        payment_method_id: "yape",
        payer: {
          email: user.email,
          phone: { number: body.phoneNumber },
        },
      }
      console.log("[checkout/yape] enviando a MP:", JSON.stringify(paymentBody))
      result = await payment.create({
        body: paymentBody,
        requestOptions: { idempotencyKey: uuidv4() },
      })
    } catch (err: unknown) {
      console.error("[checkout/yape] MP error:", JSON.stringify(err, null, 2))
      const msg = err instanceof Error ? err.message : "Error al crear pago Yape"
      await supabaseAdmin.from("payment_attempts").insert({
        user_id: user.id,
        metodo: "yape",
        plan,
        monto: config.monto,
        status: "error",
        error_detail: msg,
      })
      if (msg === "local_rate_limited") {
        return NextResponse.json({ error: "rate_limited" }, { status: 429 })
      }
      return NextResponse.json({ error: msg }, { status: 500 })
    }

    if (result.status === "rejected") {
      console.error("[checkout/yape] respuesta completa MP:", JSON.stringify(result, null, 2))
      await supabaseAdmin.from("payment_attempts").insert({
        user_id: user.id,
        metodo: "yape",
        plan,
        monto: config.monto,
        status: "rejected",
        error_detail: result.status_detail ?? result.status,
      })
      return NextResponse.json({ error: "Pago rechazado por Yape", detail: result.status_detail }, { status: 402 })
    }

    const now = new Date()
    await supabaseAdmin.from("subscriptions").upsert(
      {
        user_id: user.id,
        tipo: plan,
        estado: "activo",
        metodo_pago: "yape",
        mp_payment_id: String(result.id),
        fecha_inicio: now.toISOString(),
        fecha_expiracion: addDays(config.dias),
        fecha_proximo_cobro: addDays(config.dias),
        monto: config.monto,
        moneda: "PEN",
        updated_at: now.toISOString(),
      },
      { onConflict: "user_id" },
    )

    return NextResponse.json({ ok: true })
  }

  return NextResponse.json({ error: "Método no soportado" }, { status: 400 })
}

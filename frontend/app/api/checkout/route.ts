import { MercadoPagoConfig, Payment } from "mercadopago"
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
  mensual:    { monto: 12, dias: 30,  label: "Plan Mensual",    frecuencia: 1 },
  trimestral: { monto: 30, dias: 90,  label: "Plan Trimestral", frecuencia: 3 },
} as const

type Plan = keyof typeof PLANES

function addDays(days: number) {
  return new Date(Date.now() + days * 86400000).toISOString()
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

  // ── Tarjeta: crear suscripción con PreApproval ─────────────────────────────
  if (metodo === "tarjeta") {
    const { token, issuer_id, payment_method_id, installments, payer } = body

    if (!token) {
      return NextResponse.json({ error: "Falta el token de tarjeta" }, { status: 400 })
    }

    let result
    try {
      const payment = new Payment(mp)
      result = await payment.create({
        body: {
          token,
          transaction_amount: config.monto,
          description: `${config.label} — Trabajape`,
          installments: installments ?? 1,
          payment_method_id,
          issuer_id,
          payer,
        },
        requestOptions: { idempotencyKey: uuidv4() },
      })
    } catch (err: unknown) {
      console.error("[checkout/tarjeta] MP error:", JSON.stringify(err, null, 2))
      const msg = err instanceof Error ? err.message : "Error al procesar el pago"
      return NextResponse.json({ error: msg }, { status: 500 })
    }

    if (result.status === "rejected") {
      return NextResponse.json({ error: "Pago rechazado", detail: result.status_detail }, { status: 402 })
    }

    const now = new Date()
    await supabaseAdmin.from("subscriptions").upsert(
      {
        user_id: user.id,
        tipo: plan,
        estado: result.status === "approved" ? "activo" : "pendiente",
        metodo_pago: "tarjeta",
        mp_payment_id: String(result.id),
        fecha_inicio: now.toISOString(),
        fecha_expiracion: result.status === "approved" ? addDays(config.dias) : null,
        fecha_proximo_cobro: result.status === "approved" ? addDays(config.dias) : null,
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
      result = await payment.create({
        body: {
          token: body.token,
          transaction_amount: config.monto,
          description: `${config.label} — Trabajape`,
          installments: 1,
          payment_method_id: "yape",
          payer: { email: user.email },
        },
        requestOptions: { idempotencyKey: uuidv4() },
      })
    } catch (err: unknown) {
      console.error("[checkout/yape] MP error:", JSON.stringify(err, null, 2))
      const msg = err instanceof Error ? err.message : "Error al crear pago Yape"
      return NextResponse.json({ error: msg }, { status: 500 })
    }

    if (result.status === "rejected") {
      return NextResponse.json({ error: "Pago rechazado por Yape", detail: result.status_detail }, { status: 402 })
    }

    // Yape solo retorna approved o rejected — si llegamos aquí es aprobado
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

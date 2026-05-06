import { MercadoPagoConfig, Payment, PreApproval } from "mercadopago"
import { createClient } from "@supabase/supabase-js"
import { NextRequest, NextResponse } from "next/server"
import crypto from "crypto"

const mp = new MercadoPagoConfig({ accessToken: process.env.MP_ACCESS_TOKEN! })

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
)

const DIAS_POR_PLAN: Record<string, number> = {
  mensual: 30,
  trimestral: 90,
}

function verifySignature(req: NextRequest, rawBody: string): boolean {
  const secret = process.env.MP_WEBHOOK_SECRET
  if (!secret) return true

  const xSignature = req.headers.get("x-signature")
  const xRequestId = req.headers.get("x-request-id")
  if (!xSignature || !xRequestId) return false

  const ts = xSignature.split(",").find((p) => p.startsWith("ts="))?.split("=")[1]
  const v1 = xSignature.split(",").find((p) => p.startsWith("v1="))?.split("=")[1]
  if (!ts || !v1) return false

  const manifest = `id:${xRequestId};request-id:${xRequestId};ts:${ts};`
  const hmac = crypto.createHmac("sha256", secret).update(manifest).digest("hex")
  return hmac === v1
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 24 * 60 * 60 * 1000)
}

export async function POST(req: NextRequest) {
  const rawBody = await req.text()

  if (!verifySignature(req, rawBody)) {
    return NextResponse.json({ error: "Firma inválida" }, { status: 401 })
  }

  const body = JSON.parse(rawBody)
  const { type, data } = body

  // Checkout Pro — Yape/Plin (pago único por período)
  if (type === "payment") {
    const payment = new Payment(mp)
    const paymentData = await payment.get({ id: data.id })

    if (paymentData.status === "approved") {
      const userId = paymentData.metadata?.user_id as string
      const plan = (paymentData.metadata?.plan as string) ?? "mensual"
      const dias = DIAS_POR_PLAN[plan] ?? 30
      const now = new Date()
      const expiracion = addDays(now, dias)

      await supabaseAdmin
        .from("subscriptions")
        .update({
          estado: "activo",
          mp_payment_id: String(paymentData.id),
          fecha_inicio: now.toISOString(),
          fecha_expiracion: expiracion.toISOString(),
          fecha_proximo_cobro: expiracion.toISOString(),
          updated_at: now.toISOString(),
        })
        .eq("user_id", userId)
    }
  }

  // MP Suscripciones — tarjeta (autorización y cambios de estado)
  if (type === "preapproval") {
    const preapproval = new PreApproval(mp)
    const subData = await preapproval.get({ id: data.id })

    const { data: sub } = await supabaseAdmin
      .from("subscriptions")
      .select("user_id, tipo")
      .eq("mp_subscription_id", data.id)
      .maybeSingle()

    if (!sub) return NextResponse.json({ ok: true })

    const now = new Date()

    if (subData.status === "authorized") {
      const dias = DIAS_POR_PLAN[sub.tipo] ?? 30
      const expiracion = addDays(now, dias)

      await supabaseAdmin
        .from("subscriptions")
        .update({
          estado: "activo",
          fecha_inicio: now.toISOString(),
          fecha_expiracion: expiracion.toISOString(),
          fecha_proximo_cobro: expiracion.toISOString(),
          updated_at: now.toISOString(),
        })
        .eq("mp_subscription_id", data.id)
    }

    if (subData.status === "cancelled" || subData.status === "paused") {
      await supabaseAdmin
        .from("subscriptions")
        .update({
          estado: subData.status === "cancelled" ? "cancelado" : "suspendido",
          updated_at: now.toISOString(),
        })
        .eq("mp_subscription_id", data.id)
    }
  }

  // Cobro automático mensual/trimestral de tarjeta
  if (type === "subscription_authorized_payment") {
    const payment = new Payment(mp)
    const paymentData = await payment.get({ id: data.id })

    if (paymentData.status === "approved") {
      // Buscar suscripción por mp_subscription_id desde el metadata del pago
      const preapprovalId = (paymentData as unknown as Record<string, unknown>).preapproval_id as string | undefined
      if (!preapprovalId) return NextResponse.json({ ok: true })

      const { data: sub } = await supabaseAdmin
        .from("subscriptions")
        .select("tipo, fecha_expiracion")
        .eq("mp_subscription_id", preapprovalId)
        .maybeSingle()

      if (sub) {
        const now = new Date()
        const dias = DIAS_POR_PLAN[sub.tipo] ?? 30
        // Extender desde la expiración actual (no desde hoy, para no perder días)
        const base = sub.fecha_expiracion ? new Date(sub.fecha_expiracion) : now
        const nuevaExpiracion = addDays(base < now ? now : base, dias)

        await supabaseAdmin
          .from("subscriptions")
          .update({
            estado: "activo",
            fecha_expiracion: nuevaExpiracion.toISOString(),
            fecha_proximo_cobro: nuevaExpiracion.toISOString(),
            mp_payment_id: String(paymentData.id),
            updated_at: now.toISOString(),
          })
          .eq("mp_subscription_id", preapprovalId)
      }
    }
  }

  return NextResponse.json({ ok: true })
}

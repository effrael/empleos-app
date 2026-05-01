import { MercadoPagoConfig, PreApproval } from "mercadopago"
import { createSupabaseServerClient } from "@/lib/server"
import { createClient } from "@supabase/supabase-js"
import { NextResponse } from "next/server"

const mp = new MercadoPagoConfig({ accessToken: process.env.MP_ACCESS_TOKEN! })

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
)

export async function POST() {
  const supabase = await createSupabaseServerClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 })
  }

  const { data: sub } = await supabase
    .from("subscriptions")
    .select("id, mp_subscription_id, metodo_pago")
    .eq("user_id", user.id)
    .eq("estado", "activo")
    .maybeSingle()

  if (!sub) {
    return NextResponse.json({ error: "No hay suscripción activa" }, { status: 404 })
  }

  // Cancelar en MP si es tarjeta (detiene el auto-cobro)
  if (sub.metodo_pago === "tarjeta" && sub.mp_subscription_id) {
    const preapproval = new PreApproval(mp)
    await preapproval.update({
      id: sub.mp_subscription_id,
      body: { status: "cancelled" },
    })
  }

  // Marcar como cancelado pero la fecha_expiracion se mantiene
  // El acceso continúa hasta que venza el período pagado
  await supabaseAdmin
    .from("subscriptions")
    .update({
      estado: "cancelado",
      updated_at: new Date().toISOString(),
    })
    .eq("id", sub.id)

  return NextResponse.json({ ok: true })
}

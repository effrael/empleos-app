import { createSupabaseServerClient } from "@/lib/server"
import { NextRequest, NextResponse } from "next/server"

export async function POST(req: NextRequest) {
  const supabase = await createSupabaseServerClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 })
  }

  // Si ya tiene suscripción activa, redirigir directo sin insertar duplicado
  const { data: existing } = await supabase
    .from("subscriptions")
    .select("id")
    .eq("user_id", user.id)
    .eq("estado", "activo")
    .maybeSingle()

  if (existing) {
    return NextResponse.json({ redirectUrl: "/dashboard" })
  }

  const body = await req.json()
  const tipo_plan = body?.tipo_plan ?? "pago_unico"

  // TODO: Integrar Mercado Pago Checkout Pro
  // Aquí se creará la preference de MP y se retornará su init_point (URL de pago).
  // Por ahora se activa la suscripción directamente para pruebas de flujo.

  const { error } = await supabase.from("subscriptions").insert({
    user_id: user.id,
    tipo: tipo_plan,
    estado: "activo",
    fecha_inicio: new Date().toISOString(),
    fecha_expiracion: null,
    monto: 29.0,
    moneda: "PEN",
  })

  if (error) {
    return NextResponse.json(
      { error: "Error al crear la suscripción" },
      { status: 500 }
    )
  }

  return NextResponse.json({ redirectUrl: "/dashboard" })
}

import { createServerClient } from "@supabase/ssr"
import { NextRequest, NextResponse } from "next/server"

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookiesToSet) => {
          cookiesToSet.forEach(({ name, value, options }) => {
            request.cookies.set(name, value)
            response.cookies.set(name, value, options)
          })
        },
      },
    }
  )

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  const isAuthenticated = !!user && !error
  const path = request.nextUrl.pathname

  // Las rutas de API no necesitan lógica de redirección
  if (path.startsWith("/api/")) {
    return response
  }

  const isPublic = path === "/" || path.startsWith("/auth/")
  const isDashboard = path.startsWith("/dashboard")
  const isCheckout = path.startsWith("/checkout")
  const isForm = path === "/form"

  // Unauthenticated: solo puede acceder a rutas publicas
  if (!isAuthenticated && !isPublic) {
    return NextResponse.redirect(new URL("/", request.url))
  }

  if (isAuthenticated) {
    // Consulta en paralelo para minimizar latencia
    const [{ data: onboarding }, { data: subscription }] = await Promise.all([
      supabase
        .from("user_onboarding")
        .select("id")
        .eq("user_id", user.id)
        .maybeSingle(),
      supabase
        .from("subscriptions")
        .select("estado")
        .eq("user_id", user.id)
        .eq("estado", "activo")
        .maybeSingle(),
    ])

    const hasCompletedForm = !!onboarding
    const hasActiveSubscription = !!subscription

    // Raiz "/" → redirige segun estado del usuario
    if (path === "/") {
      if (hasActiveSubscription) {
        return NextResponse.redirect(new URL("/dashboard", request.url))
      }
      if (hasCompletedForm) {
        return NextResponse.redirect(new URL("/checkout", request.url))
      }
      return NextResponse.redirect(new URL("/form", request.url))
    }

    // /dashboard → requiere form completado + suscripcion activa
    if (isDashboard) {
      if (!hasCompletedForm) {
        return NextResponse.redirect(new URL("/form", request.url))
      }
      if (!hasActiveSubscription) {
        return NextResponse.redirect(new URL("/checkout", request.url))
      }
    }

    // /checkout → requiere form completado; si ya pago, va al dashboard
    if (isCheckout) {
      if (!hasCompletedForm) {
        return NextResponse.redirect(new URL("/form", request.url))
      }
      if (hasActiveSubscription) {
        return NextResponse.redirect(new URL("/dashboard", request.url))
      }
    }

    // /form → si ya tiene suscripcion activa, no necesita volver al form
    if (isForm && hasActiveSubscription) {
      return NextResponse.redirect(new URL("/dashboard", request.url))
    }
  }

  return response
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|webp)).*)",
  ],
}


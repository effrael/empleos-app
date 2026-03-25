// proxy.ts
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

    const { data: { user }, error } = await supabase.auth.getUser()
    const isAuthenticated = !!user && !error
    const path = request.nextUrl.pathname

    // rutas que siempre son accesibles
    const isPublic = path === "/" || path.startsWith("/auth/")

    // si está autenticado y va a "/" → redirige al dashboard
    if (isAuthenticated && path === "/") {
        return NextResponse.redirect(new URL("/dashboard", request.url))
    }

    // si no está autenticado y va a una ruta protegida → redirige a "/"
    if (!isAuthenticated && !isPublic) {
        return NextResponse.redirect(new URL("/", request.url))
    }

    return response
}

export const config = {
    matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg)).*)"],
}
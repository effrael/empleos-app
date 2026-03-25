// app/auth/callback/route.ts
import { createSupabaseServerClient } from "@/lib/server"
import { NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest) {
    const { searchParams, origin } = new URL(request.url)
    const code = searchParams.get("code")
    const redirectTo = searchParams.get("redirectTo") ?? "/dashboard"

    console.log("callback code:", code)
    console.log("callback origin:", origin)

    if (!code) {
        return NextResponse.redirect(new URL("/login?error=invalid_code", origin))
    }

    const supabase = await createSupabaseServerClient()
    const { data, error } = await supabase.auth.exchangeCodeForSession(code)

    console.log("exchange error:", error)
    console.log("exchange data:", data?.user?.email)

    if (error) {
        return NextResponse.redirect(new URL("/login?error=auth_failed", origin))
    }

    const safeRedirect = redirectTo.startsWith("/") ? redirectTo : "/dashboard"
    return NextResponse.redirect(new URL(safeRedirect, origin))
}
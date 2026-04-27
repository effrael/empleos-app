"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Loader2Icon } from "lucide-react"

export function CheckoutButton() {
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const handleCheckout = async () => {
    setLoading(true)
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tipo_plan: "pago_unico" }),
      })

      if (!res.ok) throw new Error("Error al procesar el pago")

      const { redirectUrl } = await res.json()
      // refresh() invalida el cache del router para que el middleware
      // re-evalúe el estado de suscripción antes de navegar
      router.refresh()
      router.push(redirectUrl)
    } catch {
      setLoading(false)
    }
  }

  return (
    <Button
      className="w-full"
      size="lg"
      onClick={handleCheckout}
      disabled={loading}
    >
      {loading ? (
        <>
          <Loader2Icon className="w-4 h-4 mr-2 animate-spin" />
          Procesando...
        </>
      ) : (
        "Pagar con Mercado Pago"
      )}
    </Button>
  )
}

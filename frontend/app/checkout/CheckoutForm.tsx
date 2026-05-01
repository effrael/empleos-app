"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { initMercadoPago, CardPayment } from "@mercadopago/sdk-react"
import Script from "next/script"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Loader2Icon, CreditCardIcon, SmartphoneIcon, CheckIcon, ArrowLeftIcon } from "lucide-react"
import { cn } from "@/lib/utils"

const PLANES = [
  {
    id: "mensual" as const,
    label: "Mensual",
    precio: 12,
    descripcion: "Renueva cada mes automáticamente",
    badge: null,
    frecuencia: "mes",
  },
  {
    id: "trimestral" as const,
    label: "3 meses",
    precio: 30,
    descripcion: "Equivale a S/. 10/mes",
    badge: "Ahorra 17%",
    frecuencia: "3 meses",
  },
]

type PlanId = "mensual" | "trimestral"
type Metodo = "tarjeta" | "yape"
type Vista = "selector" | "tarjeta" | "yape"

export function CheckoutForm() {
  const [plan, setPlan] = useState<PlanId>("mensual")
  const [vista, setVista] = useState<Vista>("selector")
  const [loading, setLoading] = useState(false)
  const [yapiError, setYapeError] = useState("")
  const [phoneNumber, setPhoneNumber] = useState("")
  const [otp, setOtp] = useState("")
  const [mpReady, setMpReady] = useState(false)
  const router = useRouter()

  useEffect(() => {
    if (vista === "tarjeta") {
      initMercadoPago(process.env.NEXT_PUBLIC_MP_PUBLIC_KEY!, { locale: "es-PE" })
    }
  }, [vista])

  const planConfig = PLANES.find((p) => p.id === plan)!

  // ── Yape ──────────────────────────────────────────────────────────────────
  const handleYape = async () => {
    if (!phoneNumber || phoneNumber.length < 9) {
      setYapeError("Ingresa un número válido de 9 dígitos")
      return
    }
    if (!otp || otp.length < 6) {
      setYapeError("Ingresa el código OTP de 6 dígitos")
      return
    }
    setLoading(true)
    setYapeError("")
    try {
      // Generar token Yape con el SDK JS cargado via Script
      const win = window as unknown as Record<string, unknown>
      const MercadoPago = win.MercadoPago as new (key: string) => {
        yape: (opts: { otp: string; phoneNumber: string }) => { create: () => Promise<{ id: string }> }
      }
      const mpInstance = new MercadoPago(process.env.NEXT_PUBLIC_MP_PUBLIC_KEY!)
      const yapeInstance = mpInstance.yape({ otp, phoneNumber })
      const yapeToken = await yapeInstance.create()

      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan, metodo: "yape", token: yapeToken.id }),
      })
      const data = await res.json()
      if (res.status === 402) {
        setYapeError("Pago rechazado por Yape. Verifica tu saldo e intenta de nuevo.")
        setLoading(false)
        return
      }
      if (!res.ok) throw new Error()
      router.refresh()
      router.push("/checkout/success")
    } catch {
      setYapeError("Error al procesar. Verifica el código e intenta de nuevo.")
      setLoading(false)
    }
  }

  // ── CardForm callbacks ─────────────────────────────────────────────────────
  const onSubmitCard = async (formData: Record<string, unknown>) => {
    console.log("[CardPayment] formData recibido:", JSON.stringify(formData, null, 2))
    setLoading(true)
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan, metodo: "tarjeta", ...formData }),
      })
      if (!res.ok) throw new Error()
      const { redirectUrl } = await res.json()
      router.refresh()
      router.push(redirectUrl)
    } catch {
      setLoading(false)
    }
  }

  // ── Vista: selector de plan y método ──────────────────────────────────────
  if (vista === "selector") {
    return (
      <div className="space-y-5">
        {/* Selector de plan */}
        <div className="grid grid-cols-2 gap-3">
          {PLANES.map((p) => (
            <button
              key={p.id}
              onClick={() => setPlan(p.id)}
              className={cn(
                "relative rounded-xl border p-4 text-left transition-all",
                plan === p.id
                  ? "border-primary bg-primary/5 ring-1 ring-primary"
                  : "border-border hover:border-primary/40",
              )}
            >
              {p.badge && (
                <span className="absolute -top-2.5 right-3 text-[10px] bg-primary text-primary-foreground font-semibold px-2 py-0.5 rounded-full">
                  {p.badge}
                </span>
              )}
              <div className="flex items-start justify-between gap-1">
                <div>
                  <p className="text-sm font-semibold">{p.label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{p.descripcion}</p>
                </div>
                {plan === p.id && (
                  <CheckIcon className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                )}
              </div>
              <p className="text-xl font-bold mt-2">S/. {p.precio}</p>
            </button>
          ))}
        </div>

        {/* Botones de método */}
        <div className="space-y-2.5">
          <Button className="w-full" size="lg" onClick={() => setVista("tarjeta")}>
            <CreditCardIcon className="w-4 h-4 mr-2" />
            Pagar con tarjeta
          </Button>
          <Button variant="outline" className="w-full" size="lg" onClick={() => setVista("yape")}>
            <SmartphoneIcon className="w-4 h-4 mr-2" />
            Pagar con Yape
          </Button>
        </div>

        <p className="text-center text-xs text-muted-foreground">
          Tarjeta: se cobra automáticamente cada {planConfig.frecuencia} · Yape: renovación manual
        </p>
      </div>
    )
  }

  // ── Vista: Yape ────────────────────────────────────────────────────────────
  if (vista === "yape") {
    return (
      <div className="space-y-4">
        <Script
          src="https://sdk.mercadopago.com/js/v2"
          onReady={() => setMpReady(true)}
        />
        <button
          onClick={() => setVista("selector")}
          className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeftIcon className="w-3.5 h-3.5" />
          Volver
        </button>

        <div className="bg-muted/50 rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground">Plan {planConfig.label}</p>
            <p className="text-lg font-bold">S/. {planConfig.precio}</p>
          </div>
          <SmartphoneIcon className="w-6 h-6 text-muted-foreground" />
        </div>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="phone">Número de Yape (9 dígitos)</Label>
            <Input
              id="phone"
              type="tel"
              maxLength={9}
              placeholder="999 999 999"
              value={phoneNumber}
              onChange={(e) => {
                setPhoneNumber(e.target.value.replace(/\D/g, ""))
                setYapeError("")
              }}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="otp">Código OTP de Yape</Label>
            <Input
              id="otp"
              type="text"
              maxLength={6}
              placeholder="123456"
              value={otp}
              onChange={(e) => {
                setOtp(e.target.value.replace(/\D/g, ""))
                setYapeError("")
              }}
            />
            <p className="text-xs text-muted-foreground">
              Abre tu app de Yape → Servicios → ingresa el código que aparece.
            </p>
          </div>
          {yapiError && <p className="text-xs text-destructive">{yapiError}</p>}
        </div>

        <Button className="w-full" size="lg" onClick={handleYape} disabled={loading || !mpReady}>
          {loading ? <Loader2Icon className="w-4 h-4 mr-2 animate-spin" /> : null}
          {loading ? "Procesando..." : !mpReady ? "Cargando..." : "Confirmar pago con Yape"}
        </Button>
      </div>
    )
  }

  // ── Vista: Tarjeta (CardForm) ──────────────────────────────────────────────
  return (
    <div className="space-y-4">
      <button
        onClick={() => setVista("selector")}
        className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeftIcon className="w-3.5 h-3.5" />
        Volver
      </button>

      <div className="bg-muted/50 rounded-xl p-4 flex items-center justify-between">
        <div>
          <p className="text-xs text-muted-foreground">Plan {planConfig.label} · Auto-renovación</p>
          <p className="text-lg font-bold">S/. {planConfig.precio} / {planConfig.frecuencia}</p>
        </div>
        <CreditCardIcon className="w-6 h-6 text-muted-foreground" />
      </div>

      {loading && (
        <div className="flex items-center justify-center py-8 gap-2 text-muted-foreground text-sm">
          <Loader2Icon className="w-4 h-4 animate-spin" />
          Procesando pago...
        </div>
      )}

      <div className={loading ? "hidden" : ""}>
        <CardPayment
          initialization={{ amount: planConfig.precio }}
          customization={{
            paymentMethods: { minInstallments: 1, maxInstallments: 1 },
            visual: { style: { theme: "default" } },
          }}
          onSubmit={onSubmitCard}
          onError={(err) => console.error("[CardPayment error]", err)}
        />
      </div>

      <p className="text-center text-xs text-muted-foreground">
        Tu tarjeta se cobrará automáticamente cada {planConfig.frecuencia}. Puedes cancelar cuando quieras.
      </p>
    </div>
  )
}

"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { initMercadoPago, CardPayment } from "@mercadopago/sdk-react";
import Script from "next/script";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Loader2Icon,
  CreditCardIcon,
  SmartphoneIcon,
  CheckIcon,
  ChevronDownIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";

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
    descripcion: "Paga 3 meses S/ 10.00 c/u",
    badge: "Ahorra 17%",
    frecuencia: "3 meses",
  },
];

type PlanId = "mensual" | "trimestral";
type Metodo = "tarjeta" | "yape";

export function CheckoutForm({
  email = "",
  dni = "",
}: {
  email?: string;
  dni?: string;
}) {
  const [plan, setPlan] = useState<PlanId>("trimestral");
  const [metodo, setMetodo] = useState<Metodo>("tarjeta");
  const [loading, setLoading] = useState(false);
  const [yapeError, setYapeError] = useState("");
  const [cardError, setCardError] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [otp, setOtp] = useState("");
  const [mpReady, setMpReady] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (metodo === "tarjeta") {
      initMercadoPago(process.env.NEXT_PUBLIC_MP_PUBLIC_KEY!, {
        locale: "es-PE",
      });
    }
  }, [metodo]);

  const planConfig = PLANES.find((p) => p.id === plan)!;

  // ── Yape ──────────────────────────────────────────────────────────────────
  const handleYape = async () => {
    if (!phoneNumber || phoneNumber.length < 9) {
      setYapeError("Ingresa un número válido de 9 dígitos");
      return;
    }

    if (!otp || otp.length < 6) {
      setYapeError("Ingresa el código OTP de 6 dígitos");
      return;
    }
    setLoading(true);
    setYapeError("");
    try {
      const win = window as unknown as Record<string, unknown>;
      const MercadoPago = win.MercadoPago as new (key: string) => {
        yape: (opts: { otp: string; phoneNumber: string }) => {
          create: () => Promise<{ id: string }>;
        };
      };
      const mpInstance = new MercadoPago(
        process.env.NEXT_PUBLIC_MP_PUBLIC_KEY!,
      );
      const yapeInstance = mpInstance.yape({ otp, phoneNumber });
      const yapeToken = await yapeInstance.create();
      console.log("[Yape] token generado:", yapeToken);
      console.log("[Yape] payload enviado:", {
        plan,
        metodo: "yape",
        token: yapeToken.id,
        phoneNumber,
      });

      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plan,
          metodo: "yape",
          token: yapeToken.id,
          phoneNumber,
        }),
      });
      if (res.status === 429) {
        setYapeError(
          "Demasiados intentos. Espera unos segundos e intenta de nuevo.",
        );
        setLoading(false);
        return;
      }
      if (res.status === 402) {
        setYapeError(
          "Pago rechazado por Yape. Verifica tu saldo e intenta de nuevo.",
        );
        setLoading(false);
        return;
      }
      if (!res.ok) throw new Error();
      router.refresh();
      router.push("/checkout/success");
    } catch {
      setYapeError("Error al procesar. Verifica el código e intenta de nuevo.");
      setLoading(false);
    }
  };

  // ── Tarjeta ────────────────────────────────────────────────────────────────
  const onSubmitCard = async (formData: unknown) => {
    console.log(
      "[CardPayment] formData recibido:",
      JSON.stringify(formData, null, 2),
    );
    setLoading(true);
    setCardError("");
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plan,
          metodo: "tarjeta",
          ...(formData as Record<string, unknown>),
        }),
      });
      if (res.status === 402) {
        setCardError(
          "Tu tarjeta fue rechazada. Verifica los datos o intenta con otra tarjeta.",
        );
        setLoading(false);
        return;
      }
      if (res.status === 429) {
        setCardError(
          "Demasiados intentos. Espera unos segundos e intenta de nuevo.",
        );
        setLoading(false);
        return;
      }
      if (!res.ok) {
        setCardError("Ocurrió un error al procesar el pago. Intenta de nuevo.");
        setLoading(false);
        return;
      }
      const { redirectUrl } = await res.json();
      router.refresh();
      router.push(redirectUrl);
    } catch {
      setCardError("Ocurrió un error inesperado. Intenta de nuevo.");
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Plan */}
      <div>
        <p className="text-xl font-semibold mb-3">1. Elige tu plan</p>
        <div className="grid grid-cols-2 gap-3">
          {PLANES.map((p) => (
            <div
              key={p.id}
              onClick={() => setPlan(p.id)}
              className={cn(
                "cursor-pointer relative rounded-xl border p-4 text-left transition-all",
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
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {p.descripcion}
                  </p>
                </div>
                {plan === p.id && (
                  <CheckIcon className="w-5 h-5 bg-green-600 text-white rounded-full p-1 shrink-0 mt-0.5" />
                )}
              </div>
              <p className="text-xl font-bold mt-2">S/. {p.precio}.00</p>
              <Button
                className="w-full mt-2 h-10 cursor-pointer"
                variant={`${plan === p.id ? "destructive" : "default"}`}
              >
                {plan === p.id ? "Seleccionado" : "Seleccionar"}
              </Button>
            </div>
          ))}
        </div>
      </div>

      {/* 2. Método de pago */}
      <div>
        <p className="text-xl font-semibold mb-3">2. Método de pago</p>
        <div className="grid grid-cols-2 gap-4">
          {/* className={cn(
              "flex items-center justify-center gap-2 rounded-xl border-2 px-4 py-3 text-sm font-medium transition-all",
              metodo === "tarjeta"
                ? "border-2 border-[#0a1ca5] bg-[#0a1ca5]/5 text-[#0a1ca5]"
                : "border-border text-muted-foreground hover:border-[#0a1ca5]/40",
            )} */}
          <button
            onClick={() => setMetodo("tarjeta")}
            className={cn(
              "flex items-center   text-white justify-center gap-2 rounded-xl border-2 px-4 py-3 text-sm font-medium transition-all",
              metodo === "tarjeta"
                ? "border-2 border-[#0a1ca5] bg-[#0a1ca5] "
                : "border-border text-muted-foreground hover:border-[#0a1ca5]/40",
            )}
          >
            <CreditCardIcon className="w-4 h-4" />
            Tarjeta
            {metodo === "tarjeta" && (
              <ChevronDownIcon className="w-3.5 h-3.5 ml-auto" />
            )}
          </button>
          {/* Yape via WhatsApp (temporal hasta habilitar Yape en MP) */}
          <a
            href="https://wa.link/en5ejp"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 rounded-xl border-2 px-4 py-3 text-sm font-medium transition-all border-[#6C2D8A] text-[#6C2D8A] hover:bg-[#6C2D8A] hover:text-white"
          >
            <img
              src="https://www.yape.com.pe/images/logo-yape_positive.png"
              alt="Logo yape"
              className="w-[20px]"
            />
            Yape
          </a>
          {/* Yape nativo MP — oculto hasta habilitar en cuenta de producción
          <a
            onClick={() => setMetodo("yape")}
            className={cn(
              "flex items-center justify-center gap-2 rounded-xl border-2 px-4 py-3 text-sm font-medium transition-all",
              metodo === "yape"
                ? "border-2 border-[#6C2D8A] bg-[#6C2D8A]  text-white"
                : "border-border text-muted-foreground hover:border-[#6C2D8A]/40",
            )}
          >
            <SmartphoneIcon className="w-4 h-4" />
            Yape
            {metodo === "yape" && (
              <ChevronDownIcon className="w-3.5 h-3.5 ml-auto" />
            )}
          </a>
          */}
        </div>

        {/* Formulario de tarjeta */}
        {metodo === "tarjeta" && (
          <div className="rounded-2xl mt-3 border-2  border-[#0a1ca5] pt-4 md:p-2">
            {loading && (
              <div className="flex items-center justify-center py-8 gap-2 text-muted-foreground text-sm">
                <Loader2Icon className="w-4 h-4 animate-spin" />
                Procesando pago...
              </div>
            )}
            <div className={`${loading ? "hidden" : "w-full"} mt-3`}>
              <CardPayment
                initialization={{
                  amount: planConfig.precio,
                  payer: {
                    email,
                    ...(dni &&
                      dni.length === 8 && {
                        identification: { type: "DNI", number: dni },
                      }),
                  },
                }}
                customization={{
                  paymentMethods: { minInstallments: 1, maxInstallments: 1 },
                  visual: {
                    style: { theme: "default" },
                    hideFormTitle: true,
                    // @ts-ignore — propiedad no tipada en el SDK pero soportada
                    payerInfoEditable: false,
                  },
                }}
                onSubmit={onSubmitCard}
                onError={(err) => console.error("[CardPayment error]", err)}
              />
            </div>
            {cardError && (
              <p className="text-xs text-center bg-primary rounded-lg text-white py-2 px-4 mx-4">
                {cardError}
              </p>
            )}
            <div className=" rounded-xl p-4 flex justify-center gap-2 ">
              <p className="font-semibold">Powered by</p>
              <img
                src="https://vectorseek.com/wp-content/uploads/2023/09/MercadoPago-Logo-Vector.svg-.png"
                alt=""
                className="w-[80px] h-auto"
              />
            </div>
          </div>
        )}

        {/*metodo === "yape" && (
          <div className="space-y-3 rounded-2xl border-2 border-[#6C2D8A] p-4 md:p-6">
            <Script
              src="https://sdk.mercadopago.com/js/v2"
              onReady={() => setMpReady(true)}
            />
            <p className="text-base font-semibold mb-4">Pagar con Yape</p>
            <div className="space-y-1.5">
              <Label htmlFor="phone">Celular</Label>
              <Input
                id="phone"
                type="tel"
                maxLength={9}
                placeholder="Ingresa tu celular Yape"
                value={phoneNumber}
                className="focus-visible:border-[#6C2D8A] focus-visible:ring-[#6C2D8A]/20"
                onChange={(e) => {
                  setPhoneNumber(e.target.value.replace(/\D/g, ""));
                  setYapeError("");
                }}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="otp">Código de Aprobación</Label>
              <Input
                id="otp"
                type="text"
                maxLength={6}
                placeholder="Pega tu código de aprobación"
                value={otp}
                className="focus-visible:border-[#6C2D8A] focus-visible:ring-[#6C2D8A]/20"
                onChange={(e) => {
                  setOtp(e.target.value.replace(/\D/g, ""));
                  setYapeError("");
                }}
              />
            </div>
            {yapeError && (
              <p className="text-xs text-destructive">{yapeError}</p>
            )}
            <Button
              className={`w-full bg-[#6C2D8A] hover:bg-[#571f72] text-white !py-3 h-12 ${!loading ? "cursor-pointer" : ""}`}
              onClick={handleYape}
              disabled={loading || !mpReady}
            >
              {loading ? (
                <Loader2Icon className="w-4 h-4 mr-2 animate-spin" />
              ) : null}
              {loading
                ? "Procesando..."
                : !mpReady
                  ? "Cargando..."
                  : "Confirmar pago con Yape"}
            </Button>
            <Card className="p-4">
              <p className="text-md font-semibold mb-2">
                Instrucciones para realizar el pago
              </p>
              <ul className="list-decimal list-inside space-y-1">
                <li>
                  Ingresa tu <strong>número de celular</strong> a asociado a tu
                  cuenta de <strong>Yape</strong>
                </li>
                <li>
                  Abre la app Yape. En el menú, haz clic en
                  <strong>"Aprobar compras"</strong>, luego copia el
                  <strong>"Código de aprobación"</strong> que aparece, este será
                  válido por algunos minutos
                </li>
                <li>Pega el código de aprobación en esta panatalla</li>
                <li>
                  Haz clic en <strong>"Confirmar pago con Yape"</strong> ¡listo!
                </li>
              </ul>
            </Card>
          </div>
        )*/}
      </div>
    </div>
  );
}

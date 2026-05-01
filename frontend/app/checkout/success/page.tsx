import Link from "next/link"
import { Button } from "@/components/ui/button"
import { CheckCircle2Icon } from "lucide-react"

export default function CheckoutSuccessPage() {
  return (
    <div className="flex items-center justify-center min-h-[60vh] px-4">
      <div className="text-center space-y-4 max-w-sm">
        <div className="flex justify-center">
          <CheckCircle2Icon className="w-16 h-16 text-green-500" />
        </div>
        <h1 className="text-2xl font-bold">¡Pago exitoso!</h1>
        <p className="text-sm text-muted-foreground">
          Tu suscripción está activa. Ya puedes ver todas las convocatorias
          que coinciden con tu perfil.
        </p>
        <Button asChild className="w-full">
          <Link href="/dashboard">Ver mis empleos</Link>
        </Button>
      </div>
    </div>
  )
}

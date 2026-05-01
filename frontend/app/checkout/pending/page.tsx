import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ClockIcon } from "lucide-react"

export default function CheckoutPendingPage() {
  return (
    <div className="flex items-center justify-center min-h-[60vh] px-4">
      <div className="text-center space-y-4 max-w-sm">
        <div className="flex justify-center">
          <ClockIcon className="w-16 h-16 text-yellow-500" />
        </div>
        <h1 className="text-2xl font-bold">Pago en proceso</h1>
        <p className="text-sm text-muted-foreground">
          Tu pago está siendo verificado. Esto puede tomar unos minutos.
          Te notificaremos por email cuando se confirme.
        </p>
        <Button asChild variant="outline" className="w-full">
          <Link href="/dashboard">Ir al dashboard</Link>
        </Button>
      </div>
    </div>
  )
}

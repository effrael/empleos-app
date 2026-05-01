import Link from "next/link"
import { Button } from "@/components/ui/button"
import { XCircleIcon } from "lucide-react"

export default function CheckoutFailurePage() {
  return (
    <div className="flex items-center justify-center min-h-[60vh] px-4">
      <div className="text-center space-y-4 max-w-sm">
        <div className="flex justify-center">
          <XCircleIcon className="w-16 h-16 text-red-500" />
        </div>
        <h1 className="text-2xl font-bold">Pago no completado</h1>
        <p className="text-sm text-muted-foreground">
          Hubo un problema al procesar tu pago. No se realizó ningún cargo.
          Puedes intentarlo de nuevo.
        </p>
        <Button asChild className="w-full">
          <Link href="/checkout">Intentar de nuevo</Link>
        </Button>
      </div>
    </div>
  )
}

import { getJobs } from "@/lib/data"
import { CheckoutForm } from "./CheckoutForm"
import { Card } from "@/components/ui/card"
import {
  LockIcon,
  CalendarIcon,
  DollarSignIcon,
} from "lucide-react"

const FEATURES = [
  "Convocatorias actualizadas diariamente",
  "Filtradas según tu perfil y experiencia",
  "Detalle completo de cada plaza",
  "Cancela cuando quieras",
]

export default async function CheckoutPage() {
  const jobs = await getJobs()
  const preview = (jobs ?? []).slice(0, 4)

  return (
    <div className="flex items-start justify-center px-4 py-10">
      <div className="w-full max-w-lg space-y-6">
        {/* Título */}
        <div className="text-center space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">
            Tu perfil está listo
          </h1>
          <p className="text-sm text-muted-foreground">
            Encontramos convocatorias que coinciden con tu experiencia.
            <br />
            Activa tu acceso para verlas todas.
          </p>
        </div>

        {/* Preview de convocatorias */}
        <div className="relative space-y-2">
          {preview[0] && (
            <Card>
              <div className="flex items-center gap-3 px-4 py-3">
                <div className="w-10 h-10 rounded-md bg-muted border flex items-center justify-center shrink-0 overflow-hidden">
                  {preview[0].logo ? (
                    <img
                      src={`https://www.convocatoriasdetrabajo.com/${preview[0].logo}`}
                      alt={preview[0].entidad}
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <span className="text-base">🏛️</span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-muted-foreground truncate">
                    {preview[0].entidad}
                  </p>
                  <p className="text-sm font-semibold truncate">
                    {preview[0].titulo}
                  </p>
                  <div className="flex items-center gap-3 mt-0.5">
                    <span className="flex items-center gap-1 text-xs text-green-600 font-medium">
                      <DollarSignIcon className="w-3 h-3" />
                      {preview[0].remuneracion}
                    </span>
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <CalendarIcon className="w-3 h-3" />
                      {new Date(
                        preview[0].fecha_limite + "T00:00:00",
                      ).toLocaleDateString("es-PE")}
                    </span>
                  </div>
                </div>
              </div>
            </Card>
          )}

          {preview.slice(1).length > 0 && (
            <div className="relative">
              <div className="space-y-2 blur-sm pointer-events-none select-none">
                {preview.slice(1).map((job) => (
                  <Card key={job.id}>
                    <div className="flex items-center gap-3 px-4 py-3">
                      <div className="w-10 h-10 rounded-md bg-muted border flex items-center justify-center shrink-0">
                        <span className="text-base">🏛️</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-muted-foreground truncate">
                          {job.entidad}
                        </p>
                        <p className="text-sm font-semibold truncate">
                          {job.titulo}
                        </p>
                        <span className="flex items-center gap-1 text-xs text-green-600 font-medium">
                          <DollarSignIcon className="w-3 h-3" />
                          {job.remuneracion}
                        </span>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="bg-background/90 backdrop-blur-sm border rounded-xl px-5 py-2.5 flex items-center gap-2 shadow-sm">
                  <LockIcon className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm font-medium">
                    +{Math.max(0, (jobs?.length ?? 0) - 1)} convocatorias
                    disponibles
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Card de pago */}
        <Card className="p-6 space-y-5 border-primary/20 shadow-sm">
          <div>
            <p className="text-xs font-semibold text-primary uppercase tracking-wider mb-1">
              Elige tu plan
            </p>
            <ul className="space-y-1.5 mb-5">
              {FEATURES.map((f) => (
                <li key={f} className="flex items-center gap-2 text-sm text-muted-foreground">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                  {f}
                </li>
              ))}
            </ul>
          </div>

          <CheckoutForm />
        </Card>
      </div>
    </div>
  )
}

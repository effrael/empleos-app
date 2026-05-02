import { getJobs } from "@/lib/data";
import { CheckoutForm } from "./CheckoutForm";
import { Card } from "@/components/ui/card";
import { createSupabaseServerClient } from "@/lib/server";
import {
  LockIcon,
  CalendarIcon,
  DollarSignIcon,
  CheckIcon,
} from "lucide-react";

const FEATURES = [
  "Convocatorias actualizadas diariamente",
  "Filtradas según tu perfil y experiencia",
  "Detalle completo de cada plaza",
  "Cancela cuando quieras, sin compromisos",
];

export default async function CheckoutPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const email = user?.email ?? "";

  const jobs = await getJobs();
  const preview = (jobs ?? []).slice(0, 4);

  return (
    <div className="flex items-start justify-center">
      <div className="w-full">
        <div className="overflow-hidden py-0">
          <div className="grid lg:grid-cols-2">
            {/* ── Columna izquierda: resumen ── */}
            <div className="bg-muted/30 border-b lg:border-b-0 lg:border-r p-8 flex flex-col gap-2">
              <div>
                <h1 className="text-xl font-bold tracking-tight">
                  Tu perfil está listo
                </h1>
                <p className="text-sm text-muted-foreground mt-1">
                  Activa tu acceso para ver todas las convocatorias que
                  coinciden con tu experiencia.
                </p>
              </div>

              {/* Preview de convocatorias */}
              <div className="relative space-y-2">
                {preview[0] && (
                  <Card>
                    <div className="flex items-center gap-3 px-4 py-3">
                      <div className="w-9 h-9 rounded-md bg-muted border flex items-center justify-center shrink-0 overflow-hidden">
                        {preview[0].logo ? (
                          <img
                            src={`https://www.convocatoriasdetrabajo.com/${preview[0].logo}`}
                            alt={preview[0].entidad}
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <span className="text-sm">🏛️</span>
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
                            <div className="w-9 h-9 rounded-md bg-muted border flex items-center justify-center shrink-0">
                              <span className="text-sm">🏛️</span>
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
                      <div className="bg-background/90 backdrop-blur-sm border rounded-xl px-4 py-2 flex items-center gap-2 shadow-sm">
                        <LockIcon className="w-3.5 h-3.5 text-muted-foreground" />
                        <span className="text-sm font-medium">
                          +{Math.max(0, (jobs?.length ?? 0) - 1)} convocatorias
                          disponibles
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Beneficios */}
              <ul className="space-y-2">
                {FEATURES.map((f) => (
                  <li
                    key={f}
                    className="flex items-start gap-2.5 text-sm text-muted-foreground"
                  >
                    <CheckIcon className="w-4 h-4 text-green-600 shrink-0 mt-0.5" />
                    {f}
                  </li>
                ))}
              </ul>
              <div className=" mt-6 w-auto flex bg-[#fde800] rounded-xl p-4">
                <img
                  src="https://vectorseek.com/wp-content/uploads/2023/09/MercadoPago-Logo-Vector.svg-.png"
                  alt=""
                  className="w-1/3"
                />
              </div>
              {/* Trust badge */}
            </div>

            {/* ── Columna derecha: formulario de pago ── */}
            <div className="p-8">
              <CheckoutForm email={email} dni="70934108" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

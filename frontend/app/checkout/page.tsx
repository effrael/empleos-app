import { CheckoutForm } from "./CheckoutForm";
import { createSupabaseServerClient } from "@/lib/server";
import { CheckIcon } from "lucide-react";

const FEATURES = [
  "Todas las entidades en un solo lugar, Convocatorias (CAS, Ley 728, Servir) actualizadas en tiempo real",
  "Bases y cronogramas a un clic obtén el detalle completo y el enlace directo oficial para que postules a tiempo",
  "Ahorra horas de búsqueda, nosotros monitoreamos las webs del Estado por ti",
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

  return (
    <div className="flex items-start justify-center">
      <div className="w-full">
        <div className="overflow-hidden py-0">
          <div className="grid lg:grid-cols-2">
            {/* ── Formulario de pago — primero en móvil, segundo en desktop ── */}
            <div className="p-4 md:p-8 md:shadow-lg order-1 lg:order-2">
              <CheckoutForm email={email} dni="123456789" />
            </div>

            {/* ── Beneficios — segundo en móvil, primero en desktop ── */}
            <div className="bg-muted/30 border-t lg:border-t-0 lg:border-r p-8 flex flex-col gap-2 order-2 lg:order-1">
              <div>
                <h1 className="text-xl font-bold tracking-tight">
                  Tu perfil está listo
                </h1>
                <p className="text-sm text-muted-foreground mt-1">
                  Activa tu acceso y descubre las mejores oportunidades en el
                  Estado sin perder tiempo buscando portal por portal.
                </p>
              </div>

              {/* Beneficios */}
              <ul className="space-y-2">
                {FEATURES.map((f) => (
                  <li key={f} className="flex items-start gap-2.5 text-md">
                    <CheckIcon className="w-4 h-4 text-green-600 shrink-0 mt-0.5" />
                    {f}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

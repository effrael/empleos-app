import { createSupabaseServerClient } from "@/lib/server";
import { redirect } from "next/navigation";
import {
  Calendar,
  CalendarCheck,
  Banknote,
  MapPin,
  Building2,
  Users,
  BookOpen,
  Briefcase,
  Star,
  Brain,
  Eye,
  ArrowLeft,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

interface Props {
  params: Promise<{ id: string }>;
}

type ConvocatoriaServir = {
  id: string;
  puesto: string | null;
  entidad: string | null;
  departamento: string | null;
  num_convocatoria: string | null;
  vacantes: number | null;
  remuneracion: string | null;
  fecha_inicio: string | null;
  fecha_fin: string | null;
  experiencia: string | null;
  formacion: string | null;
  especializacion: string | null;
  conocimiento: string | null;
  competencias: string | null;
  link_convocatoria: string | null;
};

const SECCIONES: {
  key: keyof Pick<
    ConvocatoriaServir,
    | "experiencia"
    | "formacion"
    | "especializacion"
    | "conocimiento"
    | "competencias"
  >;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}[] = [
  { key: "experiencia", label: "Experiencia", Icon: Briefcase },
  { key: "formacion", label: "Formación académica", Icon: BookOpen },
  { key: "especializacion", label: "Especialización", Icon: Star },
  { key: "conocimiento", label: "Conocimientos", Icon: Brain },
  { key: "competencias", label: "Competencias", Icon: Users },
];

function formatDate(raw: string | null): string | null {
  if (!raw) return null;
  return new Date(raw + "T12:00:00").toLocaleDateString("es-PE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export default async function JobPage({ params }: Props) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();

  const { data: job, error } = await supabase
    .from("convocatorias_servir")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !job) redirect("/dashboard/for-you");

  const c = job as unknown as ConvocatoriaServir;

  const fechaInicio = formatDate(c.fecha_inicio);
  const fechaFin = formatDate(c.fecha_fin);

  return (
    <>
      {/* Volver */}
      <div className="px-3 md:px-6 pt-2">
        <Link
          href="/dashboard/for-you"
          className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver
        </Link>
      </div>

      {/* Layout principal: 2 columnas en desktop */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-3 md:p-6 pb-24 md:pb-6 items-start">
        {/* Columna izquierda: título + secciones */}
        <div className="md:col-span-2 flex flex-col gap-4">
          {/* Header */}
          <div className="flex gap-4 items-start">
            <div className="w-16 h-16 bg-slate-100 rounded-xl border border-gray-200 flex items-center justify-center shrink-0 overflow-hidden">
              <img
                src="/images/logo-talento-peru.webp"
                alt="SERVIR"
                className="w-full h-full object-contain p-1"
              />
            </div>
            <div className="flex-1 min-w-0">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1 block truncate">
                {c.entidad}
              </span>
              <h1 className="text-lg md:text-xl font-bold text-slate-900 mb-3 leading-snug">
                {c.puesto}
              </h1>
              <div className="flex flex-wrap gap-2">
                {c.departamento && (
                  <span className="inline-flex items-center gap-1 text-sm text-slate-600 bg-slate-100 rounded px-2.5 py-1">
                    <MapPin className="w-3 h-3" />
                    {c.departamento}
                  </span>
                )}
                {c.num_convocatoria && (
                  <span className="inline-flex items-center gap-1 text-sm text-slate-600 bg-slate-100 rounded px-2.5 py-1">
                    <Building2 className="w-3 h-3" />
                    Conv. {c.num_convocatoria}
                  </span>
                )}
                {c.vacantes != null && (
                  <span className="inline-flex items-center gap-1 text-sm text-slate-600 bg-slate-100 rounded px-2.5 py-1">
                    <Users className="w-3 h-3" />
                    {c.vacantes} plaza{c.vacantes !== 1 ? "s" : ""}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Secciones de detalle */}
          {SECCIONES.map(({ key, label, Icon }) => {
            const valor = c[key];
            if (!valor) return null;
            return (
              <section
                key={key}
                className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm"
              >
                <h3 className="font-semibold text-slate-900 mb-3 flex items-center gap-2 border-b border-gray-100 pb-2 text-sm">
                  <Icon className="w-4 h-4 text-primary" />
                  {label}
                </h3>
                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                  {valor}
                </p>
              </section>
            );
          })}
        </div>

        {/* Columna derecha: cards + botón */}
        <div className="flex flex-col gap-3">
          {/* Remuneración */}
          {c.remuneracion && (
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
              <div className="flex items-center gap-1.5 mb-1">
                <Banknote className="w-4 h-4 text-primary" />
                <span className="text-xs font-semibold text-primary uppercase tracking-wide">
                  Remuneración
                </span>
              </div>
              <p className="font-bold text-slate-900 text-base">
                {c.remuneracion}
              </p>
            </div>
          )}

          {/* Plazo */}
          {(fechaInicio || fechaFin) && (
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex flex-col gap-2.5">
              {fechaInicio && (
                <div className="flex items-start gap-2">
                  <Calendar className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">
                      Fecha publicación
                    </p>
                    <p className="text-sm text-slate-700 font-medium">
                      {fechaInicio}
                    </p>
                  </div>
                </div>
              )}
              {fechaFin && (
                <div className="flex items-start gap-2">
                  <CalendarCheck className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs font-semibold text-primary uppercase tracking-wide">
                      Cierre convocatoria
                    </p>
                    <p className="text-sm text-slate-900 font-bold">
                      {fechaFin}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Ver convocatoria oficial — solo visible en desktop */}
          {c.link_convocatoria && (
            <Button
              asChild
              size="lg"
              className="hidden md:flex w-full cursor-pointer bg-[#171717] h-11 text-white"
            >
              <a
                href={c.link_convocatoria}
                target="_blank"
                rel="noopener noreferrer"
                className="py-3"
              >
                <Eye />
                Ver convocatoria oficial
              </a>
            </Button>
          )}
        </div>
      </div>

      {/* Botón fijo bottom — solo móvil */}
      {c.link_convocatoria && (
        <div className="fixed bottom-0 left-0 right-0 p-4 bg-white border-t border-border md:hidden">
          <Button
            asChild
            size="lg"
            className="w-full cursor-pointer bg-[#171717] text-white"
          >
            <a
              href={c.link_convocatoria}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Eye />
              Ver convocatoria oficial
            </a>
          </Button>
        </div>
      )}
    </>
  );
}

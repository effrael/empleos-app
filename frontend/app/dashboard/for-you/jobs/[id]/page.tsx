import { AppSidebar } from "@/components/app-sidebar";
import { SiteHeader } from "@/components/site-header";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { dataJob } from "@/lib/data";
import { redirect } from "next/navigation";
import {
  Calendar,
  Banknote,
  FileText,
  Info,
  Mail,
  Download,
  CircleCheck,
  ExternalLink,
  ChevronRight,
  ArrowLeft,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { createSupabaseServerClient } from "@/lib/server";

interface Segmento {
  tipo: "texto" | "enlace" | "email";
  valor: string;
  url?: string;
}

interface ListaItem {
  segmentos: Segmento[];
}

interface ContenidoItem {
  tipo: "clave_valor" | "texto" | "lista";
  clave?: string;
  segmentos?: Segmento[];
  items?: ListaItem[];
}

interface Seccion {
  seccion: string;
  contenido: ContenidoItem[];
}

interface Props {
  params: Promise<{ id: string }>;
}

const sectionIcon: Record<string, React.ReactNode> = {
  Requisitos: <FileText className="w-5 h-5 text-primary" />,
  "Condiciones del contrato": <Info className="w-5 h-5 text-primary" />,
  "¿Cómo postular?": <Mail className="w-5 h-5 text-primary" />,
  "DESCARGAR BASES del concurso": <Download className="w-4 h-4 text-primary" />,
  "Resultados de la convocatoria": (
    <CircleCheck className="w-5 h-5 text-primary" />
  ),
};

const sectionId: Record<string, string> = {
  Requisitos: "requisitos",
  "Condiciones del contrato": "condiciones",
  "¿Cómo postular?": "como_postular",
  "DESCARGAR BASES del concurso": "descargar_bases",
  "Resultados de la convocatoria": "resultados",
};

function InlineSegmentos({ segmentos }: { segmentos: Segmento[] }) {
  return (
    <>
      {segmentos.map((seg, i) => {
        if (seg.tipo === "enlace") {
          return (
            <a
              key={i}
              href={seg.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-bold text-blue-600 underline hover:text-blue-800"
            >
              {seg.valor}
              <ExternalLink className="w-3 h-3" />
            </a>
          );
        }
        if (seg.tipo === "email") {
          return (
            <a
              key={i}
              href={seg.url}
              className="font-bold text-blue-600 underline hover:text-blue-800"
            >
              {seg.valor}
            </a>
          );
        }
        return <span key={i}>{seg.valor} </span>;
      })}
    </>
  );
}

function RenderContenido({ items }: { items: ContenidoItem[] }) {
  return (
    <div className="space-y-3">
      {items.map((item, i) => {
        if (item.tipo === "clave_valor") {
          return (
            <div
              key={i}
              className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-2 border-b border-gray-50 pb-2 last:border-0"
            >
              <span className="text-sm font-semibold text-slate-800 min-w-[140px]">
                {item.clave}
              </span>
              <span className="text-sm text-slate-700">
                <InlineSegmentos segmentos={item.segmentos ?? []} />
              </span>
            </div>
          );
        }

        if (item.tipo === "texto") {
          return (
            <p key={i} className="text-sm text-slate-700">
              <InlineSegmentos segmentos={item.segmentos ?? []} />
            </p>
          );
        }

        if (item.tipo === "lista") {
          return (
            <ul key={i} className="space-y-2">
              {item.items?.map((li, j) => (
                <li
                  key={j}
                  className="flex gap-2 text-sm text-slate-600 items-start"
                >
                  <span className="mt-1.5 w-1.5 h-1.5 bg-red-600 rounded-full shrink-0" />
                  <span>
                    <InlineSegmentos segmentos={li.segmentos} />
                  </span>
                </li>
              ))}
            </ul>
          );
        }

        return null;
      })}
    </div>
  );
}

export default async function JobPage({ params }: Props) {
  const { id } = await params;
  const { data, error } = await dataJob(id);
  const job = data?.[0];
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (error || !job) {
    return (
      <div className="p-8 font-mono text-sm">
        <h1 className="text-xl font-bold mb-4 text-red-600">
          Debug — Job no encontrado
        </h1>
        <p>
          <strong>ID buscado:</strong> {id}
        </p>
        <p>
          <strong>Error:</strong> {error ? JSON.stringify(error) : "ninguno"}
        </p>
        <p>
          <strong>Data:</strong> {JSON.stringify(data)}
        </p>
      </div>
    );
  }

  const handleBack = () => {
    redirect("/jobs");
  };

  const secciones: Seccion[] = job.requisitos ?? [];

  const fechaLimite = new Date(
    job.fecha_limite + "T00:00:00",
  ).toLocaleDateString("es-PE", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
  });

  return (
    <>
      <div className="px-3 md:px-6">
        <Link
          className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900 transition-colors"
          href={"/dashboard/for-you/"}
        >
          {" "}
          <ArrowLeft className="w-4 h-4" />
          Volver
        </Link>
      </div>
      {/* Header */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 p-3 md:p-6 bg-white items-start">
        <div className="md:col-span-2 flex gap-4 items-start">
          <div className="w-16 h-16 bg-white rounded-lg border border-gray-100 flex items-center justify-center shrink-0 shadow-sm overflow-hidden">
            <img
              alt="Logo"
              className="w-full h-full object-contain"
              src={`https://www.convocatoriasdetrabajo.com/${job.logo}`}
            />
          </div>
          <div className="flex-1 min-w-0">
            <span className="text-xs font-semibold text-slate-500 uppercase mb-1 block truncate">
              {job.entidad}
            </span>
            <h2 className="text-lg md:text-xl font-bold text-slate-900 mb-2">
              {job.titulo}
            </h2>
            <div className="inline-flex items-center gap-1.5 bg-green-50 text-green-700 px-2.5 py-0.5 rounded-full text-xs font-bold border border-green-100">
              <Calendar className="w-3 h-3" />
              Puede postular hasta el {fechaLimite}
            </div>

            {/* Nav links */}
            <div className="mt-3 hidden md:flex flex-wrap gap-2">
              {secciones.map(({ seccion }) => (
                <a
                  key={seccion}
                  href={`#${sectionId[seccion] ?? seccion}`}
                  className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-600 px-3 py-1.5 rounded-md border border-gray-200 transition-colors flex items-center gap-1"
                >
                  {seccion}
                  <ChevronRight className="w-3 h-3 opacity-50" />
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* Card remuneración */}
        <div className="bg-card rounded-xl border shadow-sm p-4 flex flex-col gap-1">
          <div className="flex items-center gap-2 mb-1">
            <Banknote className="w-4 h-4 text-primary" />
            <span className="text-xs font-medium text-primary uppercase">
              Remuneración
            </span>
          </div>
          <p className="font-bold text-slate-900 text-sm">{job.remuneracion}</p>
        </div>
      </div>
      <hr className="border-border" />
      {/* Secciones dinámicas */}
      <div className="p-3 md:p-6 space-y-6 bg-slate-50/50">
        {secciones.map(({ seccion, contenido }) => (
          <section
            key={seccion}
            id={sectionId[seccion] ?? seccion}
            className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm"
          >
            <h3 className="font-semibold text-slate-900 mb-4 flex items-center gap-2 border-b border-gray-100 pb-2">
              {sectionIcon[seccion]}
              {seccion}
            </h3>
            <RenderContenido items={contenido} />
          </section>
        ))}
      </div>
    </>
  );
}

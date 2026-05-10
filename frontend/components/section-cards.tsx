"use client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  CalendarIcon,
  DollarSignIcon,
  EyeIcon,
  BookmarkIcon,
  BookmarkCheckIcon,
  ExternalLinkIcon,
  MapPinIcon,
} from "lucide-react";
import Link from "next/link";

type Job = {
  id: string;
  titulo: string;
  entidad: string;
  ubicacion: string | null;
  remuneracion: string | null;
  logo: string | null;
  fecha_limite: string | null;
  detalle_id: string;
};

export function SectionCards({
  jobs,
  savedIds = [],
  onToggleSave,
}: {
  jobs: Job[];
  savedIds?: string[];
  onToggleSave?: (detalle_id: string) => void;
}) {
  return (
    <div className="flex flex-col gap-3 px-4 lg:px-6">
      {jobs.map((job) => {
        const isSaved = savedIds.includes(job.detalle_id);
        return (
          <Card key={job.id} className="@container/card">
            <div className="flex flex-row items-start gap-4 px-4 py-3">
              {/* Logo */}
              <div className="w-12 h-12 rounded-lg bg-muted border border-border flex items-center justify-center shrink-0 overflow-hidden">
                {job.logo ? (
                  <img
                    src={`https://www.convocatoriasdetrabajo.com/${job.logo}`}
                    alt={job.entidad}
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <span className="text-2xl">🏛️</span>
                )}
              </div>

              {/* Contenido */}
              <div className="flex-1 min-w-0">
                <p className="text-xs text-muted-foreground truncate">
                  {job.entidad}
                </p>
                <p className="text-sm font-semibold leading-snug">
                  {job.titulo}
                </p>
                <div className="flex flex-col items-start gap-y-2 gap-x-4 flex-wrap mt-1">
                  {job.remuneracion && (
                    <span className="flex items-center gap-1 text-xs font-medium text-green-600">
                      <DollarSignIcon className="w-3 h-3" />
                      {job.remuneracion}
                    </span>
                  )}
                  <div className="grid grid-cols-2 gap-4">
                    {job.fecha_limite && (
                      <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        <CalendarIcon className="w-3 h-3" />
                        {new Date(
                          job.fecha_limite.slice(0, 10) + "T12:00:00",
                        ).toLocaleDateString("es-PE")}
                      </span>
                    )}
                    {job.ubicacion && (
                      <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        <MapPinIcon className="w-3 h-3" />
                        {job.ubicacion}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Botones */}
              <div className="flex items-center gap-1 shrink-0">
                {onToggleSave && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 cursor-pointer"
                    title={isSaved ? "Quitar de guardados" : "Guardar"}
                    onClick={() => onToggleSave(job.detalle_id)}
                  >
                    {isSaved ? (
                      <BookmarkCheckIcon className="w-4 h-4 text-primary" />
                    ) : (
                      <BookmarkIcon className="w-4 h-4" />
                    )}
                  </Button>
                )}
                <Button
                  asChild
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  title="Abrir en nueva pestaña"
                >
                  <a
                    href={`/dashboard/for-you/jobs/${job.detalle_id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <ExternalLinkIcon className="w-4 h-4" />
                  </a>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  size="lg"
                  className="shrink-0 gap-1.5 bg-black text-white"
                >
                  <Link href={`for-you/jobs/${job.detalle_id}`}>
                    <EyeIcon className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Ver detalle</span>
                  </Link>
                </Button>
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}

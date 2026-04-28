"use client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CalendarIcon, DollarSignIcon, EyeIcon } from "lucide-react";
import Link from "next/link";

type Job = {
  id: string;
  titulo: string;
  entidad: string;
  remuneracion: string;
  logo: string;
  fecha_limite: string;
  detalle_id: string;
};

export function SectionCards({ jobs }: { jobs: Job[] }) {
  return (
    <div className="flex flex-col gap-3 px-4 lg:px-6">
      {jobs.map((job) => (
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
              <p className="text-sm font-semibold leading-snug line-clamp-1">
                {job.titulo}
              </p>
              <div className="flex flex-col items-start gap-2 mt-1">
                {job.remuneracion && (
                  <span className="flex items-center gap-1 text-xs font-medium text-green-600">
                    <DollarSignIcon className="w-3 h-3" />
                    {job.remuneracion}
                  </span>
                )}
                {job.fecha_limite && (
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <CalendarIcon className="w-3 h-3" />
                    {new Date(job.fecha_limite.slice(0, 10) + "T12:00:00").toLocaleDateString("es-PE")}
                  </span>
                )}
              </div>
            </div>

            {/* Botón */}
            <Button
              asChild
              variant="outline"
              size="sm"
              className="shrink-0 gap-1.5"
            >
              <Link href={`for-you/jobs/${job.detalle_id}`}>
                <EyeIcon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Ver detalle</span>
              </Link>
            </Button>
          </div>
        </Card>
      ))}
    </div>
  );
}

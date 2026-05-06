"use client";

import { useState } from "react";
import { SectionCards } from "@/components/section-cards";
import { toggleFavorite } from "@/app/actions/favorites";
import { BookmarkIcon } from "lucide-react";

type Job = {
  id: string;
  titulo: string;
  entidad: string;
  ubicacion: string | null;
  sueldo: string | null;
  remuneracion: string | null;
  logo: string | null;
  fecha_limite: string | null;
  detalle_id: string;
};

export function FavsClient({ initialJobs }: { initialJobs: Job[] }) {
  const [jobs, setJobs] = useState<Job[]>(initialJobs);
  const savedIds = jobs.map((j) => j.detalle_id);

  const handleToggleSave = async (detalle_id: string) => {
    // Quitar de la lista optimistamente
    setJobs((prev) => prev.filter((j) => j.detalle_id !== detalle_id));
    try {
      await toggleFavorite(detalle_id);
    } catch {
      // Revertir si falla
      setJobs(initialJobs);
    }
  };

  if (jobs.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-24 text-muted-foreground px-4">
        <BookmarkIcon className="w-10 h-10 opacity-40" />
        <p className="text-sm font-medium">No tienes convocatorias guardadas</p>
        <p className="text-xs text-center max-w-xs">
          Guarda convocatorias desde "Para tí" para verlas aquí.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 py-4">
      <p className="px-4 lg:px-6 text-xs text-muted-foreground">
        {jobs.length} convocatoria{jobs.length !== 1 ? "s" : ""} guardada{jobs.length !== 1 ? "s" : ""}
      </p>
      <SectionCards
        jobs={jobs}
        savedIds={savedIds}
        onToggleSave={handleToggleSave}
      />
    </div>
  );
}

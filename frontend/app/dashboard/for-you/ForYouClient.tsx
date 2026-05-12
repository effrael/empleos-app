"use client";

import { useState } from "react";
import { SectionCards } from "@/components/section-cards";
import { BriefcaseIcon } from "lucide-react";
import { toggleFavorite } from "@/app/actions/favorites";
import type { Database } from "@/types/supabase";

type Filtro = "todos" | "hoy" | "semana" | "mes";

const FILTROS: { key: Filtro; label: string }[] = [
  { key: "todos", label: "Todos" },
  { key: "hoy", label: "Vence hoy" },
  { key: "semana", label: "Esta semana" },
  { key: "mes", label: "Este mes" },
];

function toDateLima(fechaStr: string) {
  return new Date(fechaStr.slice(0, 10) + "T12:00:00");
}

function hoyLima() {
  const now = new Date(
    new Date().toLocaleString("en-US", { timeZone: "America/Lima" }),
  );
  now.setHours(0, 0, 0, 0);
  return now;
}

function filtrarJobs(jobs: Job[], filtro: Filtro): Job[] {
  if (filtro === "todos") return jobs;
  const hoy = hoyLima();
  return jobs.filter((j) => {
    if (!j.fecha_limite) return false;
    const fecha = toDateLima(j.fecha_limite);
    fecha.setHours(0, 0, 0, 0);
    if (filtro === "hoy") return fecha.getTime() === hoy.getTime();
    if (filtro === "semana") {
      const fin = new Date(hoy);
      fin.setDate(hoy.getDate() + 6);
      return fecha >= hoy && fecha <= fin;
    }
    if (filtro === "mes") {
      return (
        fecha.getMonth() === hoy.getMonth() &&
        fecha.getFullYear() === hoy.getFullYear()
      );
    }
    return true;
  });
}

type OnboardingData =
  | Database["public"]["Tables"]["user_onboarding"]["Row"]
  | null;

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

interface Props {
  initialJobs: Job[];
  onboardingData: OnboardingData;
  initialSavedIds: string[];
}

export function ForYouClient({
  initialJobs,
  onboardingData,
  initialSavedIds,
}: Props) {
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [savedIds, setSavedIds] = useState<string[]>(initialSavedIds);

  const handleToggleSave = async (detalle_id: string) => {
    setSavedIds((prev) =>
      prev.includes(detalle_id)
        ? prev.filter((id) => id !== detalle_id)
        : [...prev, detalle_id],
    );
    try {
      await toggleFavorite(detalle_id);
    } catch {
      setSavedIds((prev) =>
        prev.includes(detalle_id)
          ? prev.filter((id) => id !== detalle_id)
          : [...prev, detalle_id],
      );
    }
  };

  const jobsFiltrados = filtrarJobs(initialJobs, filtro);
  const isEmpty = initialJobs.length === 0;
  const sinResultados = !isEmpty && jobsFiltrados.length === 0;

  return (
    <div className="flex flex-col gap-3">
      {!isEmpty && (
        <div className="flex gap-2 px-4 lg:px-6 flex-wrap">
          {FILTROS.map(({ key, label }) => {
            const count =
              key === "todos"
                ? initialJobs.length
                : filtrarJobs(initialJobs, key).length;
            const active = filtro === key;
            return (
              <button
                key={key}
                onClick={() => setFiltro(key)}
                className={`inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                  active
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-white text-muted-foreground border-border hover:border-primary/50 hover:text-foreground"
                }`}
              >
                {label}
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${active ? "bg-white/20" : "bg-muted"}`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {isEmpty ? (
        <div className="flex h-full flex-col items-center justify-center gap-3 py-20 text-muted-foreground px-4">
          <BriefcaseIcon className="w-10 h-10 opacity-40" />
          <p className="text-sm font-medium">
            No hay convocatorias disponibles
          </p>
          <p className="text-xs text-center max-w-xs">
            No se encontraron convocatorias para tu perfil. Actualiza tu perfil
            o vuelve más tarde.
          </p>
        </div>
      ) : sinResultados ? (
        <div className="flex h-full flex-col items-center justify-center gap-3 py-20 text-muted-foreground px-4">
          <BriefcaseIcon className="w-10 h-10 opacity-40" />
          <p className="text-sm font-medium">Sin resultados para este filtro</p>
          <p className="text-xs text-center max-w-xs">
            No hay convocatorias que venzan en este período.
          </p>
        </div>
      ) : (
        <SectionCards
          jobs={jobsFiltrados}
          savedIds={savedIds}
          onToggleSave={handleToggleSave}
        />
      )}
    </div>
  );
}

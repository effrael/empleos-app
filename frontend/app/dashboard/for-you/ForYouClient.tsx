"use client";

import { useState, useEffect, useRef } from "react";
import { SectionCards } from "@/components/section-cards";
import { PersonalizedLoader } from "./PersonalizedLoader";
import { createSupabaseBrowserClient } from "@/lib/client";
import { BriefcaseIcon } from "lucide-react";
import { toast } from "sonner";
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
    if (filtro === "hoy") {
      return fecha.getTime() === hoy.getTime();
    }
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
  const [jobs, setJobs] = useState<Job[]>(initialJobs);
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [isSearching, setIsSearching] = useState(false);
  const [showBgBanner, setShowBgBanner] = useState(initialJobs.length > 0);
  const [savedIds, setSavedIds] = useState<string[]>(initialSavedIds);
  const hasRun = useRef(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const channelRef = useRef<any>(null);

  useEffect(() => {
    if (!showBgBanner) return;
    const timer = setTimeout(() => setShowBgBanner(false), 60_000);
    return () => clearTimeout(timer);
  }, [showBgBanner]);

  useEffect(() => {
    if (hasRun.current) return;
    hasRun.current = true;
    runPersonalizedSearch();

    return () => {
      const supabase = createSupabaseBrowserClient();
      if (channelRef.current) supabase.removeChannel(channelRef.current as any);
    };
  }, []);

  const mergeJobs = (incoming: Job[]) => {
    setJobs((prev) => {
      const ids = new Set(prev.map((j) => j.id));
      const nuevos = incoming.filter((j) => !ids.has(j.id));
      return nuevos.length ? [...prev, ...nuevos] : prev;
    });
  };

  const fetchAllJobs = async (
    supabase: ReturnType<typeof createSupabaseBrowserClient>,
  ) => {
    const { data: trabajos } = await supabase
      .from("trabajos_efrael")
      .select("id, titulo, entidad, ubicacion, sueldo, fecha_limite")
      .eq("estado", true);

    if (!trabajos?.length) return;

    const { data: detalles } = await supabase
      .from("detalles_trabajos")
      .select("id, trabajo_id, remuneracion, logo, fecha_limite")
      .in(
        "trabajo_id",
        trabajos.map((t) => t.id),
      );

    if (!detalles?.length) return;

    const mapped: Job[] = detalles.map((det) => {
      const t = trabajos.find((t) => t.id === det.trabajo_id)!;
      return {
        id: t.id,
        titulo: t.titulo,
        entidad: t.entidad,
        ubicacion: t.ubicacion,
        sueldo: t.sueldo,
        remuneracion: det.remuneracion,
        logo: det.logo,
        fecha_limite: t.fecha_limite,
        detalle_id: det.id,
      };
    });

    mergeJobs(mapped);
  };

  const runPersonalizedSearch = async () => {
    const hasExisting = initialJobs.length > 0;
    if (!hasExisting) setIsSearching(true);

    const supabase = createSupabaseBrowserClient();
    const {
      data: { session },
    } = await supabase.auth.getSession();

    // Apaga el loader una sola vez (evita múltiples llamadas)
    let loaderApagado = false;
    const apagarLoader = () => {
      if (!loaderApagado) {
        loaderApagado = true;
        setIsSearching(false);
      }
    };

    // Timeout de seguridad: si en 2 minutos no llega nada, apaga el loader
    const safetyTimer = setTimeout(apagarLoader, 2 * 60 * 1000);

    // 1. Suscribirse ANTES de disparar el backend para no perder inserts
    const channel = supabase
      .channel(`for-you-${Date.now()}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "detalles_trabajos" },
        async (payload) => {
          {
            /** console.log("[Realtime] INSERT recibido:", payload.new); */
          }
          const det = payload.new as {
            id: string;
            trabajo_id: string;
            remuneracion: string;
            logo: string;
            fecha_limite: string;
          };

          const { data: trabajo, error } = await supabase
            .from("trabajos_efrael")
            .select("id, titulo, entidad, ubicacion, sueldo, fecha_limite")
            .eq("id", det.trabajo_id)
            .eq("estado", true)
            .single();

          if (error || !trabajo) {
            {
              /** console.warn("[Realtime] Trabajo no encontrado:", det.trabajo_id); */
            }
            return;
          }

          mergeJobs([
            {
              id: trabajo.id,
              titulo: trabajo.titulo,
              entidad: trabajo.entidad,
              ubicacion: trabajo.ubicacion,
              sueldo: trabajo.sueldo,
              remuneracion: det.remuneracion,
              logo: det.logo,
              fecha_limite: trabajo.fecha_limite,
              detalle_id: det.id,
            },
          ]);

          {
            /*console.log("[Realtime] Empleo agregado:", trabajo.titulo);*/
          }
          clearTimeout(safetyTimer);
          apagarLoader();
        },
      )
      .subscribe((status) => {
        {
          /** console.log("[Realtime] Estado del canal:", status); */
        }
      });

    channelRef.current = channel as any;

    // 2. Disparar el backend — ahora responde 202 inmediatamente
    try {
      await fetch(process.env.NEXT_PUBLIC_PERSONALIZED_EMPLOYMENT!, {
        method: "POST",
        headers: { Authorization: `Bearer ${session?.access_token}` },
      });
    } catch {
      // Si el fetch falla, los empleos que llegaron por realtime se mantienen
    }

    // 3. Fetch para mostrar empleos ya existentes de corridas anteriores
    await fetchAllJobs(supabase);

    // Si ya había empleos (corridas previas), apagar loader sin esperar Realtime
    if (hasExisting) {
      clearTimeout(safetyTimer);
      apagarLoader();
    }

    // El canal queda vivo — useEffect cleanup lo elimina al desmontar el componente
  };

  const handleToggleSave = async (detalle_id: string) => {
    // Optimistic update
    setSavedIds((prev) =>
      prev.includes(detalle_id)
        ? prev.filter((id) => id !== detalle_id)
        : [...prev, detalle_id],
    );
    try {
      await toggleFavorite(detalle_id);
    } catch {
      // Revert on error
      setSavedIds((prev) =>
        prev.includes(detalle_id)
          ? prev.filter((id) => id !== detalle_id)
          : [...prev, detalle_id],
      );
    }
  };

  const jobsFiltrados = filtrarJobs(jobs, filtro);
  const isEmpty = jobs.length === 0;
  const sinResultados = !isEmpty && jobsFiltrados.length === 0;

  return (
    <div className="flex flex-col gap-3">
      {isSearching && <PersonalizedLoader jobsFound={jobs.length} />}

      {/* Chips de filtro */}
      {!isEmpty && (
        <div className="flex gap-2 px-4 lg:px-6 flex-wrap">
          {FILTROS.map(({ key, label }) => {
            const count =
              key === "todos" ? jobs.length : filtrarJobs(jobs, key).length;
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

      {isEmpty && !isSearching ? (
        <div className="flex h-full flex-col items-center justify-center gap-3 py-20 text-muted-foreground px-4">
          <BriefcaseIcon className="w-10 h-10 opacity-40" />
          <p className="text-sm font-medium">
            No hay convocatorias disponibles
          </p>
          <p className="text-xs text-center max-w-xs">
            No se encontraron empleos por el momento. Vuelve a intentarlo más
            tarde.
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

      {showBgBanner && !isSearching && (
        <div className="mx-4 lg:mx-6 flex items-center justify-center gap-3 rounded-lg border border-green-600 bg-green-100/60 px-4 py-3 text-xs text-muted-foreground">
          <div className="h-2 w-2 rounded-full bg-green-700 animate-pulse shrink-0" />
          Buscando nuevos empleos para ti en segundo plano...
        </div>
      )}
    </div>
  );
}

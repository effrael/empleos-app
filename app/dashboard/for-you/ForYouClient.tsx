"use client";

import { useState, useEffect, useRef } from "react";
import { SectionCards } from "@/components/section-cards";
import { PersonalizedLoader } from "./PersonalizedLoader";
import { createSupabaseBrowserClient } from "@/lib/client";
import { BriefcaseIcon } from "lucide-react";
import { toast } from "sonner";
import type { Database } from "@/types/database";

type OnboardingData =
  | Database["public"]["Tables"]["user_onboarding"]["Row"]
  | null;

type Job = {
  id: string;
  titulo: string;
  entidad: string;
  remuneracion: string;
  logo: string;
  fecha_limite: string;
  detalle_id: string;
};

interface Props {
  initialJobs: Job[];
  onboardingData: OnboardingData;
}

export function ForYouClient({ initialJobs, onboardingData }: Props) {
  const [jobs, setJobs] = useState<Job[]>(initialJobs);
  const [isSearching, setIsSearching] = useState(false);
  const [progress, setProgress] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const hasRun = useRef(false);

  useEffect(() => {
    // Solo se dispara una vez al montar
    if (hasRun.current) return;
    hasRun.current = true;
    runPersonalizedSearch();
  }, []);

  const runPersonalizedSearch = async () => {
    setIsSearching(true);
    setProgress(0);

    // Progreso simulado: sube rápido al inicio, luego se frena
    intervalRef.current = setInterval(() => {
      setProgress((p) => {
        if (p >= 88) return p;
        const increment = p < 40 ? 4 : p < 70 ? 2 : 0.8;
        return Math.min(p + increment, 88);
      });
    }, 250);

    let webhookSuccess = false;
    try {
      const supabase = createSupabaseBrowserClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();

      const url = process.env.NEXT_PUBLIC_PERSONALIZED_EMPLOYMENT!;
      const res = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${session?.access_token}`,
        },
      });
      const result = await res.json();
      console.log("result", result);
      if (result?.status === true) {
        webhookSuccess = true;
      } else if (result?.message) {
        toast.error(result.message);
      }
    } catch {
      // Si el fetch falla igual actualizamos los empleos con lo que hay
    }

    // Detiene el intervalo y lleva el progreso a 100%
    if (intervalRef.current) clearInterval(intervalRef.current);
    setProgress(100);

    // Solo re-fetcha si el webhook confirmó con true
    if (webhookSuccess) {
      const supabase = createSupabaseBrowserClient();
      const { data } = await supabase.rpc("get_jobs");
      if (data && data.length > 0) setJobs(data);
    }

    // Breve pausa en 100% para que el usuario lo vea
    await new Promise((r) => setTimeout(r, 700));
    setIsSearching(false);
  };

  const isEmpty = !jobs || jobs.length === 0;

  return (
    <div className="flex flex-col gap-3">
      {isSearching && <PersonalizedLoader progress={progress} />}

      {isEmpty ? (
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
      ) : (
        <SectionCards jobs={jobs} />
      )}
    </div>
  );
}

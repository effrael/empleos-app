"use client";

import { Loader2 } from "lucide-react";

export function PersonalizedLoader({ jobsFound }: { jobsFound: number }) {
  return (
    <div className="mx-4 lg:mx-6 mb-4 rounded-xl border bg-white overflow-hidden">
      <div className="px-5 py-4 flex items-center gap-4">
        {/* Spinner */}
        <div className="shrink-0 flex items-center justify-center w-12 h-12 rounded-full bg-green-600/10">
          <Loader2 className="w-6 h-6 text-green-600 animate-spin" />
        </div>

        {/* Texto */}
        <div className="flex-1 min-w-0 space-y-1">
          <span className="text-sm text-muted-foreground">
            Buscando convocatorias para ti, esto puede tardar unos minutos...
          </span>
          {jobsFound > 0 && (
            <p className="text-xs font-semibold text-green-700">
              {jobsFound}{" "}
              {jobsFound === 1 ? "empleo encontrado" : "empleos encontrados"}{" "}
              hasta ahora
            </p>
          )}
        </div>
      </div>

      {/* Barra indeterminada */}
      <div className="h-1 w-full bg-muted overflow-hidden">
        <div className="h-full w-1/3 bg-green-600 rounded-full animate-[slide_1.4s_ease-in-out_infinite]" />
      </div>
    </div>
  );
}

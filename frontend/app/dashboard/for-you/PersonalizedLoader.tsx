"use client";

import { Check } from "lucide-react";

const MESSAGES = [
  { threshold: 0, text: "Analizando tu perfil profesional..." },
  { threshold: 25, text: "Buscando convocatorias compatibles..." },
  { threshold: 50, text: "Calculando nivel de compatibilidad..." },
  { threshold: 75, text: "Ordenando resultados para ti..." },
  { threshold: 95, text: "¡Casi listo! Preparando tus empleos..." },
  { threshold: 100, text: "Completado" },
];

function getMessage(progress: number) {
  const matched = [...MESSAGES].reverse().find((m) => progress >= m.threshold);
  return matched?.text ?? MESSAGES[0].text;
}

export function PersonalizedLoader({ progress }: { progress: number }) {
  const pct = Math.min(Math.round(progress), 100);
  const isComplete = pct >= 100;
  const message = getMessage(pct);

  return (
    <div className="mx-4 lg:mx-6 h-full mb-4 rounded-xl border bg-white overflow-hidden">
      <div className="px-5 py-4 flex items-center gap-4">
        {/* Círculo con check o porcentaje */}
        <div
          className={`shrink-0 flex items-center justify-center w-12 h-12 rounded-full ${
            isComplete ? "bg-green-600" : "bg-green-600/10"
          }`}
        >
          {isComplete ? (
            <Check className="w-6 h-6 text-white" strokeWidth={3} />
          ) : (
            <span className="text-sm font-bold text-green-600 tabular-nums">
              {pct}%
            </span>
          )}
        </div>

        {/* Texto y barra */}
        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex items-baseline gap-2">
            <span className="text-sm text-muted-foreground truncate">
              {message}
            </span>
          </div>

          {/* Barra de progreso */}
          <div className="h-2.5 w-full bg-muted rounded-full overflow-hidden">
            <div
              className="h-full rounded-full bg-green-600 transition-all duration-500 ease-out"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

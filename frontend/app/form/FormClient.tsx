"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { saveOnboardingData } from "@/app/actions/onboarding";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DepartamentosSelect } from "@/components/departamentos-select";
import {
  GraduationCap,
  Building2,
  Briefcase,
  ChevronRight,
  ChevronLeft,
  CheckIcon,
} from "lucide-react";

export type { OpcionSelect } from "@/components/departamentos-select";

interface ExperienciaField {
  descripcion: string;
  puesto: string;
  anios: string;
}

const expInicial: ExperienciaField = { descripcion: "", puesto: "", anios: "" };
const expSinExperiencia: ExperienciaField = {
  descripcion: "Sin Experiencia",
  puesto: "",
  anios: "0",
};

interface Step0Errors {
  carrera?: string;
  nivelEstudios?: string;
  ubicacion?: string;
}

// ── steps config ───────────────────────────────────────────────────────────────

const STEPS = [
  { id: 0, label: "Formación", icon: GraduationCap },
  { id: 1, label: "Sector Público", icon: Building2 },
  { id: 2, label: "Sector Privado", icon: Briefcase },
];

// ── componente principal ───────────────────────────────────────────────────────

interface FormClientProps {
  carreras: OpcionSelect[];
  niveles: OpcionSelect[];
  departamentos: OpcionSelect[];
}

export default function FormClient({
  carreras,
  niveles,
  departamentos,
}: FormClientProps) {
  const [step, setStep] = useState(0);

  // Step 0
  const [carrera, setCarrera] = useState("");
  const [nivelEstudios, setNivelEstudios] = useState("");
  const [ubicacion, setUbicacion] = useState<string[]>([]);
  const [resumen, setResumen] = useState("");
  const [errors, setErrors] = useState<Step0Errors>({});

  // Step 1
  const [sinExpPublica, setSinExpPublica] = useState(false);
  const [expPublica, setExpPublica] = useState<ExperienciaField>({
    ...expInicial,
  });

  // Step 2
  const [sinExpPrivada, setSinExpPrivada] = useState(false);
  const [expPrivada, setExpPrivada] = useState<ExperienciaField>({
    ...expInicial,
  });

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const isLastStep = step === STEPS.length - 1;

  const validateStep0 = (): boolean => {
    const next: Step0Errors = {};
    if (!carrera) next.carrera = "Selecciona una carrera";
    if (!nivelEstudios) next.nivelEstudios = "Selecciona un nivel de estudios";
    if (ubicacion.length === 0)
      next.ubicacion = "Selecciona al menos un departamento";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleNext = async () => {
    if (step === 0 && !validateStep0()) return;

    if (isLastStep) {
      setSaving(true);
      setSaveError(null);
      try {
        await saveOnboardingData({
          carrera,
          nivelEstudios,
          expPublica: sinExpPublica ? expSinExperiencia : expPublica,
          expPrivada: sinExpPrivada ? expSinExperiencia : expPrivada,
          resumen,
          ubicacion,
        });
      } catch {
        setSaveError("Ocurrió un error al guardar. Intenta nuevamente.");
        setSaving(false);
      }
    } else {
      setStep((s) => s + 1);
    }
  };

  return (
    <section className="h-full flex items-center">
      <div className="max-w-lg w-full items-center mx-auto py-8 px-4 space-y-6">
        {/* ── Stepper header ── */}
        <div className="flex items-center justify-between">
          {STEPS.map((s, i) => {
            const Icon = s.icon;
            const done = i < step;
            const active = i === step;
            return (
              <div key={s.id} className="flex items-center gap-2 flex-1">
                <button
                  type="button"
                  onClick={() => i < step && setStep(i)}
                  className={cn(
                    "flex items-center gap-2 transition-all",
                    i < step
                      ? "cursor-pointer"
                      : "cursor-default pointer-events-none",
                  )}
                >
                  <span
                    className={cn(
                      "flex h-8 w-8 items-center justify-center rounded-full border-2 text-sm font-semibold transition-colors",
                      done &&
                        "border-primary bg-primary text-primary-foreground",
                      active && "border-primary text-primary bg-primary/10",
                      !done &&
                        !active &&
                        "border-muted-foreground/30 text-muted-foreground",
                    )}
                  >
                    {done ? (
                      <CheckIcon className="h-4 w-4" />
                    ) : (
                      <Icon className="h-4 w-4" />
                    )}
                  </span>
                  <span
                    className={cn(
                      "text-xs font-medium hidden sm:block",
                      active ? "text-foreground" : "text-muted-foreground",
                    )}
                  >
                    {s.label}
                  </span>
                </button>

                {i < STEPS.length - 1 && (
                  <div
                    className={cn(
                      "flex-1 h-px mx-2",
                      i < step ? "bg-primary" : "bg-border",
                    )}
                  />
                )}
              </div>
            );
          })}
        </div>

        {/* ── Card del step activo ── */}
        <Card>
          <CardContent className="pt-6 space-y-5">
            {/* STEP 0 — Formación + Ubicación + Resumen */}
            {step === 0 && (
              <>
                <div className="space-y-1">
                  <h3 className="font-semibold text-base">
                    Formación Académica
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Indica tu carrera, nivel de estudios, dónde quieres trabajar
                    y un resumen profesional.
                  </p>
                </div>

                {/* Carrera */}
                <div className="space-y-1.5">
                  <Label>
                    Carrera <span className="text-destructive">*</span>
                  </Label>
                  <Select
                    onValueChange={(v) => {
                      setCarrera(v);
                      setErrors((e) => ({ ...e, carrera: undefined }));
                    }}
                    value={carrera}
                  >
                    <SelectTrigger
                      className={cn(
                        "w-full",
                        errors.carrera && "border-destructive",
                      )}
                    >
                      <SelectValue placeholder="Selecciona tu carrera" />
                    </SelectTrigger>
                    <SelectContent>
                      {carreras.map((c) => (
                        <SelectItem key={c.value} value={c.value}>
                          {c.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.carrera && (
                    <p className="text-xs text-destructive">{errors.carrera}</p>
                  )}
                </div>

                {/* Nivel de Estudios */}
                <div className="space-y-1.5">
                  <Label>
                    Nivel de Estudios{" "}
                    <span className="text-destructive">*</span>
                  </Label>
                  <Select
                    onValueChange={(v) => {
                      setNivelEstudios(v);
                      setErrors((e) => ({ ...e, nivelEstudios: undefined }));
                    }}
                    value={nivelEstudios}
                  >
                    <SelectTrigger
                      className={cn(
                        "w-full",
                        errors.nivelEstudios && "border-destructive",
                      )}
                    >
                      <SelectValue placeholder="Selecciona tu nivel" />
                    </SelectTrigger>
                    <SelectContent>
                      {niveles.map((n) => (
                        <SelectItem key={n.value} value={n.value}>
                          {n.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.nivelEstudios && (
                    <p className="text-xs text-destructive">
                      {errors.nivelEstudios}
                    </p>
                  )}
                </div>

                {/* Departamentos */}
                <div className="space-y-1.5">
                  <Label>
                    ¿Dónde quieres trabajar?{" "}
                    <span className="text-destructive">*</span>
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Selecciona uno o más departamentos. Elige &quot;Todo el
                    país&quot; para ver empleos de cualquier región.
                  </p>
                  <DepartamentosSelect
                    departamentos={departamentos}
                    value={ubicacion}
                    onChange={(v) => {
                      setUbicacion(v);
                      setErrors((e) => ({ ...e, ubicacion: undefined }));
                    }}
                    error={errors.ubicacion}
                  />
                  {errors.ubicacion && (
                    <p className="text-xs text-destructive">
                      {errors.ubicacion}
                    </p>
                  )}
                </div>

                {/* Resumen */}
                <div className="space-y-1.5">
                  <Label>Resumen profesional</Label>
                  <p className="text-xs text-muted-foreground">
                    Describe brevemente tu perfil, logros y lo que buscas.
                  </p>
                  <Textarea
                    placeholder="Ej: Ingeniero de sistemas con 5 años de experiencia en el sector público…"
                    value={resumen}
                    onChange={(e) => setResumen(e.target.value)}
                    rows={4}
                    maxLength={600}
                  />
                  <p className="text-xs text-muted-foreground text-right">
                    {resumen.length}/600
                  </p>
                </div>
              </>
            )}

            {/* STEP 1 — Sector Público */}
            {step === 1 && (
              <>
                <div className="flex items-center gap-2">
                  <div className="space-y-1 flex-1">
                    <h3 className="font-semibold text-base">Sector Público</h3>
                    <p className="text-sm text-muted-foreground">
                      Experiencia en entidades del Estado.
                    </p>
                  </div>
                  <Badge variant="secondary">Público</Badge>
                </div>

                <div className="flex items-center gap-2">
                  <Checkbox
                    id="sin-exp-publica"
                    checked={sinExpPublica}
                    onCheckedChange={(v) => setSinExpPublica(!!v)}
                  />
                  <label
                    htmlFor="sin-exp-publica"
                    className="text-sm cursor-pointer select-none"
                  >
                    No tengo experiencia en el sector público
                  </label>
                </div>

                {!sinExpPublica && (
                  <>
                    <div className="space-y-2">
                      <Label>Experiencia General</Label>
                      <p className="text-xs text-muted-foreground">
                        ¿En qué áreas o funciones tienes experiencia?
                      </p>
                      <Textarea
                        placeholder="Ej: Gestión administrativa, atención al ciudadano, manejo de presupuesto público..."
                        value={expPublica.descripcion}
                        onChange={(e) =>
                          setExpPublica((p) => ({
                            ...p,
                            descripcion: e.target.value,
                          }))
                        }
                        rows={3}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Puesto Específico</Label>
                      <p className="text-xs text-muted-foreground">
                        Cargo concreto que desempeñaste.
                      </p>
                      <Input
                        placeholder="Ej: Analista de RRHH en MINSA"
                        value={expPublica.puesto}
                        onChange={(e) =>
                          setExpPublica((p) => ({
                            ...p,
                            puesto: e.target.value,
                          }))
                        }
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Años de experiencia</Label>
                      <Input
                        type="number"
                        min={0}
                        placeholder="0"
                        className="w-28"
                        value={expPublica.anios}
                        onChange={(e) =>
                          setExpPublica((p) => ({
                            ...p,
                            anios: e.target.value,
                          }))
                        }
                      />
                    </div>
                  </>
                )}

                {sinExpPublica && (
                  <p className="text-sm text-muted-foreground bg-muted rounded-md px-4 py-3">
                    Se registrará <strong>Sin Experiencia</strong> en el sector
                    público.
                  </p>
                )}
              </>
            )}

            {/* STEP 2 — Sector Privado */}
            {step === 2 && (
              <>
                <div className="flex items-center gap-2">
                  <div className="space-y-1 flex-1">
                    <h3 className="font-semibold text-base">Sector Privado</h3>
                    <p className="text-sm text-muted-foreground">
                      Experiencia en empresas privadas.
                    </p>
                  </div>
                  <Badge variant="outline">Privado</Badge>
                </div>

                <div className="flex items-center gap-2">
                  <Checkbox
                    id="sin-exp-privada"
                    checked={sinExpPrivada}
                    onCheckedChange={(v) => setSinExpPrivada(!!v)}
                  />
                  <label
                    htmlFor="sin-exp-privada"
                    className="text-sm cursor-pointer select-none"
                  >
                    No tengo experiencia en el sector privado
                  </label>
                </div>

                {!sinExpPrivada && (
                  <>
                    <div className="space-y-2">
                      <Label>Experiencia General</Label>
                      <p className="text-xs text-muted-foreground">
                        ¿En qué áreas o funciones tienes experiencia?
                      </p>
                      <Textarea
                        placeholder="Ej: Ventas, logística, desarrollo de software, gestión de proyectos..."
                        value={expPrivada.descripcion}
                        onChange={(e) =>
                          setExpPrivada((p) => ({
                            ...p,
                            descripcion: e.target.value,
                          }))
                        }
                        rows={3}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Puesto Específico</Label>
                      <p className="text-xs text-muted-foreground">
                        Cargo concreto que desempeñaste.
                      </p>
                      <Input
                        placeholder="Ej: Jefe de Proyectos en constructora"
                        value={expPrivada.puesto}
                        onChange={(e) =>
                          setExpPrivada((p) => ({
                            ...p,
                            puesto: e.target.value,
                          }))
                        }
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Años de experiencia</Label>
                      <Input
                        type="number"
                        min={0}
                        placeholder="0"
                        className="w-28"
                        value={expPrivada.anios}
                        onChange={(e) =>
                          setExpPrivada((p) => ({
                            ...p,
                            anios: e.target.value,
                          }))
                        }
                      />
                    </div>
                  </>
                )}

                {sinExpPrivada && (
                  <p className="text-sm text-muted-foreground bg-muted rounded-md px-4 py-3">
                    Se registrará <strong>Sin Experiencia</strong> en el sector
                    privado.
                  </p>
                )}
              </>
            )}
          </CardContent>
        </Card>

        {/* ── Navegación ── */}
        <div className="flex justify-between">
          <Button
            size={"lg"}
            variant="ghost"
            onClick={() => setStep((s) => s - 1)}
            disabled={step === 0 || saving}
          >
            <ChevronLeft className="h-4 w-4 mr-1" />
            Anterior
          </Button>

          <Button
            size={"lg"}
            className="cursor-pointer"
            onClick={handleNext}
            disabled={saving}
          >
            {saving ? (
              "Guardando..."
            ) : isLastStep ? (
              "Guardar perfil"
            ) : (
              <>
                Siguiente
                <ChevronRight className="h-4 w-4 ml-1" />
              </>
            )}
          </Button>
        </div>

        {saveError && (
          <p className="text-center text-xs text-destructive">{saveError}</p>
        )}

        <p className="text-center text-xs text-muted-foreground">
          Paso {step + 1} de {STEPS.length}
        </p>
      </div>
    </section>
  );
}

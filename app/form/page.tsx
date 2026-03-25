// src/components/perfil-form.tsx
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  CheckCircle2,
  GraduationCap,
  Building2,
  Briefcase,
  ChevronRight,
  ChevronLeft,
} from "lucide-react";

// ── datos ──────────────────────────────────────────────────────────────────────

const CARRERAS = [
  { value: "1", label: "ADMINISTRACION" },
  { value: "56", label: "ANTROPOLOGÍA" },
  { value: "86", label: "ARCHIVO" },
  { value: "52", label: "ARQUEOLOGÍA" },
  { value: "34", label: "ARQUITECTURA" },
  { value: "88", label: "BIBLIOTECOLOGÍA" },
  { value: "55", label: "BIOLOGÍA" },
  { value: "123", label: "CHOFER - CONDUCTOR" },
  { value: "135", label: "CIENCIAS MILITARES" },
  { value: "90", label: "CIENCIAS POLITICAS" },
  { value: "12", label: "COMPUTACION" },
  { value: "21", label: "COMUNICACIONES" },
  { value: "2", label: "CONTABILIDAD" },
  { value: "3", label: "DERECHO" },
  { value: "51", label: "DISEÑO GRÁFICO | AUDIOVISUAL" },
  { value: "5", label: "ECONOMIA | ING. ECONÓMICA" },
  { value: "4", label: "EDUCACION" },
  { value: "8", label: "ENFERMERIA" },
  { value: "48", label: "ESTADÍSTICA" },
  { value: "43", label: "FARMACIA | QUÍMICO FARMACEUTICO" },
  { value: "140", label: "FILOSOFÍA" },
  { value: "96", label: "FISIOTERAPIA Y REHABILITACION" },
  { value: "127", label: "GESTIÓN PÚBLICA" },
  { value: "117", label: "GINECOLOGIA" },
  { value: "71", label: "HISTORIA" },
  { value: "121", label: "INDUSTRIAS ALIMENTARIAS | ING. ALIMENTARIA" },
  { value: "73", label: "ING. AGROINDUSTRIAL" },
  { value: "37", label: "ING. AGRONÓMICA | AGRONOMIA" },
  { value: "113", label: "ING. AGRÍCOLA" },
  { value: "47", label: "ING. AMBIENTAL" },
  { value: "19", label: "ING. CIVIL" },
  { value: "110", label: "ING. DE MINAS" },
  { value: "18", label: "ING. DE SISTEMAS" },
  { value: "115", label: "ING. DE SOFTWARE" },
  { value: "87", label: "ING. DE TELECOMUNICACIONES | REDES" },
  { value: "39", label: "ING. DE TRANSPORTES" },
  { value: "111", label: "ING. ELECTRICA" },
  { value: "29", label: "ING. ELECTRÓNICA" },
  { value: "125", label: "ING. EMPRESARIAL" },
  { value: "68", label: "ING. FORESTAL" },
  { value: "27", label: "ING. FÍSICA" },
  { value: "119", label: "ING. GEOGRÁFICA | GEOGRAFÍA" },
  { value: "120", label: "ING. GEOLÓGICA | GEOLOGÍA" },
  { value: "15", label: "ING. INDUSTRIAL" },
  { value: "11", label: "ING. INFORMÁTICA" },
  { value: "41", label: "ING. MECATRÓNICA" },
  { value: "40", label: "ING. MECÁNICA" },
  { value: "78", label: "ING. METALÚRGICA" },
  { value: "59", label: "ING. PESQUERA" },
  { value: "109", label: "ING. PETROLERA" },
  { value: "49", label: "ING. QUÍMICA" },
  { value: "112", label: "ING. SANITARIA" },
  { value: "128", label: "INGENIERÍA COMERCIAL" },
  { value: "138", label: "INGENIERÍA DE HIGIENE Y SEGURIDAD INDUSTRIAL" },
  { value: "134", label: "INGENIERÍA DE MATERIALES" },
  { value: "136", label: "INGENIERÍA DE RECURSOS NATURALES RENOVABLES" },
  { value: "139", label: "INGENIERÍA DE SEGURIDAD INDUSTRIAL Y MINERA" },
  { value: "137", label: "INGENIERÍA DE SEGURIDAD Y SALUD EN EL TRABAJO" },
  { value: "132", label: "INGENIERÍA EN AGRONEGOCIOS" },
  { value: "105", label: "INGENIERÍA EN ENERGÍA" },
  { value: "133", label: "INGENIERÍA TEXTIL Y CONFECCIONES" },
  { value: "104", label: "LABORATORIO" },
  { value: "58", label: "LIMPIEZA" },
  { value: "129", label: "LITERATURA Y LINGUÍSTICA" },
  { value: "14", label: "MARKETING | PUBLICIDAD" },
  { value: "9", label: "MEDICINA" },
  { value: "67", label: "MEDICINA VETERINARIA" },
  { value: "17", label: "NEGOCIOS INTERNACIONALES" },
  { value: "45", label: "NUTRICIÓN" },
  { value: "61", label: "OBSTETRICIA" },
  { value: "10", label: "ODONTOLOGIA | DENTISTA" },
  { value: "20", label: "PERIODISMO" },
  { value: "31", label: "PSICOLOGÍA" },
  { value: "131", label: "RECURSOS HUMANOS" },
  { value: "114", label: "RELACIONES INDUSTRIALES" },
  { value: "126", label: "RELACIONES INTERNACIONALES" },
  { value: "124", label: "RELACIONES PÚBLICAS" },
  { value: "22", label: "SECRETARIA" },
  { value: "53", label: "SEGURIDAD | SERENAZGO" },
  { value: "63", label: "SOCIOLOGÍA" },
  { value: "60", label: "TOPOGRAFÍA" },
  { value: "81", label: "TRABAJO SOCIAL" },
  { value: "130", label: "TRADUCCIÓN E INTERPRETACIÓN" },
  { value: "7", label: "TURISMO | HOTELERIA" },
  { value: "65", label: "ZOOTECNIA | ING. ZOOTECNISTA" },
];

const NIVELES_ESTUDIOS = [
  { value: "1", label: "Personas con Primaria Completa" },
  { value: "2", label: "Personas con Secundaria Completa" },
  { value: "3", label: "Estudiantes Técnicos" },
  { value: "4", label: "Egresados Técnicos" },
  { value: "5", label: "Titulados Técnicos" },
  { value: "6", label: "Estudiantes Universitarios" },
  { value: "7", label: "Egresados Universitarios" },
  { value: "8", label: "Bachilleres" },
  { value: "9", label: "Titulado Universitarios" },
  { value: "10", label: "Estudios Pedagógicos" },
  { value: "11", label: "Miembros de las FF.AA. y PNP" },
];

// ── tipos ──────────────────────────────────────────────────────────────────────

interface ExperienciaField {
  descripcion: string;
  puesto: string;
  anios: string;
}

const expInicial: ExperienciaField = { descripcion: "", puesto: "", anios: "" };

// ── steps config ───────────────────────────────────────────────────────────────

const STEPS = [
  { id: 0, label: "Formación", icon: GraduationCap },
  { id: 1, label: "Sector Público", icon: Building2 },
  { id: 2, label: "Sector Privado", icon: Briefcase },
];

// ── componente ─────────────────────────────────────────────────────────────────

export default function Page() {
  const [step, setStep] = useState(0);
  const [carrera, setCarrera] = useState("");
  const [nivelEstudios, setNivelEstudios] = useState("");
  const [expPublica, setExpPublica] = useState<ExperienciaField>({
    ...expInicial,
  });
  const [expPrivada, setExpPrivada] = useState<ExperienciaField>({
    ...expInicial,
  });
  const [submitted, setSubmitted] = useState(false);

  const isLastStep = step === STEPS.length - 1;

  const handleNext = () => {
    if (isLastStep) {
      console.log({ carrera, nivelEstudios, expPublica, expPrivada });
      setSubmitted(true);
    } else {
      setStep((s) => s + 1);
    }
  };

  if (submitted) {
    return (
      <div className="max-w-lg mx-auto py-16 px-4 text-center space-y-4">
        <CheckCircle2 className="mx-auto h-12 w-12 text-green-500" />
        <h2 className="text-xl font-semibold">¡Perfil guardado!</h2>
        <p className="text-muted-foreground text-sm">
          Tu información ha sido registrada correctamente.
        </p>
        <Button
          variant="outline"
          onClick={() => {
            setStep(0);
            setSubmitted(false);
          }}
        >
          Editar perfil
        </Button>
      </div>
    );
  }

  return (
    <section className="">
      <div className="max-w-lg items-center mx-auto py-8 px-4 space-y-6">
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
                      <CheckCircle2 className="h-4 w-4" />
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

                {/* conector */}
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
            {/* STEP 0 — Formación */}
            {step === 0 && (
              <>
                <div className="space-y-1">
                  <h3 className="font-semibold text-base">
                    Formación Académica
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Indica tu carrera y nivel de estudios alcanzado.
                  </p>
                </div>

                <div className="space-y-2">
                  <Label>Carrera</Label>
                  <Select onValueChange={setCarrera} value={carrera}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecciona tu carrera" />
                    </SelectTrigger>
                    <SelectContent>
                      {CARRERAS.map((c) => (
                        <SelectItem key={c.value} value={c.value}>
                          {c.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Nivel de Estudios</Label>
                  <Select
                    onValueChange={setNivelEstudios}
                    value={nivelEstudios}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecciona tu nivel" />
                    </SelectTrigger>
                    <SelectContent>
                      {NIVELES_ESTUDIOS.map((n) => (
                        <SelectItem key={n.value} value={n.value}>
                          {n.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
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
                      setExpPublica((p) => ({ ...p, puesto: e.target.value }))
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
                      setExpPublica((p) => ({ ...p, anios: e.target.value }))
                    }
                  />
                </div>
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
                      setExpPrivada((p) => ({ ...p, puesto: e.target.value }))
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
                      setExpPrivada((p) => ({ ...p, anios: e.target.value }))
                    }
                  />
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* ── Navegación ── */}
        <div className="flex justify-between">
          <Button
            variant="ghost"
            onClick={() => setStep((s) => s - 1)}
            disabled={step === 0}
          >
            <ChevronLeft className="h-4 w-4 mr-1" />
            Anterior
          </Button>

          <Button onClick={handleNext}>
            {isLastStep ? (
              "Guardar perfil"
            ) : (
              <>
                Siguiente
                <ChevronRight className="h-4 w-4 ml-1" />
              </>
            )}
          </Button>
        </div>

        {/* ── Indicador de progreso ── */}
        <p className="text-center text-xs text-muted-foreground">
          Paso {step + 1} de {STEPS.length}
        </p>
      </div>
    </section>
  );
}

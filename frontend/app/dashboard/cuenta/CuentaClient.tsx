"use client";
import { useState, useTransition } from "react";
import type { User } from "@supabase/supabase-js";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { updateProfile } from "@/app/actions/profile";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DepartamentosSelect,
  type OpcionSelect,
} from "@/components/departamentos-select";
import {
  UserIcon,
  BriefcaseIcon,
  CreditCardIcon,
  PencilIcon,
  CheckIcon,
  XIcon,
  MapPinIcon,
  CalendarIcon,
  Loader2Icon,
} from "lucide-react";
import type { Database } from "@/types/supabase";

type Onboarding = Database["public"]["Tables"]["user_onboarding"]["Row"] | null;
type Subscription = Database["public"]["Tables"]["subscriptions"]["Row"] | null;

interface ExpField {
  puesto: string;
  anios: string;
  descripcion: string;
}

function parseExp(json: unknown): ExpField {
  if (json && typeof json === "object" && !Array.isArray(json)) {
    const e = json as Record<string, unknown>;
    return {
      puesto: String(e.puesto ?? ""),
      anios: String(e.anios ?? ""),
      descripcion: String(e.descripcion ?? ""),
    };
  }
  return { puesto: "", anios: "", descripcion: "" };
}

function SubscriptionBadge({ estado }: { estado: string }) {
  const map: Record<string, { label: string; className: string }> = {
    activo: {
      label: "Activa",
      className: "bg-green-50 text-green-700 border-green-200",
    },
    pendiente: {
      label: "Pendiente",
      className: "bg-yellow-50 text-yellow-700 border-yellow-200",
    },
    cancelado: {
      label: "Cancelada",
      className: "bg-orange-50 text-orange-700 border-orange-200",
    },
    suspendido: {
      label: "Suspendida",
      className: "bg-red-50 text-red-700 border-red-200",
    },
    inactivo: {
      label: "Inactiva",
      className: "bg-gray-50 text-gray-500 border-gray-200",
    },
  };
  const config = map[estado] ?? {
    label: estado,
    className: "bg-gray-50 text-gray-500 border-gray-200",
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${config.className}`}
    >
      {config.label}
    </span>
  );
}

export function CuentaClient({
  user,
  onboarding,
  subscription,
  carreras,
  niveles,
  departamentos,
}: {
  user: User;
  onboarding: Onboarding;
  subscription: Subscription;
  carreras: OpcionSelect[];
  niveles: OpcionSelect[];
  departamentos: OpcionSelect[];
}) {
  const [editing, setEditing] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [cancelling, setCancelling] = useState(false);

  const [carrera, setCarrera] = useState(onboarding?.carrera ?? "");
  const [nivelEstudios, setNivelEstudios] = useState(
    onboarding?.nivel_estudios ?? "",
  );
  const [resumen, setResumen] = useState(onboarding?.resumen ?? "");
  const [ubicacion, setUbicacion] = useState<string[]>(
    (onboarding?.ubicacion as string[] | null) ?? [],
  );
  const [expPublica, setExpPublica] = useState<ExpField>(
    parseExp(onboarding?.exp_publica),
  );
  const [expPrivada, setExpPrivada] = useState<ExpField>(
    parseExp(onboarding?.exp_privada),
  );

  const handleSave = () => {
    startTransition(async () => {
      try {
        console.log("[handleSave] Guardando perfil...", {
          carrera,
          nivelEstudios,
          resumen,
          ubicacion,
          expPublica,
          expPrivada,
        });
        await updateProfile({
          carrera,
          nivelEstudios,
          resumen,
          ubicacion,
          expPublica,
          expPrivada,
        });
        console.log("[handleSave] Perfil guardado correctamente");
        toast.success("Perfil actualizado");
        setEditing(false);
      } catch (err) {
        console.error("[handleSave] Error al guardar:", err);
        toast.error("Error al guardar");
      }
    });
  };

  const handleCancelSubscription = async () => {
    if (
      !confirm(
        "¿Estás seguro? Tu acceso continuará hasta el fin del período pagado.",
      )
    )
      return;
    setCancelling(true);
    try {
      const res = await fetch("/api/subscriptions/cancel", { method: "POST" });
      if (res.ok) {
        toast.success(
          "Suscripción cancelada. Tu acceso continúa hasta que venza.",
        );
        window.location.reload();
      } else {
        toast.error("No se pudo cancelar la suscripción");
      }
    } catch {
      toast.error("Error al cancelar");
    } finally {
      setCancelling(false);
    }
  };

  const handleCancel = () => {
    setCarrera(onboarding?.carrera ?? "");
    setNivelEstudios(onboarding?.nivel_estudios ?? "");
    setResumen(onboarding?.resumen ?? "");
    setUbicacion((onboarding?.ubicacion as string[] | null) ?? []);
    setExpPublica(parseExp(onboarding?.exp_publica));
    setExpPrivada(parseExp(onboarding?.exp_privada));
    setEditing(false);
  };

  const name = user.user_metadata?.full_name ?? user.email ?? "Usuario";
  const initials = name
    .split(" ")
    .slice(0, 2)
    .map((w: string) => w[0])
    .join("")
    .toUpperCase();

  return (
    <>
      {editing && (
        <div className="sm:hidden fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-200 px-4 py-3 flex gap-3 shadow-lg">
          <Button
            variant="outline"
            className="flex-1 gap-1.5 cursor-pointer"
            onClick={handleCancel}
            disabled={isPending}
          >
            <XIcon className="w-3.5 h-3.5" />
            Cancelar
          </Button>
          <Button
            className="flex-1 gap-1.5 cursor-pointer"
            onClick={handleSave}
            disabled={isPending}
          >
            <CheckIcon className="w-3.5 h-3.5" />
            {isPending ? "Guardando..." : "Guardar"}
          </Button>
        </div>
      )}
      <div className="px-4 lg:px-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 w-full gap-4">
          <div className="col-span-1 ">
            {/* Perfil de autenticación */}
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 mb-4">
              <div className="flex items-center gap-2 bg-primary -mx-5 -mt-5 px-5 py-3 rounded-t-xl mb-4">
                <UserIcon className="w-4 h-4 text-primary-foreground  font-black" />
                <h2 className="text-sm font-semibold text-primary-foreground">
                  Mi cuenta
                </h2>
              </div>
              <div className="flex items-center gap-4">
                <Avatar className="h-14 w-14 rounded-xl">
                  <AvatarImage src={user.user_metadata?.avatar_url} />
                  <AvatarFallback className="rounded-xl text-base font-semibold">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-semibold text-slate-900">{name}</p>
                  <p className="text-sm text-muted-foreground">{user.email}</p>
                </div>
              </div>
            </div>

            {/* Perfil profesional */}
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
              <div className="flex items-center justify-between bg-primary -mx-5 -mt-5 px-5 py-3 rounded-t-xl mb-4">
                <div className="flex items-center gap-2">
                  <BriefcaseIcon className="w-4 h-4 text-primary-foreground" />
                  <h2 className="text-sm font-semibold text-primary-foreground">
                    Perfil profesional
                  </h2>
                </div>
                {!editing ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="gap-1.5 h-8 cursor-pointer text-primary-foreground hover:bg-white/15 hover:text-primary-foreground"
                    onClick={() => setEditing(true)}
                  >
                    <PencilIcon className="w-3.5 h-3.5" />
                    Editar
                  </Button>
                ) : (
                  <div className="hidden sm:flex gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="gap-1.5 h-8 cursor-pointer text-primary-foreground hover:bg-white/15 hover:text-primary-foreground"
                      onClick={handleCancel}
                      disabled={isPending}
                    >
                      <XIcon className="w-3.5 h-3.5" />
                      Cancelar
                    </Button>
                    <Button
                      size="sm"
                      className="gap-1.5 h-8 cursor-pointer bg-white text-primary hover:bg-white/90"
                      onClick={handleSave}
                      disabled={isPending}
                    >
                      <CheckIcon className="w-3.5 h-3.5" />
                      {isPending ? "Guardando..." : "Guardar"}
                    </Button>
                  </div>
                )}
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">
                      Carrera
                    </Label>
                    {editing ? (
                      <Select value={carrera} onValueChange={setCarrera}>
                        <SelectTrigger className="h-8 text-sm w-full">
                          <SelectValue placeholder="Selecciona tu carrera" />
                        </SelectTrigger>
                        <SelectContent className="w-full">
                          {carreras.map((c) => (
                            <SelectItem
                              key={c.value}
                              value={c.value}
                              className="w-full"
                            >
                              {c.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <p className="text-sm text-slate-700">
                        {carreras.find((c) => c.value === carrera)?.label || (
                          <span className="text-muted-foreground italic">
                            Sin completar
                          </span>
                        )}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">
                      Nivel de estudios
                    </Label>
                    {editing ? (
                      <Select
                        value={nivelEstudios}
                        onValueChange={setNivelEstudios}
                      >
                        <SelectTrigger className="h-8 text-sm w-full">
                          <SelectValue
                            placeholder="Selecciona tu nivel"
                            className="w-full"
                          />
                        </SelectTrigger>
                        <SelectContent>
                          {niveles.map((n) => (
                            <SelectItem key={n.value} value={n.value}>
                              {n.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <p className="text-sm text-slate-700">
                        {niveles.find((n) => n.value === nivelEstudios)
                          ?.label || (
                          <span className="text-muted-foreground italic">
                            Sin completar
                          </span>
                        )}
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground flex items-center gap-1">
                    <MapPinIcon className="w-3 h-3" />
                    Ubicación
                  </Label>
                  {editing ? (
                    <DepartamentosSelect
                      departamentos={departamentos}
                      value={ubicacion}
                      onChange={setUbicacion}
                    />
                  ) : (
                    <p className="text-sm text-slate-700">
                      {ubicacion.length > 0 ? (
                        departamentos
                          .filter((d) => ubicacion.includes(d.value))
                          .map((d) => d.label)
                          .join(", ")
                      ) : (
                        <span className="text-muted-foreground italic">
                          Sin completar
                        </span>
                      )}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">
                    Resumen profesional
                  </Label>
                  {editing ? (
                    <Textarea
                      value={resumen}
                      onChange={(e) => setResumen(e.target.value)}
                      rows={3}
                      className="text-sm resize-none"
                    />
                  ) : (
                    <p className="text-sm text-slate-700 whitespace-pre-line">
                      {resumen || (
                        <span className="text-muted-foreground italic">
                          Sin completar
                        </span>
                      )}
                    </p>
                  )}
                </div>

                {/* Experiencia pública */}
                <div className="border-t border-gray-50 pt-4">
                  <p className="text-xs font-semibold text-slate-700 mb-3">
                    Experiencia en sector público
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-xs text-muted-foreground">
                        Puesto
                      </Label>
                      {editing ? (
                        <Input
                          value={expPublica.puesto}
                          onChange={(e) =>
                            setExpPublica((p) => ({
                              ...p,
                              puesto: e.target.value,
                            }))
                          }
                          className="h-8 text-sm"
                        />
                      ) : (
                        <p className="text-sm text-slate-700">
                          {expPublica.puesto || (
                            <span className="text-muted-foreground italic">
                              —
                            </span>
                          )}
                        </p>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs text-muted-foreground">
                        Años
                      </Label>
                      {editing ? (
                        <Input
                          value={expPublica.anios}
                          onChange={(e) =>
                            setExpPublica((p) => ({
                              ...p,
                              anios: e.target.value,
                            }))
                          }
                          className="h-8 text-sm"
                        />
                      ) : (
                        <p className="text-sm text-slate-700">
                          {expPublica.anios || (
                            <span className="text-muted-foreground italic">
                              —
                            </span>
                          )}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="space-y-1.5 mt-3">
                    <Label className="text-xs text-muted-foreground">
                      Descripción
                    </Label>
                    {editing ? (
                      <Textarea
                        value={expPublica.descripcion}
                        onChange={(e) =>
                          setExpPublica((p) => ({
                            ...p,
                            descripcion: e.target.value,
                          }))
                        }
                        rows={2}
                        className="text-sm resize-none"
                      />
                    ) : (
                      <p className="text-sm text-slate-700 whitespace-pre-line">
                        {expPublica.descripcion || (
                          <span className="text-muted-foreground italic">
                            —
                          </span>
                        )}
                      </p>
                    )}
                  </div>
                </div>

                {/* Experiencia privada */}
                <div className="border-t border-gray-50 pt-4">
                  <p className="text-xs font-semibold text-slate-700 mb-3">
                    Experiencia en sector privado
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-xs text-muted-foreground">
                        Puesto
                      </Label>
                      {editing ? (
                        <Input
                          value={expPrivada.puesto}
                          onChange={(e) =>
                            setExpPrivada((p) => ({
                              ...p,
                              puesto: e.target.value,
                            }))
                          }
                          className="h-8 text-sm"
                        />
                      ) : (
                        <p className="text-sm text-slate-700">
                          {expPrivada.puesto || (
                            <span className="text-muted-foreground italic">
                              —
                            </span>
                          )}
                        </p>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs text-muted-foreground">
                        Años
                      </Label>
                      {editing ? (
                        <Input
                          value={expPrivada.anios}
                          onChange={(e) =>
                            setExpPrivada((p) => ({
                              ...p,
                              anios: e.target.value,
                            }))
                          }
                          className="h-8 text-sm"
                        />
                      ) : (
                        <p className="text-sm text-slate-700">
                          {expPrivada.anios || (
                            <span className="text-muted-foreground italic">
                              —
                            </span>
                          )}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="space-y-1.5 mt-3">
                    <Label className="text-xs text-muted-foreground">
                      Descripción
                    </Label>
                    {editing ? (
                      <Textarea
                        value={expPrivada.descripcion}
                        onChange={(e) =>
                          setExpPrivada((p) => ({
                            ...p,
                            descripcion: e.target.value,
                          }))
                        }
                        rows={2}
                        className="text-sm resize-none"
                      />
                    ) : (
                      <p className="text-sm text-slate-700 whitespace-pre-line">
                        {expPrivada.descripcion || (
                          <span className="text-muted-foreground italic">
                            —
                          </span>
                        )}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="col-span-1 w-full">
            {/* Suscripción */}
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
              <div className="flex items-center gap-2 bg-primary -mx-5 -mt-5 px-5 py-3 rounded-t-xl mb-4">
                <CreditCardIcon className="w-4 h-4 text-primary-foreground" />
                <h2 className="text-sm font-semibold text-primary-foreground">
                  Suscripción
                </h2>
              </div>
              {subscription ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">
                      Estado
                    </span>
                    <SubscriptionBadge estado={subscription.estado} />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Plan</span>
                    <span className="text-sm font-medium text-slate-700 capitalize">
                      {subscription.tipo === "mensual"
                        ? "Mensual"
                        : subscription.tipo === "trimestral"
                          ? "Trimestral (3 meses)"
                          : subscription.tipo}
                    </span>
                  </div>
                  {!!(subscription as unknown as Record<string, unknown>)
                    .metodo_pago && (
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">
                        Método
                      </span>
                      <span className="text-sm font-medium text-slate-700">
                        {(subscription as unknown as Record<string, unknown>)
                          .metodo_pago === "tarjeta"
                          ? "Tarjeta (automático)"
                          : "Yape / Plin"}
                      </span>
                    </div>
                  )}
                  {subscription.monto && (
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">
                        Monto
                      </span>
                      <span className="text-sm font-medium text-slate-700">
                        {subscription.moneda ?? "PEN"} {subscription.monto}
                      </span>
                    </div>
                  )}
                  {subscription.fecha_inicio && (
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground flex items-center gap-1">
                        <CalendarIcon className="w-3 h-3" />
                        Desde
                      </span>
                      <span className="text-sm text-slate-700">
                        {new Date(subscription.fecha_inicio).toLocaleDateString(
                          "es-PE",
                        )}
                      </span>
                    </div>
                  )}
                  {subscription.fecha_expiracion && (
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground flex items-center gap-1">
                        <CalendarIcon className="w-3 h-3" />
                        {subscription.estado === "cancelado"
                          ? "Acceso hasta"
                          : "Próximo cobro"}
                      </span>
                      <span className="text-sm text-slate-700">
                        {new Date(
                          subscription.fecha_expiracion,
                        ).toLocaleDateString("es-PE")}
                      </span>
                    </div>
                  )}
                  {subscription.estado === "activo" && (
                    <div className="pt-2 border-t border-gray-50">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="w-full text-xs text-muted-foreground hover:text-destructive"
                        onClick={handleCancelSubscription}
                        disabled={cancelling}
                      >
                        {cancelling && (
                          <Loader2Icon className="w-3 h-3 mr-1.5 animate-spin" />
                        )}
                        Cancelar suscripción
                      </Button>
                    </div>
                  )}
                  {subscription.estado === "cancelado" && (
                    <p className="text-xs text-orange-600 pt-1">
                      Tu suscripción fue cancelada. El acceso continúa hasta la
                      fecha indicada.
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No tienes una suscripción activa.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

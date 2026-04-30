import { createSupabaseServerClient } from "@/lib/server";
import { CuentaClient } from "./CuentaClient";
import type { OpcionSelect } from "@/components/departamentos-select";

export default async function CuentaPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [
    { data: onboarding },
    { data: subscription },
    { data: carrerasData },
    { data: nivelesData },
    { data: deptosData },
  ] = await Promise.all([
    supabase.from("user_onboarding").select("*").eq("user_id", user!.id).maybeSingle(),
    supabase.from("subscriptions").select("*").eq("user_id", user!.id).order("created_at", { ascending: false }).limit(1).maybeSingle(),
    supabase.from("carreras").select("id, label").order("label", { ascending: true }),
    supabase.from("niveles_estudios").select("id, label").order("id", { ascending: true }),
    supabase.from("departamentos").select("codigo, label").order("codigo", { ascending: true }),
  ]);

  const carreras: OpcionSelect[] = (carrerasData ?? []).map((r) => ({ value: String(r.id), label: r.label }));
  const niveles: OpcionSelect[] = (nivelesData ?? []).map((r) => ({ value: String(r.id), label: r.label }));
  const departamentos: OpcionSelect[] = (deptosData ?? []).map((r) => ({ value: r.codigo, label: r.label }));

  return (
    <CuentaClient
      user={user!}
      onboarding={onboarding}
      subscription={subscription}
      carreras={carreras}
      niveles={niveles}
      departamentos={departamentos}
    />
  );
}

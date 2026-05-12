import { createSupabaseServerClient } from "@/lib/server";
import { ForYouClient } from "./ForYouClient";
import { getSavedIds } from "@/app/actions/favorites";

export default async function Page() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: convocatorias }, { data: onboardingData }, savedIds] =
    await Promise.all([
      supabase.rpc("get_convocatorias_servir"),
      supabase
        .from("user_onboarding")
        .select("*")
        .eq("user_id", user!.id)
        .maybeSingle(),
      getSavedIds(),
    ]);

  const jobs = (convocatorias ?? []).map((c) => ({
    id: c.id as string,
    titulo: c.puesto ?? "",
    entidad: c.entidad ?? "",
    ubicacion: c.departamento ?? null,
    sueldo: null as string | null,
    remuneracion: c.remuneracion ?? null,
    logo: null as string | null,
    fecha_limite: c.fecha_fin ? String(c.fecha_fin) : null,
    detalle_id: c.id as string,
  }));

  return (
    <ForYouClient
      initialJobs={jobs}
      onboardingData={onboardingData}
      initialSavedIds={savedIds}
    />
  );
}

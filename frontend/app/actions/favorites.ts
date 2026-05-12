"use server";
import { createSupabaseServerClient } from "@/lib/server";
import { revalidatePath } from "next/cache";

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

export async function toggleFavorite(detalle_id: string): Promise<{ saved: boolean }> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("No autenticado");

  const { data: existing } = await supabase
    .from("trabajos_guardados")
    .select("id")
    .eq("user_id", user.id)
    .eq("detalle_id", detalle_id)
    .maybeSingle();

  if (existing) {
    await supabase.from("trabajos_guardados").delete().eq("id", existing.id);
    revalidatePath("/dashboard/favs");
    return { saved: false };
  } else {
    await supabase
      .from("trabajos_guardados")
      .insert({ user_id: user.id, detalle_id });
    revalidatePath("/dashboard/favs");
    return { saved: true };
  }
}

export async function getSavedIds(): Promise<string[]> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data } = await supabase
    .from("trabajos_guardados")
    .select("detalle_id")
    .eq("user_id", user.id);

  return data?.map((r) => r.detalle_id) ?? [];
}

export async function getSavedJobs(): Promise<Job[]> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data: saved } = await supabase
    .from("trabajos_guardados")
    .select("detalle_id")
    .eq("user_id", user.id);

  if (!saved?.length) return [];

  const ids = saved.map((s) => s.detalle_id);

  const { data: convocatorias } = await supabase
    .from("convocatorias_servir")
    .select("id, puesto, entidad, departamento, remuneracion, fecha_fin")
    .in("id", ids);

  if (!convocatorias?.length) return [];

  return convocatorias.map((c) => ({
    id: c.id,
    titulo: c.puesto ?? "",
    entidad: c.entidad ?? "",
    ubicacion: c.departamento ?? null,
    sueldo: null,
    remuneracion: c.remuneracion ?? null,
    logo: null,
    fecha_limite: c.fecha_fin ? String(c.fecha_fin) : null,
    detalle_id: c.id,
  }));
}

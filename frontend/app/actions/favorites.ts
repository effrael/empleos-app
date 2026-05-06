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

  const detalleIds = saved.map((s) => s.detalle_id);

  const { data: detalles } = await supabase
    .from("detalles_trabajos")
    .select("id, trabajo_id, remuneracion, logo, fecha_limite")
    .in("id", detalleIds);

  if (!detalles?.length) return [];

  const trabajoIds = detalles.map((d) => d.trabajo_id);

  const { data: trabajos } = await supabase
    .from("trabajos_efrael")
    .select("id, titulo, entidad, ubicacion, sueldo")
    .in("id", trabajoIds);

  if (!trabajos?.length) return [];

  return detalles.map((det) => {
    const t = trabajos.find((t) => t.id === det.trabajo_id)!;
    return {
      id: t.id,
      titulo: t.titulo,
      entidad: t.entidad,
      ubicacion: t.ubicacion,
      sueldo: t.sueldo,
      remuneracion: det.remuneracion,
      logo: det.logo,
      fecha_limite: det.fecha_limite,
      detalle_id: det.id,
    };
  });
}

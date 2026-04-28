import { createSupabaseServerClient } from "@/lib/server";
import FormClient, { type OpcionSelect } from "./FormClient";

export default async function Page() {
  const supabase = await createSupabaseServerClient();

  const [{ data: carrerasData }, { data: nivelesData }, { data: deptosData }] =
    await Promise.all([
      supabase
        .from("carreras")
        .select("id, label")
        .order("label", { ascending: true }),
      supabase
        .from("niveles_estudios")
        .select("id, label")
        .order("id", { ascending: true }),
      supabase
        .from("departamentos")
        .select("codigo, label")
        .order("codigo", { ascending: true }),
    ]);

  const carreras: OpcionSelect[] = (carrerasData ?? []).map((r) => ({
    value: String(r.id),
    label: r.label,
  }));

  const niveles: OpcionSelect[] = (nivelesData ?? []).map((r) => ({
    value: String(r.id),
    label: r.label,
  }));

  const departamentos: OpcionSelect[] = (deptosData ?? []).map((r) => ({
    value: r.codigo,
    label: r.label,
  }));

  return (
    <FormClient
      carreras={carreras}
      niveles={niveles}
      departamentos={departamentos}
    />
  );
}

"use server";

import { createSupabaseServerClient } from "@/lib/server";
import { revalidatePath } from "next/cache";

interface ExpField {
  puesto: string;
  anios: string;
  descripcion: string;
}

interface ProfileData {
  carrera: string[];
  nivelEstudios: string[];
  expPublica: ExpField;
  expPrivada: ExpField;
  resumen: string;
  ubicacion: string[];
}

export async function updateProfile(data: ProfileData) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) throw new Error("No autenticado");

  {/**console.log("[updateProfile] Ejecutando upsert para user:", user.id, data); */ }

  const { error } = await supabase.from("user_onboarding").upsert(
    {
      user_id: user.id,
      carrera: data.carrera,
      nivel_estudios: data.nivelEstudios,
      exp_publica: data.expPublica as never,
      exp_privada: data.expPrivada as never,
      resumen: data.resumen,
      ubicacion: data.ubicacion,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );

  console.log("[updateProfile] Resultado upsert:", { error });

  if (error) throw new Error(error.message);

  revalidatePath("/dashboard/cuenta");
}

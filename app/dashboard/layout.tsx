// src/app/(dashboard)/layout.tsx
import { createSupabaseServerClient } from "@/lib/server";
import { redirect } from "next/navigation";
import { UserProvider } from "../contexts/UserContext";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createSupabaseServerClient(); // ← await aquí
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (!user || error) {
    redirect("/");
  }

  return <UserProvider user={user}>{children}</UserProvider>;
}

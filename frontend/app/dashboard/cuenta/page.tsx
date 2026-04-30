import { createSupabaseServerClient } from "@/lib/server";
import { CuentaClient } from "./CuentaClient";

export default async function CuentaPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: onboarding }, { data: subscription }] = await Promise.all([
    supabase
      .from("user_onboarding")
      .select("*")
      .eq("user_id", user!.id)
      .maybeSingle(),
    supabase
      .from("subscriptions")
      .select("*")
      .eq("user_id", user!.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  return (
    <CuentaClient user={user!} onboarding={onboarding} subscription={subscription} />
  );
}

import { createSupabaseServerClient } from "@/lib/server"
import { ForYouClient } from "./ForYouClient"
import { getSavedIds } from "@/app/actions/favorites"

export default async function Page() {
  const supabase = await createSupabaseServerClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const [{ data: jobs }, { data: onboardingData }, savedIds] = await Promise.all([
    supabase.rpc("get_jobs"),
    supabase
      .from("user_onboarding")
      .select("*")
      .eq("user_id", user!.id)
      .maybeSingle(),
    getSavedIds(),
  ])

  return (
    <ForYouClient
      initialJobs={jobs ?? []}
      onboardingData={onboardingData}
      initialSavedIds={savedIds}
    />
  )
}

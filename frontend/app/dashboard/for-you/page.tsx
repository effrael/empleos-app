import { createSupabaseServerClient } from "@/lib/server"
import { getJobs } from "@/lib/data"
import { ForYouClient } from "./ForYouClient"

export default async function Page() {
  const supabase = await createSupabaseServerClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const [jobs, { data: onboardingData }] = await Promise.all([
    getJobs(),
    supabase
      .from("user_onboarding")
      .select("*")
      .eq("user_id", user!.id)
      .maybeSingle(),
  ])

  return <ForYouClient initialJobs={jobs ?? []} onboardingData={onboardingData} />
}

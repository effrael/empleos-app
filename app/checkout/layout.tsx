import { OnboardingShell } from "@/components/layouts/OnboardingShell"

export default function CheckoutLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <OnboardingShell>{children}</OnboardingShell>
}

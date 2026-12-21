import { SignInModule } from "@/features/auth/sign-in-module";
import { DEMO_CUSTOMERS } from "@/server/transaction-source";
import { sanitizeReturnTo } from "@/utils/return-to";

export const metadata = { title: "Sign in · Spending Insights" };

// "Continue as guest" signs in the sample customer; the rest are listed.
const GUEST_DESCRIPTION = "sample customer";

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ returnTo?: string }>;
}) {
  const { returnTo } = await searchParams;
  const guest = DEMO_CUSTOMERS.find((c) => c.description === GUEST_DESCRIPTION);
  if (!guest) throw new Error("The demo customers have no sample customer.");

  return (
    <SignInModule
      guestCustomerId={guest.id}
      scenarios={DEMO_CUSTOMERS.filter((c) => c.id !== guest.id)}
      returnTo={sanitizeReturnTo(returnTo)}
    />
  );
}

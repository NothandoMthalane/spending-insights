import { SignInModule } from "@/features/auth/sign-in-module";
import { DEMO_CUSTOMERS, GUEST_CUSTOMER_ID } from "@/server/transaction-source";
import { sanitizeReturnTo } from "@/utils/return-to";

export const metadata = { title: "Sign in · Spending Insights" };

// "Continue as guest" signs in the sample customer; the rest are listed.
export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ returnTo?: string }>;
}) {
  const { returnTo } = await searchParams;

  return (
    <SignInModule
      guestCustomerId={GUEST_CUSTOMER_ID}
      scenarios={DEMO_CUSTOMERS.filter((c) => c.id !== GUEST_CUSTOMER_ID)}
      returnTo={sanitizeReturnTo(returnTo)}
    />
  );
}

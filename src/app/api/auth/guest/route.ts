import { buildSessionCookie, isSecureRequest } from "@/server/auth/cookie";
import { createSession } from "@/server/auth/session";
import { DEMO_CUSTOMERS } from "@/server/transaction-source";
import { sanitizeReturnTo } from "@/utils/return-to";

export async function POST(request: Request) {
  // A body that isn't a form is treated like an unknown customer, not a 500.
  const form = await request.formData().catch(() => new FormData());
  const customerId = form.get("customerId");
  const redirect = (path: string, cookie?: string) =>
    new Response(null, {
      status: 303,
      headers: {
        Location: new URL(path, request.url).toString(),
        ...(cookie ? { "Set-Cookie": cookie } : {}),
      },
    });

  // Only customers from the fixed list can be signed in.
  if (!DEMO_CUSTOMERS.some((customer) => customer.id === customerId)) {
    return redirect("/sign-in");
  }

  const token = await createSession(customerId as string);
  return redirect(
    sanitizeReturnTo(form.get("returnTo")),
    buildSessionCookie(token, isSecureRequest(request)),
  );
}

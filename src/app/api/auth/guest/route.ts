import { buildSessionCookie, isSecureRequest } from "@/server/auth/cookie";
import { createSession } from "@/server/auth/session";
import { DEMO_CUSTOMERS } from "@/server/transaction-source";
import { sanitizeReturnTo } from "@/utils/return-to";

export async function POST(request: Request) {
  const form = await request.formData().catch(() => new FormData());
  const customerId = form.get("customerId");
  const redirect = (path: string, cookie?: string) =>
    new Response(null, {
      status: 303,
      headers: {
        Location: path,
        ...(cookie ? { "Set-Cookie": cookie } : {}),
      },
    });

  if (!DEMO_CUSTOMERS.some((customer) => customer.id === customerId)) {
    return redirect("/sign-in");
  }

  const token = await createSession(customerId as string);
  return redirect(
    sanitizeReturnTo(form.get("returnTo")),
    buildSessionCookie(token, isSecureRequest(request)),
  );
}

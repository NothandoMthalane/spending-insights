import { PageNotFound } from "@/components/page-not-found";
import { AppLayout } from "@/layouts/app-layout/app-layout";

export const metadata = { title: "Page not found · Spending Insights" };

// The root not-found sits above the (app) layout, so it adds the menu itself.
// Signed-out visitors never reach it: the proxy sends them to sign-in first.
export default function NotFound() {
  return (
    <AppLayout>
      <PageNotFound />
    </AppLayout>
  );
}

import { PageNotFound } from "@/components/page-not-found";
import { AppLayout } from "@/layouts/app-layout/app-layout";

export const metadata = { title: "Page not found · Spending Insights" };

export default function NotFound() {
  return (
    <AppLayout>
      <PageNotFound />
    </AppLayout>
  );
}

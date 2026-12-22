import { OverviewModule } from "@/features/overview/overview-module";
import { PeriodControl } from "@/layouts/app-layout/period-control";

export const metadata = { title: "Overview · Spending Insights" };

// Features can't import layouts, so the page hands the period control to the
// module, which places it between the balance and the figures.
export default function OverviewPage() {
  return <OverviewModule periodControl={<PeriodControl />} />;
}

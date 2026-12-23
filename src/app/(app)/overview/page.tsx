import { OverviewModule } from "@/features/overview/overview-module";
import { PeriodControl } from "@/layouts/app-layout/period-control";

export const metadata = { title: "Overview · Spending Insights" };

export default function OverviewPage() {
  return <OverviewModule periodControl={<PeriodControl />} />;
}

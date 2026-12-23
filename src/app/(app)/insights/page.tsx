import { InsightsModule } from "@/features/insights/insights-module";
import { PeriodControl } from "@/layouts/app-layout/period-control";

export const metadata = { title: "Insights · Spending Insights" };

export default function InsightsPage() {
  return <InsightsModule periodControl={<PeriodControl />} />;
}

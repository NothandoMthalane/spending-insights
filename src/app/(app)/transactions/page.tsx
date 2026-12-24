import { TransactionsModule } from "@/features/transactions/transactions-module";
import { PeriodControl } from "@/layouts/app-layout/period-control";

export const metadata = { title: "Transactions · Spending Insights" };

export default function TransactionsPage() {
  return <TransactionsModule periodControl={<PeriodControl />} />;
}

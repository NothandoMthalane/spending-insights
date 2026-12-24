import { TransactionDetailsModule } from "@/features/transactions/transaction-details-module";

export const metadata = { title: "Transaction · Spending Insights" };

export default async function TransactionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <TransactionDetailsModule id={id} />;
}

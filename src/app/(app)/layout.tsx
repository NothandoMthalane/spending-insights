import { AppLayout } from "@/layouts/app-layout/app-layout";

export default function SignedInLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <AppLayout>{children}</AppLayout>;
}

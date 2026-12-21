import { AppLayout } from "@/layouts/app-layout/app-layout";

// Every signed-in page gets the menu. Sign-in sits outside this group.
export default function SignedInLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <AppLayout>{children}</AppLayout>;
}

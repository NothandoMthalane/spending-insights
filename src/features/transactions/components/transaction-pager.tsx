import Link from "next/link";
import { Button, buttonVariants } from "@/design-system/ui/button";
import type { TransactionPaging } from "../types";

function PageLink({ href, label }: { href: string | null; label: string }) {
  if (!href) return <Button disabled>{label}</Button>;
  return (
    <Link href={href} className={buttonVariants({ variant: "outline" })}>
      {label}
    </Link>
  );
}

export function TransactionPager({ paging }: { paging: TransactionPaging }) {
  if (!paging.previousHref && !paging.nextHref) return null;
  return (
    <nav
      aria-label="Transaction pages"
      className="mt-4 flex items-center justify-between gap-3"
    >
      <PageLink href={paging.previousHref} label="Previous" />
      <PageLink href={paging.nextHref} label="Next" />
    </nav>
  );
}

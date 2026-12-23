import {
  ArrowLeftRight,
  Banknote,
  Car,
  HandCoins,
  HeartPulse,
  House,
  Landmark,
  type LucideIcon,
  Repeat,
  ShoppingCart,
  User,
  Utensils,
} from "lucide-react";
import { CategoryIcon } from "@/design-system/ui/category-icon";

const ICONS: { [categoryId: string]: LucideIcon } = {
  groceries: ShoppingCart,
  household: House,
  transport: Car,
  "eating-out": Utensils,
  transfers: ArrowLeftRight,
  personal: User,
  medical: HeartPulse,
  fees: Landmark,
  loans: HandCoins,
  subscriptions: Repeat,
  income: Banknote,
};

export function CategoryAvatar({ categoryId }: { categoryId: string }) {
  return <CategoryIcon icon={ICONS[categoryId]} />;
}

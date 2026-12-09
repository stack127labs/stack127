import {
  Baby,
  Briefcase,
  Car,
  Clapperboard,
  Dumbbell,
  Gamepad2,
  GraduationCap,
  Hammer,
  Heart,
  Laptop,
  Newspaper,
  PawPrint,
  PiggyBank,
  Plane,
  Scissors,
  Shirt,
  type SketchIcon,
  Sprout,
  Tent,
  Trophy,
  Utensils,
} from "@/components/icons";
import type { AdNetworkNicheSlug } from "@/lib/ad-networks/niches";

/**
 * The one icon for each ad network niche, the same as stack127, so a niche looks the same on
 * every page. A new niche fails the type check until it gets an icon here.
 */
export const nicheIcons: Record<AdNetworkNicheSlug, SketchIcon> = {
  food: Utensils,
  "home-diy": Hammer,
  travel: Plane,
  parenting: Baby,
  "personal-finance": PiggyBank,
  "health-fitness": Dumbbell,
  "beauty-fashion": Shirt,
  gaming: Gamepad2,
  tech: Laptop,
  crafts: Scissors,
  pets: PawPrint,
  outdoors: Tent,
  gardening: Sprout,
  sports: Trophy,
  entertainment: Clapperboard,
  lifestyle: Heart,
  education: GraduationCap,
  automotive: Car,
  business: Briefcase,
  news: Newspaper,
};

/** A niche's icon, in the text color, hidden from screen readers (the name is always beside it). */
export function NicheIcon({ slug, className }: { slug: AdNetworkNicheSlug; className?: string }) {
  const Icon = nicheIcons[slug];
  return <Icon aria-hidden className={className} />;
}

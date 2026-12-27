import type { ComponentType } from "react";
import {
  ArrowLeft,
  Award,
  Backpack,
  BadgeCheck,
  BarChart3,
  Bell,
  BookOpen,
  Camera,
  CheckCircle2,
  ChevronRight,
  Crown,
  Forward,
  Frown,
  Gem,
  GraduationCap,
  HelpCircle,
  MessageCircle,
  MessageSquare,
  MoreHorizontal,
  Newspaper,
  Package,
  Presentation,
  Search,
  Settings,
  Share2,
  ThumbsUp,
  TrendingUp,
  Upload,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type FeedIconName =
  | "analytic"
  | "back-button"
  | "backpack"
  | "camera"
  | "chevron"
  | "coment"
  | "coment-2"
  | "face"
  | "insights-2"
  | "magnifying-glass"
  | "more"
  | "newspaper"
  | "notification"
  | "packaging"
  | "people"
  | "presentation-board"
  | "school-time"
  | "school-time-2"
  | "settings"
  | "share"
  | "share-2"
  | "upload"
  | "approved"
  | "check"
  | "clap"
  | "crown"
  | "excellence"
  | "luxury"
  | "question-mark";

type IconSpec = {
  icon: ComponentType<{ className?: string }>;
  color?: string;
};

const ICONS: Record<FeedIconName, IconSpec> = {
  analytic: { icon: BarChart3 },
  "back-button": { icon: ArrowLeft },
  backpack: { icon: Backpack },
  camera: { icon: Camera },
  chevron: { icon: ChevronRight },
  coment: { icon: MessageCircle },
  "coment-2": { icon: MessageSquare },
  face: { icon: Frown },
  "insights-2": { icon: TrendingUp },
  "magnifying-glass": { icon: Search },
  more: { icon: MoreHorizontal },
  newspaper: { icon: Newspaper },
  notification: { icon: Bell },
  packaging: { icon: Package },
  people: { icon: Users },
  "presentation-board": { icon: Presentation },
  "school-time": { icon: GraduationCap },
  "school-time-2": { icon: BookOpen },
  settings: { icon: Settings },
  share: { icon: Share2 },
  "share-2": { icon: Forward },
  upload: { icon: Upload },
  approved: { icon: BadgeCheck, color: "text-sky-500" },
  check: { icon: CheckCircle2, color: "text-emerald-500" },
  clap: { icon: ThumbsUp, color: "text-amber-500" },
  crown: { icon: Crown, color: "text-amber-500" },
  excellence: { icon: Award, color: "text-amber-500" },
  luxury: { icon: Gem, color: "text-sky-500" },
  "question-mark": { icon: HelpCircle },
};

/**
 * Project icon set backed by `lucide-react`. Size it with Tailwind
 * (`size-4`, `size-5` …). Decorative by default; pass `label` when the icon
 * is the only content of a control.
 */
export function FeedIcon({
  name,
  className,
  label,
}: {
  name: FeedIconName;
  className?: string;
  label?: string;
}) {
  const { icon: Icon, color } = ICONS[name];
  const a11y = label ? { role: "img", "aria-label": label } : { "aria-hidden": true };

  return (
    <span {...a11y} className={cn("inline-flex shrink-0 items-center justify-center", color)}>
      <Icon className={cn("size-4 shrink-0", className)} />
    </span>
  );
}

import {
  Clock3,
  Compass,
  Disc3,
  Heart,
  Home,
  Library,
  ListMusic,
  Music2,
  Plug,
  Search,
  Settings,
  TrendingUp,
  Users,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

export const primaryNavigation: NavItem[] = [
  { href: "/", label: "Home", icon: Home },
  { href: "/library", label: "Your Library", icon: Library },
  { href: "/search", label: "Search", icon: Search },
];

export const collectionNavigation: NavItem[] = [
  { href: "/songs", label: "All Songs", icon: Music2 },
  { href: "/albums", label: "Albums", icon: Disc3 },
  { href: "/artists", label: "Artists", icon: Users },
  { href: "/playlists", label: "Playlists", icon: ListMusic },
];

export const listeningNavigation: NavItem[] = [
  { href: "/favorites", label: "Favorites", icon: Heart },
  { href: "/recent", label: "Recently Played", icon: Clock3 },
  { href: "/most-played", label: "Most Played", icon: TrendingUp },
];

export const systemNavigation: NavItem[] = [
  { href: "/queue", label: "Queue", icon: ListMusic },
  { href: "/integrations", label: "Integrations", icon: Plug },
  { href: "/settings", label: "Settings", icon: Settings },
];

export const mobileNavigation: NavItem[] = [
  { href: "/", label: "Home", icon: Home },
  { href: "/library", label: "Library", icon: Library },
  { href: "/search", label: "Search", icon: Search },
  { href: "/playlists", label: "Playlists", icon: ListMusic },
  { href: "/settings", label: "Settings", icon: Settings },
];

export const quickAccess = [
  {
    href: "/songs",
    label: "All Songs",
    description: "Your complete collection",
    icon: Music2,
  },
  {
    href: "/favorites",
    label: "Favorites",
    description: "Tracks you love",
    icon: Heart,
  },
  {
    href: "/recent",
    label: "Recently Played",
    description: "Pick up where you left off",
    icon: Clock3,
  },
  {
    href: "/playlists",
    label: "Playlists",
    description: "Curated listening",
    icon: Compass,
  },
] as const;

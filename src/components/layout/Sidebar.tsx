"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Sparkles,
  Image as ImageIcon,
  Layers,
  Video,
  Type,
  FolderOpen,
  Bookmark,
  Building2,
} from "lucide-react";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/start", label: "Start", icon: Sparkles },
  { href: "/static", label: "Static Post", icon: ImageIcon },
  { href: "/carousel", label: "Carousel", icon: Layers },
  { href: "/video", label: "Video Kit", icon: Video },
  { href: "/caption", label: "Caption", icon: Type },
  { href: "/library", label: "Library", icon: FolderOpen },
  { href: "/templates", label: "Templates", icon: Bookmark },
  { href: "/brands", label: "Brands", icon: Building2 },
];

export function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="flex h-full w-full flex-col border-r bg-background md:w-60">
      <div className="px-5 py-5">
        <Link href="/dashboard" className="block">
          <p className="text-sm font-semibold tracking-tight">Content Studio</p>
          <p className="text-xs text-muted-foreground">The Coaching Dept.</p>
        </Link>
      </div>
      <nav className="flex-1 space-y-0.5 px-2 pb-4">
        {NAV.map((item) => {
          const Icon = item.icon;
          const active =
            pathname === item.href || (item.href !== "/dashboard" && pathname?.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors ${
                active
                  ? "bg-foreground text-background"
                  : "text-foreground hover:bg-muted"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="border-t px-5 py-3">
        <p className="text-xs text-muted-foreground">Phase 7 build</p>
      </div>
    </aside>
  );
}

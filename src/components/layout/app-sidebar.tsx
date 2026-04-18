"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Table2,
  BarChart3,
  GitBranch,
  ScrollText,
  ChevronLeft,
  ChevronRight,
  Droplets,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Separator } from "@/components/ui/separator";
import { useState } from "react";
import { logger } from "@/lib/store/log-store";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/data-entry", label: "Dateneingabe", icon: Table2 },
  { href: "/graph", label: "Diagramm", icon: BarChart3 },
  { href: "/dependencies", label: "Abhängigkeiten", icon: GitBranch },
  { href: "/logs", label: "System/Logs", icon: ScrollText },
] as const;

export function AppSidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <TooltipProvider delayDuration={200}>
      <aside
        className={cn(
          "relative flex flex-col border-r bg-card text-card-foreground transition-all duration-200",
          "z-50 h-full shrink-0",
          collapsed ? "w-16" : "w-56",
        )}
      >
        {/* Logo */}
        <div
          className={cn(
            "flex h-14 items-center border-b px-3 gap-2",
            collapsed && "justify-center px-0",
          )}
        >
          <Droplets className="h-6 w-6 shrink-0 text-primary" />
          {!collapsed && (
            <span className="font-semibold text-sm truncate">Liquiditätsplan</span>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 space-y-1 p-2">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            const item = (
              <Link
                key={href}
                href={href}
                onClick={() => logger.nav(`Navigation → ${label}`)}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                  "hover:bg-accent hover:text-accent-foreground",
                  active && "bg-primary/10 text-primary",
                  collapsed && "justify-center px-2",
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span className="truncate">{label}</span>}
              </Link>
            );

            if (collapsed) {
              return (
                <Tooltip key={href}>
                  <TooltipTrigger asChild>{item}</TooltipTrigger>
                  <TooltipContent side="right">{label}</TooltipContent>
                </Tooltip>
              );
            }
            return item;
          })}
        </nav>

        <Separator />

        {/* Collapse toggle */}
        <div className="p-2">
          <Button
            variant="ghost"
            size="icon"
            className="w-full h-8"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? "Sidebar aufklappen" : "Sidebar einklappen"}
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </Button>
        </div>
      </aside>
    </TooltipProvider>
  );
}

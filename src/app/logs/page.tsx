"use client";

import { PageHeader } from "@/components/layout/page-header";
import { useLogStore } from "@/lib/store/log-store";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Trash2 } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { format } from "date-fns";
import { de } from "date-fns/locale";
import type { LogLevel } from "@/lib/types";

const LEVEL_CONFIG: Record<LogLevel, { label: string; className: string }> = {
  info: { label: "Info", className: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200" },
  navigation: { label: "Nav", className: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200" },
  update: { label: "Update", className: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200" },
  warning: { label: "Warn", className: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200" },
  error: { label: "Fehler", className: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200" },
};

export default function LogsPage() {
  const { entries, clear } = useLogStore();

  return (
    <div className="flex flex-col h-full">
      <PageHeader
        title="System / Logs"
        description={`${entries.length} Einträge`}
        actions={
          entries.length > 0 && (
            <Button variant="outline" size="sm" onClick={clear}>
              <Trash2 className="h-4 w-4" />
              Löschen
            </Button>
          )
        }
      />

      <div className="flex-1 overflow-auto p-4">
        {entries.length === 0 ? (
          <div className="flex items-center justify-center h-64 text-sm text-muted-foreground">
            Noch keine Aktivität protokolliert.
          </div>
        ) : (
          <div className="space-y-1 font-mono text-xs">
            {entries.map((entry) => {
              const cfg = LEVEL_CONFIG[entry.level];
              return (
                <div
                  key={entry.id}
                  className="flex items-start gap-2 rounded px-3 py-1.5 hover:bg-muted/40"
                >
                  <span className="text-muted-foreground shrink-0 tabular-nums">
                    {format(new Date(entry.timestamp), "HH:mm:ss", { locale: de })}
                  </span>
                  <span
                    className={cn(
                      "inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-semibold shrink-0",
                      cfg.className,
                    )}
                  >
                    {cfg.label}
                  </span>
                  <span className="break-all leading-relaxed">{entry.message}</span>
                  {entry.meta && (
                    <span className="text-muted-foreground truncate">
                      {JSON.stringify(entry.meta)}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

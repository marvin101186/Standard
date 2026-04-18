"use client";

import { useMemo } from "react";
import { TrendingUp, TrendingDown, Wallet, Activity } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { useLiquidityStore } from "@/lib/store/liquidity-store";
import { computeMonthSummaries } from "@/lib/utils/aggregation";
import { formatEur, amountColorClass } from "@/lib/utils/formatting";
import { MONTHS } from "@/lib/types";
import { cn } from "@/lib/utils/cn";

function KpiCard({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
}: {
  title: string;
  value: string;
  subtitle?: string;
  icon: React.ElementType;
  trend?: "up" | "down" | "neutral";
}) {
  return (
    <div className="rounded-lg border bg-card p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          <p
            className={cn(
              "mt-1 text-2xl font-bold tabular-nums",
              trend === "up" && "text-emerald-600 dark:text-emerald-400",
              trend === "down" && "text-red-600 dark:text-red-400",
            )}
          >
            {value}
          </p>
          {subtitle && <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>}
        </div>
        <div className="rounded-md bg-primary/10 p-2">
          <Icon className="h-5 w-5 text-primary" />
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const getActivePlan = useLiquidityStore((s) => s.getActivePlan);
  const activeScenarioId = useLiquidityStore((s) => s.activeScenarioId);
  const plan = useLiquidityStore((s) => s.plan);

  const activePlan = getActivePlan();
  const summaries = useMemo(
    () => computeMonthSummaries(activePlan.categories, activePlan.manualStartingBalances),
    [activePlan],
  );

  const totalIncome = summaries.reduce((s, m) => s + m.totalIncome, 0);
  const totalExpense = summaries.reduce((s, m) => s + m.totalExpense, 0);
  const netChange = totalIncome - totalExpense;
  const finalBalance = summaries[11]?.endingBalance ?? 0;

  const activeScenario = plan.scenarios.find((s) => s.id === activeScenarioId);

  return (
    <div className="flex flex-col h-full">
      <PageHeader
        title="Dashboard"
        description={
          activeScenario
            ? `Szenario: ${activeScenario.name}`
            : "Übersicht · Hauptplan"
        }
      />

      <div className="flex-1 overflow-auto p-6 space-y-6">
        {/* KPIs */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <KpiCard
            title="Gesamteinnahmen"
            value={formatEur(totalIncome)}
            subtitle="Jahressumme"
            icon={TrendingUp}
            trend="up"
          />
          <KpiCard
            title="Gesamtausgaben"
            value={formatEur(totalExpense)}
            subtitle="Jahressumme"
            icon={TrendingDown}
            trend="down"
          />
          <KpiCard
            title="Jahres-Cashflow"
            value={formatEur(netChange)}
            subtitle="Einnahmen – Ausgaben"
            icon={Activity}
            trend={netChange >= 0 ? "up" : "down"}
          />
          <KpiCard
            title="Endsaldo (Dez)"
            value={formatEur(finalBalance)}
            subtitle="Kumulierter Saldo"
            icon={Wallet}
            trend={finalBalance >= 0 ? "up" : "down"}
          />
        </div>

        {/* Monthly overview table */}
        <div className="rounded-lg border bg-card shadow-sm overflow-hidden">
          <div className="border-b px-5 py-3">
            <h2 className="text-sm font-semibold">Monatliche Übersicht</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm tabular-nums">
              <thead>
                <tr className="border-b bg-muted/40">
                  <th className="px-4 py-2.5 text-left font-medium text-muted-foreground w-28">Monat</th>
                  <th className="px-4 py-2.5 text-right font-medium text-muted-foreground">Startsaldo</th>
                  <th className="px-4 py-2.5 text-right font-medium text-muted-foreground">Einzahlungen</th>
                  <th className="px-4 py-2.5 text-right font-medium text-muted-foreground">Auszahlungen</th>
                  <th className="px-4 py-2.5 text-right font-medium text-muted-foreground">Veränderung</th>
                  <th className="px-4 py-2.5 text-right font-medium text-muted-foreground">Endsaldo</th>
                </tr>
              </thead>
              <tbody>
                {summaries.map((m) => (
                  <tr key={m.monthIndex} className="border-b last:border-0 hover:bg-muted/20">
                    <td className="px-4 py-2 font-medium">{MONTHS[m.monthIndex]}</td>
                    <td className="px-4 py-2 text-right">{formatEur(m.startingBalance)}</td>
                    <td className="px-4 py-2 text-right text-emerald-600 dark:text-emerald-400">
                      {formatEur(m.totalIncome)}
                    </td>
                    <td className="px-4 py-2 text-right text-red-600 dark:text-red-400">
                      {formatEur(m.totalExpense)}
                    </td>
                    <td className={cn("px-4 py-2 text-right", amountColorClass(m.netChange))}>
                      {m.netChange >= 0 ? "+" : ""}
                      {formatEur(m.netChange)}
                    </td>
                    <td className={cn("px-4 py-2 text-right font-medium", amountColorClass(m.endingBalance))}>
                      {formatEur(m.endingBalance)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

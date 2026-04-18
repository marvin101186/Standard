"use client";

import { useMemo } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  LineChart,
  Line,
  ResponsiveContainer,
} from "recharts";
import { PageHeader } from "@/components/layout/page-header";
import { useLiquidityStore } from "@/lib/store/liquidity-store";
import { computeMonthSummaries } from "@/lib/utils/aggregation";
import { formatEur } from "@/lib/utils/formatting";
import { MONTHS } from "@/lib/types";

function EurTooltipFormatter(value: number) {
  return [formatEur(value), ""];
}

export default function GraphPage() {
  const getActivePlan = useLiquidityStore((s) => s.getActivePlan);
  const activePlan = getActivePlan();

  const summaries = useMemo(
    () => computeMonthSummaries(activePlan.categories, activePlan.manualStartingBalances),
    [activePlan],
  );

  const barData = summaries.map((m, i) => ({
    name: MONTHS[i],
    Einzahlungen: m.totalIncome,
    Auszahlungen: m.totalExpense,
  }));

  const lineData = summaries.map((m, i) => ({
    name: MONTHS[i],
    Endsaldo: m.endingBalance,
    Veränderung: m.netChange,
  }));

  return (
    <div className="flex flex-col h-full">
      <PageHeader
        title="Diagramm"
        description="Visuelle Darstellung des Liquiditätsverlaufs"
      />

      <div className="flex-1 overflow-auto p-6 space-y-8">
        {/* Bar chart: income vs. expense */}
        <div className="rounded-lg border bg-card p-5 shadow-sm">
          <h2 className="text-sm font-semibold mb-4">Einzahlungen vs. Auszahlungen</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={barData} margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis
                tickFormatter={(v: number) =>
                  new Intl.NumberFormat("de-DE", {
                    notation: "compact",
                    maximumFractionDigits: 0,
                  }).format(v)
                }
                tick={{ fontSize: 12 }}
              />
              <Tooltip formatter={EurTooltipFormatter} />
              <Legend />
              <Bar dataKey="Einzahlungen" fill="#10b981" radius={[3, 3, 0, 0]} />
              <Bar dataKey="Auszahlungen" fill="#ef4444" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Line chart: ending balance */}
        <div className="rounded-lg border bg-card p-5 shadow-sm">
          <h2 className="text-sm font-semibold mb-4">Saldo-Verlauf</h2>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={lineData} margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis
                tickFormatter={(v: number) =>
                  new Intl.NumberFormat("de-DE", {
                    notation: "compact",
                    maximumFractionDigits: 0,
                  }).format(v)
                }
                tick={{ fontSize: 12 }}
              />
              <Tooltip formatter={EurTooltipFormatter} />
              <Legend />
              <Line
                type="monotone"
                dataKey="Endsaldo"
                stroke="#3b82f6"
                strokeWidth={2}
                dot={{ r: 4 }}
                activeDot={{ r: 6 }}
              />
              <Line
                type="monotone"
                dataKey="Veränderung"
                stroke="#8b5cf6"
                strokeWidth={2}
                strokeDasharray="5 5"
                dot={{ r: 3 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

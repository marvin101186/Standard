"use client";

import { useMemo, useState } from "react";
import { Plus, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CategoryRow } from "./category-row";
import { useLiquidityStore } from "@/lib/store/liquidity-store";
import { computeMonthSummaries, getEffectiveValues } from "@/lib/utils/aggregation";
import { formatAmount } from "@/lib/utils/formatting";
import { amountColorClass } from "@/lib/utils/formatting";
import { MONTHS } from "@/lib/types";
import { cn } from "@/lib/utils/cn";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { CategoryType } from "@/lib/types";
import { toast } from "@/lib/hooks/use-toast";

export function LiquidityTable() {
  const store = useLiquidityStore();
  const activePlan = store.getActivePlan();

  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [newCatType, setNewCatType] = useState<CategoryType>("income");

  const summaries = useMemo(
    () => computeMonthSummaries(activePlan.categories, activePlan.manualStartingBalances),
    [activePlan],
  );

  const incomeCategories = activePlan.categories.filter((c) => c.type === "income");
  const expenseCategories = activePlan.categories.filter((c) => c.type === "expense");

  const incomeTotals = useMemo(() => {
    const totals = Array(12).fill(0);
    incomeCategories.forEach((c) => {
      getEffectiveValues(c).forEach((v, i) => { totals[i] += v; });
    });
    return totals;
  }, [incomeCategories]);

  const expenseTotals = useMemo(() => {
    const totals = Array(12).fill(0);
    expenseCategories.forEach((c) => {
      getEffectiveValues(c).forEach((v, i) => { totals[i] += v; });
    });
    return totals;
  }, [expenseCategories]);

  const handleAddCategory = () => {
    if (!newCatName.trim()) return;
    store.addRootCategory(newCatName.trim(), newCatType);
    toast({ title: "Kategorie hinzugefügt", description: newCatName.trim() });
    setNewCatName("");
    setAddDialogOpen(false);
  };

  const handlePrefill = () => {
    store.prefillFromDependencies();
    toast({ title: "Plan vorausgefüllt", description: "Abhängigkeiten wurden angewendet." });
  };

  const SummaryRow = ({
    label,
    values,
    className,
  }: {
    label: string;
    values: number[];
    className?: string;
  }) => (
    <tr className={cn("border-b font-semibold", className)}>
      <td className="sticky left-0 z-20 bg-inherit px-3 py-2 border-r text-sm whitespace-nowrap">
        {label}
      </td>
      {values.map((v, i) => (
        <td key={i} className="px-2 py-2 text-right text-sm tabular-nums">
          {formatAmount(v)}
        </td>
      ))}
      <td className="px-2 py-2 text-right text-sm tabular-nums font-bold">
        {formatAmount(values.reduce((s, v) => s + v, 0))}
      </td>
      <td className="sticky right-0 z-20 bg-inherit border-l" />
    </tr>
  );

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="flex items-center gap-2 px-4 py-2 border-b bg-background">
        <Button size="sm" onClick={() => setAddDialogOpen(true)}>
          <Plus className="h-4 w-4" />
          Kategorie
        </Button>
        <Button size="sm" variant="outline" onClick={handlePrefill}>
          <RefreshCw className="h-4 w-4" />
          Plan vorausfüllen
        </Button>
      </div>

      {/* Scrollable table */}
      <div className="flex-1 overflow-auto">
        <table className="w-max min-w-full border-collapse text-sm">
          <thead className="sticky top-0 z-30">
            <tr className="border-b bg-muted/80 backdrop-blur">
              <th className="sticky left-0 z-40 bg-muted/80 backdrop-blur px-3 py-2.5 text-left font-semibold border-r min-w-[200px]">
                Kategorie
              </th>
              {MONTHS.map((m) => (
                <th key={m} className="px-2 py-2.5 text-right font-semibold min-w-[90px]">
                  {m}
                </th>
              ))}
              <th className="px-2 py-2.5 text-right font-semibold min-w-[110px]">Gesamt</th>
              <th className="sticky right-0 z-40 bg-muted/80 backdrop-blur px-2 py-2.5 text-center font-semibold border-l min-w-[100px]">
                Aktionen
              </th>
            </tr>
          </thead>
          <tbody>
            {/* Starting balance row */}
            <tr className="border-b bg-blue-50/50 dark:bg-blue-950/20">
              <td className="sticky left-0 z-20 bg-blue-50/50 dark:bg-blue-950/20 px-3 py-2 border-r font-semibold text-sm">
                Startsaldo
              </td>
              {summaries.map((m, i) => (
                <td key={i} className="px-2 py-2 text-right text-sm tabular-nums font-medium">
                  {formatAmount(m.startingBalance)}
                </td>
              ))}
              <td className="px-2 py-2 text-right text-sm tabular-nums font-bold">—</td>
              <td className="sticky right-0 z-20 bg-blue-50/50 dark:bg-blue-950/20 border-l" />
            </tr>

            {/* Income section */}
            <tr className="bg-emerald-50/60 dark:bg-emerald-950/20 border-b">
              <td
                colSpan={15}
                className="sticky left-0 z-20 bg-emerald-50/60 dark:bg-emerald-950/20 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400"
              >
                Einzahlungen
              </td>
            </tr>
            {incomeCategories.map((cat) => (
              <CategoryRow
                key={cat.id}
                category={cat}
                onUpdateValue={store.updateValue}
                onRename={store.renameCategory}
                onDelete={store.deleteCategory}
                onAddSub={(parentId, name) => store.addSubCategory(parentId, name, "income")}
              />
            ))}
            <SummaryRow
              label="∑ Einzahlungen"
              values={incomeTotals}
              className="bg-emerald-50/30 dark:bg-emerald-950/10 text-emerald-700 dark:text-emerald-400"
            />

            {/* Expense section */}
            <tr className="bg-red-50/60 dark:bg-red-950/20 border-b">
              <td
                colSpan={15}
                className="sticky left-0 z-20 bg-red-50/60 dark:bg-red-950/20 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-red-700 dark:text-red-400"
              >
                Auszahlungen
              </td>
            </tr>
            {expenseCategories.map((cat) => (
              <CategoryRow
                key={cat.id}
                category={cat}
                onUpdateValue={store.updateValue}
                onRename={store.renameCategory}
                onDelete={store.deleteCategory}
                onAddSub={(parentId, name) => store.addSubCategory(parentId, name, "expense")}
              />
            ))}
            <SummaryRow
              label="∑ Auszahlungen"
              values={expenseTotals}
              className="bg-red-50/30 dark:bg-red-950/10 text-red-700 dark:text-red-400"
            />

            {/* Net change row */}
            <tr className="border-b font-bold">
              <td className="sticky left-0 z-20 bg-inherit px-3 py-2 border-r text-sm">
                Veränderung
              </td>
              {summaries.map((m, i) => (
                <td
                  key={i}
                  className={cn("px-2 py-2 text-right text-sm tabular-nums", amountColorClass(m.netChange))}
                >
                  {m.netChange >= 0 ? "+" : ""}
                  {formatAmount(m.netChange)}
                </td>
              ))}
              <td
                className={cn(
                  "px-2 py-2 text-right text-sm tabular-nums font-bold",
                  amountColorClass(summaries.reduce((s, m) => s + m.netChange, 0)),
                )}
              >
                {(() => {
                  const total = summaries.reduce((s, m) => s + m.netChange, 0);
                  return (total >= 0 ? "+" : "") + formatAmount(total);
                })()}
              </td>
              <td className="sticky right-0 z-20 bg-inherit border-l" />
            </tr>

            {/* Ending balance row */}
            <tr className="bg-blue-50/50 dark:bg-blue-950/20 font-bold">
              <td className="sticky left-0 z-20 bg-blue-50/50 dark:bg-blue-950/20 px-3 py-2 border-r text-sm">
                Endsaldo
              </td>
              {summaries.map((m, i) => (
                <td
                  key={i}
                  className={cn("px-2 py-2 text-right text-sm tabular-nums", amountColorClass(m.endingBalance))}
                >
                  {formatAmount(m.endingBalance)}
                </td>
              ))}
              <td
                className={cn(
                  "px-2 py-2 text-right text-sm tabular-nums font-bold",
                  amountColorClass(summaries[11]?.endingBalance ?? 0),
                )}
              >
                {formatAmount(summaries[11]?.endingBalance ?? 0)}
              </td>
              <td className="sticky right-0 z-20 bg-blue-50/50 dark:bg-blue-950/20 border-l" />
            </tr>
          </tbody>
        </table>
      </div>

      {/* Add category dialog */}
      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Neue Hauptkategorie</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Name</Label>
              <Input
                placeholder="z.B. Umsatzerlöse"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAddCategory()}
                autoFocus
              />
            </div>
            <div className="space-y-1.5">
              <Label>Typ</Label>
              <Select value={newCatType} onValueChange={(v) => setNewCatType(v as CategoryType)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="income">Einzahlung</SelectItem>
                  <SelectItem value="expense">Auszahlung</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddDialogOpen(false)}>Abbrechen</Button>
            <Button onClick={handleAddCategory} disabled={!newCatName.trim()}>Hinzufügen</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

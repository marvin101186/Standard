"use client";

import { useState } from "react";
import { Plus, Trash2, ArrowRight } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { useLiquidityStore } from "@/lib/store/liquidity-store";
import { getAllCategories, findCategory } from "@/lib/utils/aggregation";
import { toast } from "@/lib/hooks/use-toast";
import type { LiquidityDependency } from "@/lib/types";

export default function DependenciesPage() {
  const store = useLiquidityStore();
  const activePlan = store.getActivePlan();
  const allCats = getAllCategories(activePlan.categories);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({
    sourceCategoryId: "",
    targetCategoryId: "",
    percentage: "100",
    timingOffset: "0",
  });

  const handleAdd = () => {
    const { sourceCategoryId, targetCategoryId, percentage, timingOffset } = form;
    if (!sourceCategoryId || !targetCategoryId) return;
    if (sourceCategoryId === targetCategoryId) {
      toast({ title: "Fehler", description: "Quelle und Ziel müssen verschieden sein.", variant: "destructive" });
      return;
    }
    store.addDependency({
      sourceCategoryId,
      targetCategoryId,
      percentage: parseFloat(percentage) || 100,
      timingOffset: parseInt(timingOffset) || 0,
    });
    toast({ title: "Abhängigkeit hinzugefügt" });
    setDialogOpen(false);
    setForm({ sourceCategoryId: "", targetCategoryId: "", percentage: "100", timingOffset: "0" });
  };

  const depLabel = (dep: LiquidityDependency) => {
    const src = findCategory(activePlan.categories, dep.sourceCategoryId);
    const tgt = findCategory(activePlan.categories, dep.targetCategoryId);
    return {
      src: src?.name ?? dep.sourceCategoryId,
      tgt: tgt?.name ?? dep.targetCategoryId,
    };
  };

  return (
    <div className="flex flex-col h-full">
      <PageHeader
        title="Abhängige Kategorien"
        description="Definiere Rechenregeln zwischen Kategorien"
        actions={
          <Button size="sm" onClick={() => setDialogOpen(true)}>
            <Plus className="h-4 w-4" />
            Abhängigkeit
          </Button>
        }
      />

      <div className="flex-1 overflow-auto p-6">
        {store.dependencies.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-center text-muted-foreground gap-3">
            <p className="text-sm">Noch keine Abhängigkeiten definiert.</p>
            <Button variant="outline" size="sm" onClick={() => setDialogOpen(true)}>
              <Plus className="h-4 w-4" />
              Erste Abhängigkeit erstellen
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {store.dependencies.map((dep) => {
              const { src, tgt } = depLabel(dep);
              return (
                <div
                  key={dep.id}
                  className="flex items-center gap-3 rounded-lg border bg-card p-4 shadow-sm"
                >
                  <div className="flex-1 flex items-center gap-2 flex-wrap text-sm">
                    <span className="font-medium">{src}</span>
                    <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />
                    <span className="font-medium">{tgt}</span>
                    <Badge variant="secondary">{dep.percentage} %</Badge>
                    {dep.timingOffset !== 0 && (
                      <Badge variant="outline">
                        Offset: {dep.timingOffset > 0 ? "+" : ""}{dep.timingOffset} Monate
                      </Badge>
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 hover:text-destructive shrink-0"
                    onClick={() => store.removeDependency(dep.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              );
            })}
          </div>
        )}

        <div className="mt-6 rounded-lg border bg-muted/30 p-4 text-sm text-muted-foreground">
          <p className="font-medium mb-1">Wie funktioniert das?</p>
          <p>
            Über „Plan vorausfüllen" (Dateneingabe) wird die Regel angewendet:
            <br />
            <code className="text-xs bg-muted px-1 py-0.5 rounded">
              Ziel[Monat i] = Quelle[Monat i + Offset] × Prozentsatz / 100
            </code>
          </p>
          <p className="mt-2">
            Die berechneten Werte sind danach weiterhin manuell überschreibbar.
          </p>
        </div>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Neue Abhängigkeit</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Quellkategorie</Label>
              <Select
                value={form.sourceCategoryId}
                onValueChange={(v) => setForm((f) => ({ ...f, sourceCategoryId: v }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Quelle wählen…" />
                </SelectTrigger>
                <SelectContent>
                  {allCats.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Zielkategorie</Label>
              <Select
                value={form.targetCategoryId}
                onValueChange={(v) => setForm((f) => ({ ...f, targetCategoryId: v }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Ziel wählen…" />
                </SelectTrigger>
                <SelectContent>
                  {allCats.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Prozentsatz (%)</Label>
                <Input
                  type="number"
                  min={0}
                  step={0.5}
                  value={form.percentage}
                  onChange={(e) => setForm((f) => ({ ...f, percentage: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Zeitversatz (Monate)</Label>
                <Input
                  type="number"
                  step={1}
                  value={form.timingOffset}
                  onChange={(e) => setForm((f) => ({ ...f, timingOffset: e.target.value }))}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Abbrechen</Button>
            <Button
              onClick={handleAdd}
              disabled={!form.sourceCategoryId || !form.targetCategoryId}
            >
              Hinzufügen
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

"use client";

import { PageHeader } from "@/components/layout/page-header";
import { LiquidityTable } from "@/components/data-entry/liquidity-table";
import { useLiquidityStore } from "@/lib/store/liquidity-store";
import { Button } from "@/components/ui/button";
import { PlusCircle, Copy, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/lib/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useState } from "react";

export default function DataEntryPage() {
  const store = useLiquidityStore();
  const [scenarioDialogOpen, setScenarioDialogOpen] = useState(false);
  const [scenarioName, setScenarioName] = useState("");

  const activeScenario = store.plan.scenarios.find((s) => s.id === store.activeScenarioId);

  const handleCreateScenario = () => {
    if (!scenarioName.trim()) return;
    store.createScenario(scenarioName.trim());
    toast({ title: "Szenario erstellt", description: scenarioName.trim() });
    setScenarioName("");
    setScenarioDialogOpen(false);
  };

  return (
    <div className="flex flex-col h-full">
      <PageHeader
        title="Dateneingabe"
        description="Monatliche Liquiditätswerte bearbeiten"
        actions={
          <div className="flex items-center gap-2">
            {/* Scenario switcher */}
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => store.switchScenario(null)}
                className={`text-xs px-2 py-1 rounded border transition-colors ${
                  !store.activeScenarioId
                    ? "bg-primary text-primary-foreground border-primary"
                    : "hover:bg-muted border-input"
                }`}
              >
                Hauptplan
              </button>
              {store.plan.scenarios.map((s) => (
                <div key={s.id} className="flex items-center gap-0.5">
                  <button
                    onClick={() => store.switchScenario(s.id)}
                    className={`text-xs px-2 py-1 rounded border transition-colors ${
                      store.activeScenarioId === s.id
                        ? "bg-primary text-primary-foreground border-primary"
                        : "hover:bg-muted border-input"
                    }`}
                  >
                    {s.name}
                  </button>
                  <button
                    onClick={() => {
                      if (confirm(`Szenario "${s.name}" löschen?`)) store.deleteScenario(s.id);
                    }}
                    className="text-muted-foreground hover:text-destructive p-0.5"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
            <Button size="sm" variant="outline" onClick={() => setScenarioDialogOpen(true)}>
              <Copy className="h-3.5 w-3.5" />
              Szenario
            </Button>
            {activeScenario && (
              <Badge variant="secondary">{activeScenario.name}</Badge>
            )}
          </div>
        }
      />

      <div className="flex-1 overflow-hidden">
        <LiquidityTable />
      </div>

      <Dialog open={scenarioDialogOpen} onOpenChange={setScenarioDialogOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Szenario erstellen</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Kopiert den aktuellen Hauptplan in ein neues Szenario (z.B. „Best Case", „Plan B").
          </p>
          <Input
            placeholder="Szenario-Name…"
            value={scenarioName}
            onChange={(e) => setScenarioName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleCreateScenario()}
            autoFocus
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setScenarioDialogOpen(false)}>Abbrechen</Button>
            <Button onClick={handleCreateScenario} disabled={!scenarioName.trim()}>
              <PlusCircle className="h-4 w-4" />
              Erstellen
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

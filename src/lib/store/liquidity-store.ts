"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { v4 as uuidv4 } from "uuid";
import type {
  LiquidityCategory,
  LiquidityDependency,
  LiquidityPlanDocument,
  LiquidityScenario,
  CategoryType,
} from "@/lib/types";
import {
  updateCategoryValues,
  renameCategory,
  deleteCategory,
  addSubCategory,
} from "@/lib/utils/aggregation";
import { applyDependencies } from "@/lib/utils/dependency-calculator";
import { logger } from "./log-store";

// ---------------------------------------------------------------------------
// Default seed data
// ---------------------------------------------------------------------------

function makeLeaf(
  name: string,
  type: CategoryType,
  values: number[] = Array(12).fill(0),
): LiquidityCategory {
  return { id: uuidv4(), name, type, values, subCategories: [] };
}

function makeParent(
  name: string,
  type: CategoryType,
  children: LiquidityCategory[],
): LiquidityCategory {
  return { id: uuidv4(), name, type, values: Array(12).fill(0), subCategories: children };
}

const DEFAULT_PLAN: LiquidityPlanDocument = {
  categories: [
    makeParent("Einzahlungen", "income", [
      makeLeaf("Umsatzerlöse", "income"),
      makeLeaf("Sonstige Einzahlungen", "income"),
    ]),
    makeParent("Auszahlungen", "expense", [
      makeParent("Personalkosten", "expense", [
        makeLeaf("Löhne & Gehälter", "expense"),
        makeLeaf("Sozialabgaben", "expense"),
      ]),
      makeLeaf("Miete & Nebenkosten", "expense"),
      makeLeaf("Material & Wareneinkauf", "expense"),
      makeLeaf("Marketing & Vertrieb", "expense"),
      makeLeaf("Sonstige Ausgaben", "expense"),
    ]),
  ],
  manualStartingBalances: Array(12).fill(null),
  scenarios: [],
};

// ---------------------------------------------------------------------------
// Store interface
// ---------------------------------------------------------------------------

interface LiquidityStore {
  plan: LiquidityPlanDocument;
  dependencies: LiquidityDependency[];
  activeScenarioId: string | null;

  // --- Category CRUD ---
  addRootCategory: (name: string, type: CategoryType) => void;
  addSubCategory: (parentId: string, name: string, type: CategoryType) => void;
  renameCategory: (id: string, name: string) => void;
  deleteCategory: (id: string) => void;

  // --- Value editing ---
  updateValue: (categoryId: string, monthIndex: number, value: number) => void;
  updateStartingBalance: (monthIndex: number, value: number | null) => void;

  // --- Dependencies ---
  addDependency: (dep: Omit<LiquidityDependency, "id">) => void;
  updateDependency: (id: string, patch: Partial<Omit<LiquidityDependency, "id">>) => void;
  removeDependency: (id: string) => void;
  prefillFromDependencies: () => void;

  // --- Scenarios ---
  createScenario: (name: string) => void;
  deleteScenario: (id: string) => void;
  switchScenario: (id: string | null) => void;

  // --- Utilities ---
  resetToDefault: () => void;
  getActivePlan: () => LiquidityPlanDocument;
}

// ---------------------------------------------------------------------------
// Store implementation
// ---------------------------------------------------------------------------

export const useLiquidityStore = create<LiquidityStore>()(
  persist(
    (set, get) => ({
      plan: DEFAULT_PLAN,
      dependencies: [],
      activeScenarioId: null,

      // -----------------------------------------------------------------------
      getActivePlan: () => {
        const { plan, activeScenarioId } = get();
        if (!activeScenarioId) return plan;
        const scenario = plan.scenarios.find((s) => s.id === activeScenarioId);
        if (!scenario) return plan;
        return {
          ...plan,
          categories: scenario.categories,
          manualStartingBalances: scenario.manualStartingBalances,
        };
      },

      // -----------------------------------------------------------------------
      addRootCategory: (name, type) => {
        const newCat: LiquidityCategory = {
          id: uuidv4(),
          name,
          type,
          values: Array(12).fill(0),
          subCategories: [],
        };
        set((state) => {
          const updated = withActivePlan(state, (p) => ({
            ...p,
            categories: [...p.categories, newCat],
          }));
          logger.update(`Kategorie hinzugefügt: "${name}" (${type})`);
          return updated;
        });
      },

      addSubCategory: (parentId, name, type) => {
        const newCat: LiquidityCategory = {
          id: uuidv4(),
          name,
          type,
          values: Array(12).fill(0),
          subCategories: [],
        };
        set((state) => {
          const updated = withActivePlan(state, (p) => ({
            ...p,
            categories: addSubCategory(p.categories, parentId, newCat),
          }));
          logger.update(`Unterkategorie hinzugefügt: "${name}" unter ${parentId}`);
          return updated;
        });
      },

      renameCategory: (id, name) => {
        set((state) => {
          const updated = withActivePlan(state, (p) => ({
            ...p,
            categories: renameCategory(p.categories, id, name),
          }));
          logger.update(`Kategorie umbenannt: ${id} → "${name}"`);
          return updated;
        });
      },

      deleteCategory: (id) => {
        set((state) => {
          const updated = withActivePlan(state, (p) => ({
            ...p,
            categories: deleteCategory(p.categories, id),
          }));
          logger.update(`Kategorie gelöscht: ${id}`);
          return updated;
        });
      },

      // -----------------------------------------------------------------------
      updateValue: (categoryId, monthIndex, value) => {
        set((state) => {
          const updated = withActivePlan(state, (p) => ({
            ...p,
            categories: updateCategoryValues(p.categories, categoryId, monthIndex, value),
          }));
          logger.update(`Wert geändert: ${categoryId}[${monthIndex}] = ${value}`);
          return updated;
        });
      },

      updateStartingBalance: (monthIndex, value) => {
        set((state) => {
          const updated = withActivePlan(state, (p) => {
            const balances = [...p.manualStartingBalances];
            balances[monthIndex] = value;
            return { ...p, manualStartingBalances: balances };
          });
          logger.update(`Startsaldo Monat ${monthIndex + 1} = ${value ?? "auto"}`);
          return updated;
        });
      },

      // -----------------------------------------------------------------------
      addDependency: (dep) => {
        const newDep: LiquidityDependency = { id: uuidv4(), ...dep };
        set((state) => {
          logger.update(
            `Abhängigkeit hinzugefügt: ${dep.sourceCategoryId} → ${dep.targetCategoryId}`,
          );
          return { dependencies: [...state.dependencies, newDep] };
        });
      },

      updateDependency: (id, patch) => {
        set((state) => ({
          dependencies: state.dependencies.map((d) =>
            d.id === id ? { ...d, ...patch } : d,
          ),
        }));
      },

      removeDependency: (id) => {
        set((state) => {
          logger.update(`Abhängigkeit entfernt: ${id}`);
          return { dependencies: state.dependencies.filter((d) => d.id !== id) };
        });
      },

      prefillFromDependencies: () => {
        set((state) => {
          const updated = withActivePlan(state, (p) => ({
            ...p,
            categories: applyDependencies(p.categories, state.dependencies),
          }));
          logger.update("Plan aus Abhängigkeiten vorausgefüllt");
          return updated;
        });
      },

      // -----------------------------------------------------------------------
      createScenario: (name) => {
        const { plan } = get();
        const scenario: LiquidityScenario = {
          id: uuidv4(),
          name,
          categories: JSON.parse(JSON.stringify(plan.categories)),
          manualStartingBalances: [...plan.manualStartingBalances],
          createdAt: new Date().toISOString(),
        };
        set((state) => {
          logger.update(`Szenario erstellt: "${name}"`);
          return {
            plan: { ...state.plan, scenarios: [...state.plan.scenarios, scenario] },
            activeScenarioId: scenario.id,
          };
        });
      },

      deleteScenario: (id) => {
        set((state) => {
          logger.update(`Szenario gelöscht: ${id}`);
          return {
            plan: {
              ...state.plan,
              scenarios: state.plan.scenarios.filter((s) => s.id !== id),
            },
            activeScenarioId:
              state.activeScenarioId === id ? null : state.activeScenarioId,
          };
        });
      },

      switchScenario: (id) => {
        logger.nav(`Szenario gewechselt: ${id ?? "Hauptplan"}`);
        set({ activeScenarioId: id });
      },

      // -----------------------------------------------------------------------
      resetToDefault: () => {
        logger.warn("Plan auf Standard zurückgesetzt");
        set({ plan: DEFAULT_PLAN, dependencies: [], activeScenarioId: null });
      },
    }),
    {
      name: "liquidity-plan-v1",
      storage: createJSONStorage(() => localStorage),
    },
  ),
);

// ---------------------------------------------------------------------------
// Helper: apply a patch to either the main plan or the active scenario
// ---------------------------------------------------------------------------

function withActivePlan(
  state: LiquidityStore,
  patch: (p: LiquidityPlanDocument) => LiquidityPlanDocument,
): Partial<LiquidityStore> {
  const { plan, activeScenarioId } = state;

  if (!activeScenarioId) {
    return { plan: patch(plan) };
  }

  return {
    plan: {
      ...plan,
      scenarios: plan.scenarios.map((s) => {
        if (s.id !== activeScenarioId) return s;
        const patched = patch({
          ...plan,
          categories: s.categories,
          manualStartingBalances: s.manualStartingBalances,
        });
        return {
          ...s,
          categories: patched.categories,
          manualStartingBalances: patched.manualStartingBalances,
        };
      }),
    },
  };
}

import type { LiquidityCategory, MonthSummary } from "@/lib/types";

/** Returns true if the category has no children (leaf node). */
export function isLeaf(cat: LiquidityCategory): boolean {
  return cat.subCategories.length === 0;
}

/** Recursively compute the effective 12-month values for a category.
 *  Leaf nodes return their own values; parent nodes sum their children. */
export function getEffectiveValues(cat: LiquidityCategory): number[] {
  if (isLeaf(cat)) return [...cat.values];

  return cat.subCategories.reduce<number[]>(
    (acc, child) => {
      const childVals = getEffectiveValues(child);
      return acc.map((v, i) => v + childVals[i]);
    },
    Array(12).fill(0),
  );
}

/** Find a category by id, searching recursively. */
export function findCategory(
  categories: LiquidityCategory[],
  id: string,
): LiquidityCategory | undefined {
  for (const cat of categories) {
    if (cat.id === id) return cat;
    const found = findCategory(cat.subCategories, id);
    if (found) return found;
  }
  return undefined;
}

/** Return all leaf categories in depth-first order. */
export function getLeafCategories(
  categories: LiquidityCategory[],
): LiquidityCategory[] {
  return categories.flatMap((cat) =>
    isLeaf(cat) ? [cat] : getLeafCategories(cat.subCategories),
  );
}

/** Return all categories in depth-first order (parents and leaves). */
export function getAllCategories(
  categories: LiquidityCategory[],
): LiquidityCategory[] {
  return categories.flatMap((cat) => [
    cat,
    ...getAllCategories(cat.subCategories),
  ]);
}

/** Compute 12-month cash-flow summaries given categories and optional
 *  per-month starting-balance overrides (null = auto-carry-forward). */
export function computeMonthSummaries(
  categories: LiquidityCategory[],
  manualStartingBalances: (number | null)[],
): MonthSummary[] {
  const incomeCategories = categories.filter((c) => c.type === "income");
  const expenseCategories = categories.filter((c) => c.type === "expense");

  const summaries: MonthSummary[] = [];
  let carryBalance = 0;

  for (let i = 0; i < 12; i++) {
    const startingBalance = manualStartingBalances[i] ?? carryBalance;

    const totalIncome = incomeCategories.reduce(
      (sum, cat) => sum + getEffectiveValues(cat)[i],
      0,
    );
    const totalExpense = expenseCategories.reduce(
      (sum, cat) => sum + getEffectiveValues(cat)[i],
      0,
    );

    const netChange = totalIncome - totalExpense;
    const endingBalance = startingBalance + netChange;

    summaries.push({
      monthIndex: i,
      startingBalance,
      totalIncome,
      totalExpense,
      netChange,
      endingBalance,
    });

    carryBalance = endingBalance;
  }

  return summaries;
}

/** Immutably update a category's values at a given path of ids. */
export function updateCategoryValues(
  categories: LiquidityCategory[],
  targetId: string,
  monthIndex: number,
  value: number,
): LiquidityCategory[] {
  return categories.map((cat) => {
    if (cat.id === targetId) {
      const newValues = [...cat.values];
      newValues[monthIndex] = value;
      return { ...cat, values: newValues };
    }
    if (cat.subCategories.length > 0) {
      return {
        ...cat,
        subCategories: updateCategoryValues(
          cat.subCategories,
          targetId,
          monthIndex,
          value,
        ),
      };
    }
    return cat;
  });
}

/** Immutably rename a category. */
export function renameCategory(
  categories: LiquidityCategory[],
  targetId: string,
  name: string,
): LiquidityCategory[] {
  return categories.map((cat) => {
    if (cat.id === targetId) return { ...cat, name };
    if (cat.subCategories.length > 0)
      return {
        ...cat,
        subCategories: renameCategory(cat.subCategories, targetId, name),
      };
    return cat;
  });
}

/** Immutably delete a category (and all its children). */
export function deleteCategory(
  categories: LiquidityCategory[],
  targetId: string,
): LiquidityCategory[] {
  return categories
    .filter((cat) => cat.id !== targetId)
    .map((cat) => ({
      ...cat,
      subCategories: deleteCategory(cat.subCategories, targetId),
    }));
}

/** Immutably add a sub-category under parentId, or at root level if no parentId. */
export function addSubCategory(
  categories: LiquidityCategory[],
  parentId: string,
  newCat: LiquidityCategory,
): LiquidityCategory[] {
  return categories.map((cat) => {
    if (cat.id === parentId) {
      return { ...cat, subCategories: [...cat.subCategories, newCat] };
    }
    if (cat.subCategories.length > 0) {
      return {
        ...cat,
        subCategories: addSubCategory(cat.subCategories, parentId, newCat),
      };
    }
    return cat;
  });
}

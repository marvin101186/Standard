import type { LiquidityCategory, LiquidityDependency } from "@/lib/types";
import { findCategory, getEffectiveValues } from "./aggregation";

/**
 * Apply all dependency rules to the category tree.
 * Returns a new (immutable) category array with prefilled values.
 *
 * Rule: target[month] = source[month + offset] * percentage / 100
 * Clamps source index to [0, 11].
 */
export function applyDependencies(
  categories: LiquidityCategory[],
  dependencies: LiquidityDependency[],
): LiquidityCategory[] {
  let result = categories.map((c) => cloneCategory(c));

  for (const dep of dependencies) {
    const source = findCategory(result, dep.sourceCategoryId);
    if (!source) continue;

    const sourceValues = getEffectiveValues(source);
    const newValues: number[] = Array(12)
      .fill(0)
      .map((_, i) => {
        const srcIdx = Math.max(0, Math.min(11, i + dep.timingOffset));
        return (sourceValues[srcIdx] * dep.percentage) / 100;
      });

    result = patchLeafValues(result, dep.targetCategoryId, newValues);
  }

  return result;
}

function cloneCategory(cat: LiquidityCategory): LiquidityCategory {
  return {
    ...cat,
    values: [...cat.values],
    subCategories: cat.subCategories.map(cloneCategory),
  };
}

function patchLeafValues(
  categories: LiquidityCategory[],
  targetId: string,
  newValues: number[],
): LiquidityCategory[] {
  return categories.map((cat) => {
    if (cat.id === targetId) {
      return { ...cat, values: newValues };
    }
    if (cat.subCategories.length > 0) {
      return {
        ...cat,
        subCategories: patchLeafValues(cat.subCategories, targetId, newValues),
      };
    }
    return cat;
  });
}

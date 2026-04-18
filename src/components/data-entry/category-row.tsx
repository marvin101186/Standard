"use client";

import { useState } from "react";
import { ChevronRight, ChevronDown, Plus, Pencil, Trash2, Check, X } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ValueCell } from "./value-cell";
import { getEffectiveValues, isLeaf } from "@/lib/utils/aggregation";
import { formatAmount } from "@/lib/utils/formatting";
import type { LiquidityCategory } from "@/lib/types";

interface CategoryRowProps {
  category: LiquidityCategory;
  depth?: number;
  onUpdateValue: (id: string, monthIdx: number, value: number) => void;
  onRename: (id: string, name: string) => void;
  onDelete: (id: string) => void;
  onAddSub: (parentId: string, name: string) => void;
}

export function CategoryRow({
  category,
  depth = 0,
  onUpdateValue,
  onRename,
  onDelete,
  onAddSub,
}: CategoryRowProps) {
  const [open, setOpen] = useState(true);
  const [renaming, setRenaming] = useState(false);
  const [nameInput, setNameInput] = useState(category.name);
  const [addingChild, setAddingChild] = useState(false);
  const [childName, setChildName] = useState("");

  const leaf = isLeaf(category);
  const effectiveValues = getEffectiveValues(category);
  const annualTotal = effectiveValues.reduce((s, v) => s + v, 0);

  const commitRename = () => {
    if (nameInput.trim()) onRename(category.id, nameInput.trim());
    setRenaming(false);
  };

  const commitAddChild = () => {
    if (childName.trim()) {
      onAddSub(category.id, childName.trim());
      setChildName("");
    }
    setAddingChild(false);
  };

  return (
    <>
      <tr
        className={cn(
          "group border-b hover:bg-muted/20 transition-colors",
          !leaf && "bg-muted/10 font-medium",
        )}
      >
        {/* Sticky category column */}
        <td
          className="sticky left-0 z-20 bg-inherit px-2 py-1.5 whitespace-nowrap border-r"
          style={{ minWidth: 200, maxWidth: 260 }}
        >
          <div className="flex items-center gap-1" style={{ paddingLeft: depth * 16 }}>
            {!leaf ? (
              <button
                onClick={() => setOpen((v) => !v)}
                className="p-0.5 rounded hover:bg-muted"
              >
                {open ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
              </button>
            ) : (
              <span className="w-5 inline-block" />
            )}
            {renaming ? (
              <div className="flex items-center gap-1 flex-1">
                <Input
                  className="h-6 text-xs py-0 px-1"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") commitRename();
                    if (e.key === "Escape") setRenaming(false);
                  }}
                  autoFocus
                />
                <button onClick={commitRename} className="text-emerald-600 hover:text-emerald-700">
                  <Check className="h-3.5 w-3.5" />
                </button>
                <button onClick={() => setRenaming(false)} className="text-muted-foreground hover:text-foreground">
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <span className="text-sm truncate flex-1">{category.name}</span>
            )}
          </div>
        </td>

        {/* Monthly value cells */}
        {effectiveValues.map((val, i) => (
          <td key={i} className="px-1 py-1 min-w-[90px] text-right">
            <ValueCell
              value={val}
              readOnly={!leaf}
              onChange={(v) => onUpdateValue(category.id, i, v)}
            />
          </td>
        ))}

        {/* Annual total */}
        <td className="px-2 py-1 text-right font-semibold tabular-nums text-sm min-w-[110px]">
          {formatAmount(annualTotal)}
        </td>

        {/* Sticky action column */}
        <td className="sticky right-0 z-20 bg-inherit px-2 py-1 border-l whitespace-nowrap">
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={() => setRenaming(true)}
              title="Umbenennen"
            >
              <Pencil className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={() => setAddingChild(true)}
              title="Unterkategorie hinzufügen"
            >
              <Plus className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 hover:text-destructive"
              onClick={() => {
                if (confirm(`Kategorie "${category.name}" wirklich löschen?`))
                  onDelete(category.id);
              }}
              title="Löschen"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        </td>
      </tr>

      {/* Inline "add child" row */}
      {addingChild && (
        <tr className="border-b bg-primary/5">
          <td
            className="sticky left-0 z-20 bg-primary/5 px-2 py-1.5 border-r"
            colSpan={1}
            style={{ paddingLeft: (depth + 1) * 16 + 8 }}
          >
            <div className="flex items-center gap-1">
              <Input
                className="h-6 text-xs py-0 px-1"
                placeholder="Name der Unterkategorie…"
                value={childName}
                onChange={(e) => setChildName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") commitAddChild();
                  if (e.key === "Escape") setAddingChild(false);
                }}
                autoFocus
              />
              <button onClick={commitAddChild} className="text-emerald-600 hover:text-emerald-700">
                <Check className="h-3.5 w-3.5" />
              </button>
              <button onClick={() => setAddingChild(false)} className="text-muted-foreground">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </td>
          <td colSpan={14} />
        </tr>
      )}

      {/* Recursive children */}
      {!leaf && open &&
        category.subCategories.map((child) => (
          <CategoryRow
            key={child.id}
            category={child}
            depth={depth + 1}
            onUpdateValue={onUpdateValue}
            onRename={onRename}
            onDelete={onDelete}
            onAddSub={onAddSub}
          />
        ))}
    </>
  );
}

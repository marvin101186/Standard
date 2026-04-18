"use client";

import { useState, useCallback, useRef } from "react";
import { cn } from "@/lib/utils/cn";
import { formatAmount, parseGermanNumber } from "@/lib/utils/formatting";

interface ValueCellProps {
  value: number;
  readOnly?: boolean;
  onChange?: (value: number) => void;
  className?: string;
}

export function ValueCell({ value, readOnly, onChange, className }: ValueCellProps) {
  const [editing, setEditing] = useState(false);
  const [raw, setRaw] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const startEdit = useCallback(() => {
    if (readOnly) return;
    setRaw(value === 0 ? "" : formatAmount(value));
    setEditing(true);
    setTimeout(() => inputRef.current?.select(), 0);
  }, [readOnly, value]);

  const commitEdit = useCallback(() => {
    setEditing(false);
    const parsed = parseGermanNumber(raw);
    if (!isNaN(parsed) && parsed !== value) onChange?.(parsed);
  }, [raw, value, onChange]);

  if (editing) {
    return (
      <input
        ref={inputRef}
        className={cn(
          "w-full h-full px-1 py-0.5 text-right text-sm bg-primary/5 border border-primary rounded outline-none tabular-nums",
          className,
        )}
        value={raw}
        onChange={(e) => setRaw(e.target.value)}
        onBlur={commitEdit}
        onKeyDown={(e) => {
          if (e.key === "Enter") commitEdit();
          if (e.key === "Escape") setEditing(false);
        }}
      />
    );
  }

  return (
    <div
      className={cn(
        "px-1 py-0.5 text-right text-sm tabular-nums select-none",
        !readOnly && "cursor-pointer hover:bg-muted/50 rounded",
        readOnly && "text-muted-foreground font-medium",
        className,
      )}
      onClick={startEdit}
      title={readOnly ? undefined : "Klicken zum Bearbeiten"}
    >
      {formatAmount(value)}
    </div>
  );
}

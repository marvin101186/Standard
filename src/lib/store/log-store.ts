"use client";

import { create } from "zustand";
import { v4 as uuidv4 } from "uuid";
import type { LogEntry, LogLevel } from "@/lib/types";

interface LogStore {
  entries: LogEntry[];
  log: (level: LogLevel, message: string, meta?: Record<string, unknown>) => void;
  clear: () => void;
}

export const useLogStore = create<LogStore>((set) => ({
  entries: [],

  log: (level, message, meta) =>
    set((state) => ({
      entries: [
        {
          id: uuidv4(),
          timestamp: new Date().toISOString(),
          level,
          message,
          meta,
        },
        ...state.entries.slice(0, 999), // keep last 1000 entries
      ],
    })),

  clear: () => set({ entries: [] }),
}));

/** Convenience helpers so callers don't need to import LogLevel */
export const logger = {
  info: (msg: string, meta?: Record<string, unknown>) =>
    useLogStore.getState().log("info", msg, meta),
  nav: (msg: string, meta?: Record<string, unknown>) =>
    useLogStore.getState().log("navigation", msg, meta),
  update: (msg: string, meta?: Record<string, unknown>) =>
    useLogStore.getState().log("update", msg, meta),
  warn: (msg: string, meta?: Record<string, unknown>) =>
    useLogStore.getState().log("warning", msg, meta),
  error: (msg: string, meta?: Record<string, unknown>) =>
    useLogStore.getState().log("error", msg, meta),
};

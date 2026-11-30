"use client";
import React, { createContext, useCallback, useContext, useMemo, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import { DEFAULT_PALETTE, PALETTES } from "@/constants";

type Theme = "light" | "dark";
export type Palette = (typeof PALETTES)[number]["value"];

interface ThemeContextValue {
  theme: Theme;
  palette: Palette;
  toggle: () => void;
  setPalette: (palette: Palette) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

// The <html> element is the source of truth. An inline script in layout.tsx sets it before first paint.
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function notify(): void {
  listeners.forEach((l) => l());
}

function readTheme(): Theme {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

function readPalette(): Palette {
  const value = document.documentElement.dataset.palette;
  return PALETTES.some((p) => p.value === value) ? (value as Palette) : DEFAULT_PALETTE;
}

export function ThemeProvider({ children }: { children: ReactNode }): React.JSX.Element {
  const theme = useSyncExternalStore(subscribe, readTheme, (): Theme => "light");
  const palette = useSyncExternalStore(subscribe, readPalette, (): Palette => DEFAULT_PALETTE);

  const toggle = useCallback((): void => {
    const next: Theme = readTheme() === "dark" ? "light" : "dark";
    document.documentElement.classList.toggle("dark", next === "dark");
    localStorage.setItem("maya-theme", next);
    notify();
  }, []);

  const setPalette = useCallback((next: Palette): void => {
    document.documentElement.dataset.palette = next;
    localStorage.setItem("maya-palette", next);
    notify();
  }, []);

  const value = useMemo(() => ({ theme, palette, toggle, setPalette }), [theme, palette, toggle, setPalette]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}

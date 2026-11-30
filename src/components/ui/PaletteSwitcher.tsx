"use client";
import React from "react";
import { Check, Palette as PaletteIcon } from "lucide-react";
import { PALETTES } from "@/constants";
import { useTheme } from "@/components/ui/ThemeProvider";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function PaletteSwitcher(): React.JSX.Element {
  const { palette, setPalette } = useTheme();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Change color palette" className="text-muted-foreground">
          <PaletteIcon />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>Accent color</DropdownMenuLabel>
        {PALETTES.map((p) => (
          <DropdownMenuItem key={p.value} onSelect={() => setPalette(p.value)}>
            {/* data-palette scopes the brand variables, so the swatch shows this palette's color */}
            <span data-palette={p.value} className="size-4 rounded-full bg-brand-500" aria-hidden="true" />
            <span className="flex-1">{p.label}</span>
            {palette === p.value && <Check className="size-4" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

"use client";

import { useState, useRef, useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { CheckIcon, X, ChevronsUpDown } from "lucide-react";

export interface OpcionSelect {
  value: string;
  label: string;
}

const TODO_EL_PAIS_VALUE = "00";

export function DepartamentosSelect({
  departamentos,
  value,
  onChange,
  error,
}: {
  departamentos: OpcionSelect[];
  value: string[];
  onChange: (next: string[]) => void;
  error?: string;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const deptosSinTodo = departamentos.filter((d) => d.value !== TODO_EL_PAIS_VALUE);
  const isTodoSelected =
    deptosSinTodo.length > 0 && deptosSinTodo.every((d) => value.includes(d.value));

  const toggle = (val: string) => {
    if (val === TODO_EL_PAIS_VALUE) {
      onChange(isTodoSelected ? [] : deptosSinTodo.map((d) => d.value));
      return;
    }
    const next = value.includes(val) ? value.filter((v) => v !== val) : [...value, val];
    onChange(next);
  };

  const remove = (val: string) => onChange(value.filter((v) => v !== val));
  const selectedItems = deptosSinTodo.filter((d) => value.includes(d.value));
  const filtered = departamentos.filter((d) =>
    d.label.toLowerCase().includes(search.toLowerCase()),
  );

  const triggerLabel = isTodoSelected
    ? "Todo el país"
    : value.length === 0
      ? "Selecciona departamentos"
      : `${value.length} departamento${value.length > 1 ? "s" : ""} seleccionado${value.length > 1 ? "s" : ""}`;

  return (
    <div className="space-y-2" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "flex w-full items-center justify-between rounded-md border px-3 py-2 text-sm transition-colors",
          "bg-background hover:bg-muted/50 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1",
          error ? "border-destructive" : "",
          value.length === 0 && "text-muted-foreground",
        )}
      >
        <span>{triggerLabel}</span>
        <ChevronsUpDown className="h-4 w-4 shrink-0 text-muted-foreground" />
      </button>

      {open && (
        <div className="border rounded-md overflow-hidden shadow-md bg-background z-10 relative">
          <div className="border-b px-3 py-2">
            <input
              type="text"
              placeholder="Buscar departamento…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              autoFocus
              className="w-full text-sm bg-transparent outline-none placeholder:text-muted-foreground"
            />
          </div>
          <div className="max-h-52 overflow-y-auto p-1">
            {filtered.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-3">Sin resultados</p>
            )}
            {filtered.map((d) => {
              const checked =
                d.value === TODO_EL_PAIS_VALUE ? isTodoSelected : value.includes(d.value);
              return (
                <button
                  key={d.value}
                  type="button"
                  onClick={() => toggle(d.value)}
                  className={cn(
                    "flex w-full items-center justify-between rounded px-2 py-1.5 text-sm transition-colors",
                    checked ? "bg-primary/10 text-primary font-medium" : "hover:bg-muted",
                    d.value === TODO_EL_PAIS_VALUE && "font-medium",
                  )}
                >
                  {d.label}
                  {checked && <CheckIcon className="h-3.5 w-3.5 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {isTodoSelected ? (
            <Badge variant="secondary" className="gap-1 pr-1 cursor-pointer" onClick={() => onChange([])}>
              Todo el país
              <X className="h-3 w-3" />
            </Badge>
          ) : (
            selectedItems.map((d) => (
              <Badge
                key={d.value}
                variant="secondary"
                className="gap-1 pr-1 cursor-pointer"
                onClick={() => remove(d.value)}
              >
                {d.label}
                <X className="h-3 w-3" />
              </Badge>
            ))
          )}
        </div>
      )}
    </div>
  );
}

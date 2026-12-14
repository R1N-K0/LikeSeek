"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Globe } from "lucide-react";
import type { Locale } from "@/types/video";
import { LOCALE_OPTIONS } from "@/lib/i18n";

interface LocaleMenuProps {
  locale: Locale;
  label: string;
  onSelect: (locale: Locale) => void;
}

export function LocaleMenu({ locale, label, onSelect }: LocaleMenuProps) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const currentLabel =
    LOCALE_OPTIONS.find((option) => option.code === locale)?.label ??
    locale.toUpperCase();

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-[var(--fg)] hover:bg-[var(--surface)]"
      >
        <Globe
          className="h-3.5 w-3.5 text-[var(--muted)]"
          aria-hidden="true"
        />
        <span>{currentLabel}</span>
        <ChevronDown
          className={`h-3 w-3 text-[var(--muted)] transition-transform ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="menu"
          aria-label={label}
          className="absolute right-0 z-30 mt-1.5 w-24 rounded-xl border border-white/[0.08] bg-[#1e1e21] p-1 shadow-lg"
        >
          {LOCALE_OPTIONS.map((option) => {
            const active = option.code === locale;
            return (
              <button
                key={option.code}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                onClick={() => {
                  onSelect(option.code);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs hover:bg-white/[0.08] ${
                  active
                    ? "font-medium text-[var(--fg)]"
                    : "text-[var(--muted)]"
                }`}
              >
                <span>{option.label}</span>
                {active && (
                  <Check
                    className="h-3.5 w-3.5 shrink-0 text-[var(--fg)]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

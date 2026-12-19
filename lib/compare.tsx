"use client";

import React, { createContext, useContext, useState } from "react";
import { Scheme } from "./api";
import toast from "react-hot-toast";

interface CompareContextType {
  items: Scheme[];
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  toggleCompare: (scheme: Scheme) => void;
  removeCompare: (schemeId: string) => void;
  clearCompare: () => void;
  isCompared: (schemeId: string) => boolean;
}

const CompareContext = createContext<CompareContextType | null>(null);

export function CompareProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<Scheme[]>([]);
  const [isOpen, setIsOpen] = useState(false);

  const isCompared = (schemeId: string) => items.some((s) => s.id === schemeId);

  const toggleCompare = (scheme: Scheme) => {
    setItems((prev) => {
      if (prev.some((s) => s.id === scheme.id)) {
        return prev.filter((s) => s.id !== scheme.id);
      }
      if (prev.length >= 3) {
        toast.error("You can compare up to 3 schemes at once");
        return prev;
      }
      toast.success("Added to comparison");
      return [...prev, scheme];
    });
  };

  const removeCompare = (schemeId: string) => {
    setItems((prev) => prev.filter((s) => s.id !== schemeId));
  };

  const clearCompare = () => {
    setItems([]);
    setIsOpen(false);
  };

  return (
    <CompareContext.Provider
      value={{ items, isOpen, setIsOpen, toggleCompare, removeCompare, clearCompare, isCompared }}
    >
      {children}
    </CompareContext.Provider>
  );
}

export function useCompare() {
  const ctx = useContext(CompareContext);
  if (!ctx) throw new Error("useCompare must be inside CompareProvider");
  return ctx;
}

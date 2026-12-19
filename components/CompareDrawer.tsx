"use client";

import { useCompare } from "@/lib/compare";
import { stripMarkdown } from "@/lib/utils";
import Link from "next/link";
import { X, Scale, ArrowRight, Trash2 } from "lucide-react";

export default function CompareDrawer() {
  const { items, isOpen, setIsOpen, removeCompare, clearCompare } = useCompare();

  if (items.length === 0) return null;

  return (
    <>
      {/* Floating compare pill bar */}
      {!isOpen && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 bg-gradient-to-r from-slate-950 via-[#001428] to-emerald-950 text-white px-4 py-2.5 rounded-2xl shadow-2xl border border-white/15 flex items-center gap-3 max-w-[95vw]">
          <Scale size={16} className="text-emerald-300 shrink-0" />
          <span className="text-xs sm:text-sm font-semibold whitespace-nowrap">
            {items.length} scheme{items.length > 1 ? "s" : ""} selected to compare
          </span>
          <div className="flex items-center gap-1.5">
            {items.map((s) => (
              <span
                key={s.id}
                className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/10 text-[11px] max-w-[140px] truncate"
              >
                <span className="truncate">{s.scheme_name}</span>
                <button
                  onClick={() => removeCompare(s.id)}
                  className="hover:text-emerald-300"
                  aria-label={`Remove ${s.scheme_name}`}
                >
                  <X size={11} />
                </button>
              </span>
            ))}
          </div>
          <button
            onClick={() => setIsOpen(true)}
            className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition shrink-0"
          >
            Compare Now
          </button>
          <button
            onClick={clearCompare}
            className="p-1.5 text-white/60 hover:text-white transition"
            title="Clear comparison"
          >
            <Trash2 size={14} />
          </button>
        </div>
      )}

      {/* Comparison modal */}
      {isOpen && (
        <div className="fixed inset-0 z-[80] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-outline-variant/40 shadow-2xl max-w-5xl w-full max-h-[88vh] flex flex-col overflow-hidden">
            <div className="bg-gradient-to-r from-slate-950 via-[#001428] to-emerald-950 text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Scale size={18} className="text-emerald-300" />
                <h2 className="font-display font-bold text-lg">Compare Government Schemes</h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={clearCompare}
                  className="text-xs text-white/70 hover:text-white px-2.5 py-1 rounded-lg bg-white/10"
                >
                  Clear All
                </button>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <div className="overflow-auto p-6">
              <div
                className="grid gap-4"
                style={{ gridTemplateColumns: `repeat(${items.length}, minmax(240px, 1fr))` }}
              >
                {items.map((s) => (
                  <div
                    key={s.id}
                    className="rounded-xl border border-outline-variant/40 bg-surface p-4 flex flex-col gap-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary text-white mb-1.5">
                          {s.level}
                        </span>
                        <h3 className="font-display font-bold text-sm text-on-surface leading-snug">
                          {s.scheme_name}
                        </h3>
                        <p className="text-[11px] text-secondary font-medium mt-0.5">
                          {s.scheme_category}
                        </p>
                      </div>
                      <button
                        onClick={() => removeCompare(s.id)}
                        className="p-1 text-outline hover:text-error"
                      >
                        <X size={14} />
                      </button>
                    </div>

                    <div className="border-t border-outline-variant/30 pt-2.5">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant mb-1">
                        Overview
                      </p>
                      <p className="text-xs text-on-surface-variant leading-relaxed line-clamp-4">
                        {stripMarkdown(s.summary || s.details)}
                      </p>
                    </div>

                    <div className="border-t border-outline-variant/30 pt-2.5">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant mb-1">
                        Key Benefits
                      </p>
                      <p className="text-xs text-on-surface-variant leading-relaxed line-clamp-5">
                        {stripMarkdown(s.benefits_simple || s.benefits)}
                      </p>
                    </div>

                    <div className="border-t border-outline-variant/30 pt-2.5">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant mb-1">
                        Eligibility
                      </p>
                      <p className="text-xs text-on-surface-variant leading-relaxed line-clamp-5">
                        {stripMarkdown(s.eligibility_simple || s.eligibility)}
                      </p>
                    </div>

                    <div className="border-t border-outline-variant/30 pt-2.5 flex-1">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant mb-1">
                        Documents
                      </p>
                      <p className="text-xs text-on-surface-variant leading-relaxed line-clamp-4">
                        {stripMarkdown(s.documents_simple || s.documents || "Check scheme page")}
                      </p>
                    </div>

                    <Link
                      href={`/schemes/${s.slug}`}
                      onClick={() => setIsOpen(false)}
                      className="btn-secondary py-2 px-3 text-xs w-full mt-2"
                    >
                      Open Scheme &amp; Ask Disha <ArrowRight size={13} />
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

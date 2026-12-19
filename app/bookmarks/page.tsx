"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { useBookmarks, BookmarkStatus } from "@/lib/bookmarks";
import Navbar from "@/components/Navbar";
import CategoryIcon from "@/components/CategoryIcon";
import { cn, formatDate, stripMarkdown, classifySchemeLocation } from "@/lib/utils";
import {
  Bookmark,
  Trash2,
  ArrowRight,
  Search,
  MapPin,
  Sparkles,
  StickyNote,
} from "lucide-react";
import toast from "react-hot-toast";

const STATUS_BADGE: Record<BookmarkStatus, { label: string; cls: string }> = {
  saved: { label: "Saved", cls: "bg-primary/10 text-primary border-primary/20" },
  preparing: { label: "Preparing Docs", cls: "bg-amber-50 text-amber-800 border-amber-200" },
  ready: { label: "Ready", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
};

export default function BookmarksPage() {
  const { user, loading } = useAuth();
  const { bookmarks, loaded, updateBookmark, removeBookmark } = useBookmarks();
  const router = useRouter();

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<BookmarkStatus | "all">("all");

  useEffect(() => {
    if (!loading && !user) router.push("/login");
  }, [user, loading, router]);

  const filtered = useMemo(() => {
    return bookmarks.filter((b) => {
      if (statusFilter !== "all" && b.status !== statusFilter) return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        const hay = `${b.scheme.scheme_name} ${b.scheme.scheme_category} ${b.notes || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [bookmarks, statusFilter, query]);

  if (loading || !loaded) {
    return (
      <div className="min-h-screen bg-surface">
        <Navbar />
        <div className="max-w-5xl mx-auto px-4 py-10 space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-32 shimmer rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface">
      <Navbar />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-7">
        {/* Header banner */}
        <div className="rounded-2xl bg-gradient-to-br from-slate-950 via-[#001428] to-emerald-950 text-white p-6 sm:p-7 mb-6 shadow-xl relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-secondary" />
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-400/15 border border-emerald-400/30 text-emerald-300 text-xs font-semibold mb-2">
                <Bookmark size={11} className="fill-current" />
                Saved Schemes
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold">My Bookmarks</h1>
              <p className="text-white/65 text-sm mt-1">
                Keep track of schemes you want to explore, save notes, and track document readiness.
              </p>
            </div>

            <Link
              href="/schemes"
              className="inline-flex items-center gap-2 bg-white text-[#001428] hover:bg-emerald-50 font-semibold text-sm px-4 py-2.5 rounded-xl transition shrink-0 shadow-sm"
            >
              <Sparkles size={15} className="text-secondary" />
              Discover More Schemes
            </Link>
          </div>
        </div>

        {/* Search & status filters */}
        {bookmarks.length > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
            <div className="relative flex-1 max-w-md">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-outline" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search your bookmarked schemes or notes…"
                className="form-input pl-10"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(["all", "saved", "preparing", "ready"] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={cn(
                    "px-3.5 py-1.5 rounded-full text-xs font-semibold border transition",
                    statusFilter === st
                      ? "bg-black text-white border-black shadow-sm"
                      : "bg-white text-slate-700 border-slate-300 hover:border-slate-500 hover:text-black"
                  )}
                >
                  {st === "all"
                    ? `All (${bookmarks.length})`
                    : `${STATUS_BADGE[st].label} (${bookmarks.filter((b) => b.status === st).length})`}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* List */}
        {bookmarks.length === 0 ? (
          <div className="bg-surface-container-lowest rounded-2xl border border-dashed border-outline-variant p-14 text-center">
            <div className="w-16 h-16 rounded-2xl bg-secondary/10 flex items-center justify-center mx-auto mb-4">
              <Bookmark size={28} className="text-secondary" />
            </div>
            <h2 className="font-display text-lg font-bold text-on-surface mb-1">
              No bookmarked schemes yet
            </h2>
            <p className="text-sm text-on-surface-variant max-w-sm mx-auto mb-6">
              Tap the bookmark icon on any scheme card or scheme page to save it here for quick reference.
            </p>
            <Link
              href="/dashboard"
              className="btn-secondary px-5 py-2.5 text-sm"
            >
              Browse Personalized Feed <ArrowRight size={15} />
            </Link>
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 p-10 text-center">
            <p className="text-sm font-semibold text-on-surface">No bookmarks match your filter</p>
            <button
              onClick={() => {
                setQuery("");
                setStatusFilter("all");
              }}
              className="mt-2 text-xs text-secondary font-semibold hover:underline"
            >
              Clear filter
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((entry) => {
              const s = entry.scheme;
              const loc = classifySchemeLocation(s, user?.state, user?.district);
              const badge = STATUS_BADGE[entry.status || "saved"];

              return (
                <div
                  key={s.id}
                  className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 p-5 shadow-card hover:border-secondary/40 transition"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                      <div className="w-11 h-11 rounded-xl bg-surface-container-low border border-outline-variant/30 flex items-center justify-center shrink-0">
                        <CategoryIcon category={s.scheme_category} size={20} className="text-secondary" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5 mb-1">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary text-white">
                            {s.level}
                          </span>
                          {loc.isLocal && loc.label && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <MapPin size={9} /> {loc.label}
                            </span>
                          )}
                          <span className={cn("text-[10px] font-bold px-2 py-0.5 rounded-full border", badge.cls)}>
                            {badge.label}
                          </span>
                          <span className="text-[11px] text-outline">
                            Saved {formatDate(entry.savedAt)}
                          </span>
                        </div>

                        <Link
                          href={`/schemes/${s.slug}`}
                          className="font-display font-bold text-base text-on-surface hover:text-secondary transition line-clamp-1"
                        >
                          {s.scheme_name}
                        </Link>
                        <p className="text-xs text-on-surface-variant line-clamp-2 mt-1">
                          {stripMarkdown(s.summary || s.details)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        value={entry.status}
                        onChange={(e) => {
                          updateBookmark(s.id, { status: e.target.value as BookmarkStatus });
                          toast.success("Status updated");
                        }}
                        className="form-input py-1.5 px-2.5 text-xs font-semibold w-auto"
                        aria-label="Bookmark status"
                      >
                        <option value="saved">Saved</option>
                        <option value="preparing">Preparing Docs</option>
                        <option value="ready">Ready</option>
                      </select>

                      <Link
                        href={`/schemes/${s.slug}`}
                        className="btn-secondary px-3.5 py-2 text-xs"
                      >
                        Open &amp; Ask Disha <ArrowRight size={13} />
                      </Link>

                      <button
                        onClick={() => {
                          removeBookmark(s.id);
                          toast.success("Bookmark removed");
                        }}
                        title="Remove bookmark"
                        className="p-2 rounded-xl border border-outline-variant/40 text-outline hover:text-error hover:border-error/40 transition"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {/* Personal note input */}
                  <div className="mt-3.5 pt-3 border-t border-surface-container flex items-center gap-2">
                    <StickyNote size={14} className="text-secondary shrink-0" />
                    <input
                      value={entry.notes || ""}
                      onChange={(e) => updateBookmark(s.id, { notes: e.target.value })}
                      placeholder="Add a personal reminder or note (e.g. documents needed, local office)…"
                      className="flex-1 text-xs bg-transparent text-on-surface placeholder:text-outline focus:outline-none"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

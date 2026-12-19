"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { schemes as schemesApi, Scheme } from "@/lib/api";
import { loadSchemeCatalogFast } from "@/lib/scheme-cache";
import Navbar from "@/components/Navbar";
import SchemeCard from "@/components/SchemeCard";
import CategoryFilter from "@/components/CategoryFilter";
import {
  Search,
  X,
  Sparkles,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Zap,
} from "lucide-react";
import {
  cn,
  containsCategory,
  classifySchemeLocation,
  computeClientMatchScore,
  sortSchemesForUser,
} from "@/lib/utils";

const LEVELS = ["Central", "State"];
const PAGE_SIZE = 21;
type Mode = "browse" | "vector";
type SortMode = "recommended" | "match" | "az";

const QUICK_PERSONAS = [
  { label: "Students", keyword: "student scholarship education" },
  { label: "Farmers", keyword: "farmer kisan agriculture" },
  { label: "Women", keyword: "women girl widow mahila" },
  { label: "Entrepreneurs", keyword: "business startup loan msme" },
  { label: "Healthcare", keyword: "health medical insurance" },
  { label: "Housing", keyword: "housing shelter awas" },
  { label: "Persons with Disability", keyword: "disability divyang" },
];

const SEARCH_SUGGESTIONS = [
  "Search schemes with AI…",
  "Schemes for single child families…",
  "Schemes for widows & destitute women…",
  "Scholarships for girl students…",
  "Farming loans in your state…",
  "Housing scheme for BPL families…",
  "Pension for senior citizens…",
  "Startup funding for youth…",
];

function buildPageList(current: number, total: number): (number | "…")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages: (number | "…")[] = [1];
  if (current > 3) pages.push("…");
  for (let i = Math.max(2, current - 1); i <= Math.min(total - 1, current + 1); i++) pages.push(i);
  if (current < total - 2) pages.push("…");
  pages.push(total);
  return pages;
}

function AnimatedPlaceholder({ active }: { active: boolean }) {
  const [idx, setIdx] = useState(0);
  const [phase, setPhase] = useState<"visible" | "exit" | "enter">("visible");

  useEffect(() => {
    if (active) return;
    const interval = setInterval(() => {
      setPhase("exit");
      const next = (idx + 1) % SEARCH_SUGGESTIONS.length;
      setTimeout(() => {
        setIdx(next);
        setPhase("enter");
        setTimeout(() => setPhase("visible"), 320);
      }, 320);
    }, 2800);
    return () => clearInterval(interval);
  }, [idx, active]);

  if (active) return null;

  return (
    <span
      aria-hidden
      className="pointer-events-none absolute inset-0 flex items-center pl-[52px] pr-4 overflow-hidden"
    >
      <span
        className={cn(
          "text-base text-outline whitespace-nowrap transition-all duration-300",
          phase === "visible" && "opacity-100 translate-y-0",
          phase === "exit" && "opacity-0 -translate-y-3",
          phase === "enter" && "opacity-0 translate-y-3"
        )}
      >
        {SEARCH_SUGGESTIONS[idx]}
      </span>
    </span>
  );
}

export default function SchemesPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  const [mode, setMode] = useState<Mode>("browse");
  const [catalog, setCatalog] = useState<Scheme[]>([]);
  const [vectorRes, setVectorRes] = useState<Scheme[]>([]);
  const [fetching, setFetching] = useState(true);
  const [searching, setSearching] = useState(false);

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const [level, setLevel] = useState<string | null>(null);
  const [localOnly, setLocalOnly] = useState(false);
  const [personaKeyword, setPersonaKeyword] = useState<string | null>(null);
  const [sortMode, setSortMode] = useState<SortMode>("recommended");
  const [page, setPage] = useState(1);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!loading && !user) router.push("/login");
  }, [user, loading, router]);

  // Load full catalog ONCE in fast parallel batches — never re-fetch on filter clicks!
  useEffect(() => {
    if (!user) return;
    let active = true;
    setFetching(true);
    loadSchemeCatalogFast((partial) => {
      if (active && partial.length > 0) {
        setCatalog(partial);
        setFetching(false);
      }
    })
      .then((full) => {
        if (active) setCatalog(full);
      })
      .finally(() => {
        if (active) setFetching(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  // Semantic search when user types a query
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    const trimmed = query.trim();
    if (!trimmed) {
      if (mode === "vector") {
        setMode("browse");
        setPage(1);
      }
      setSearching(false);
      return;
    }
    setMode("vector");
    setSearching(true);
    debounceRef.current = setTimeout(() => runVector(trimmed), 320);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  async function runVector(q: string) {
    try {
      const res = await schemesApi.vectorSearch({
        q,
        limit: 50,
      });
      setVectorRes(res.schemes || []);
    } catch {
      // Fallback handled cleanly via instant client-side catalog match below
    } finally {
      setSearching(false);
    }
  }

  // Instant 0ms client-side filtering + geo-prioritized sorting
  const filteredSchemes = useMemo(() => {
    let base: Scheme[];
    if (mode === "vector" && query.trim()) {
      const qTokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
      const localMatches = catalog.filter((s) => {
        const text = `${s.scheme_name} ${s.details} ${s.benefits} ${s.eligibility} ${(s.tags || []).join(" ")}`.toLowerCase();
        return qTokens.every((t) => text.includes(t));
      });
      // Merge vector results + instant local keyword matches
      const merged = new Map<string, Scheme>();
      for (const s of vectorRes) merged.set(s.id, s);
      for (const s of localMatches) if (!merged.has(s.id)) merged.set(s.id, s);
      base = Array.from(merged.values());
    } else {
      base = catalog;
    }

    const filtered = base
      .map((s) => ({
        ...s,
        match_score: computeClientMatchScore(user, s),
      }))
      .filter((s) => {
        if (category && !containsCategory(s.scheme_category, category)) return false;
        if (level && s.level !== level) return false;
        if (localOnly && !classifySchemeLocation(s, user?.state, user?.district).isLocal) {
          return false;
        }
        if (personaKeyword) {
          const kws = personaKeyword.split(" ");
          const text = `${s.scheme_name} ${s.scheme_category} ${s.details} ${s.eligibility} ${(s.tags || []).join(" ")}`.toLowerCase();
          if (!kws.some((k) => text.includes(k))) return false;
        }
        return true;
      });

    if (sortMode === "az") {
      return [...filtered].sort((a, b) => a.scheme_name.localeCompare(b.scheme_name));
    }
    if (sortMode === "match") {
      return [...filtered].sort((a, b) => (b.match_score || 0) - (a.match_score || 0));
    }
    return sortSchemesForUser(filtered, user);
  }, [catalog, vectorRes, mode, query, category, level, localOnly, personaKeyword, sortMode, user]);

  // Reset to page 1 on filter change
  useEffect(() => {
    setPage(1);
  }, [category, level, localOnly, personaKeyword, sortMode, mode]);

  const totalSchemes = filteredSchemes.length;
  const totalPages = Math.max(1, Math.ceil(totalSchemes / PAGE_SIZE));
  const pageSlice = filteredSchemes.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const startIdx = (page - 1) * PAGE_SIZE + 1;
  const endIdx = Math.min(page * PAGE_SIZE, totalSchemes);

  function goToPage(p: number) {
    setPage(p);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function clearAll() {
    setQuery("");
    setCategory(null);
    setLevel(null);
    setLocalOnly(false);
    setPersonaKeyword(null);
    setMode("browse");
    setPage(1);
  }

  const hasFilters = Boolean(query || category || level || localOnly || personaKeyword);

  return (
    <div className="min-h-screen bg-surface">
      <Navbar />

      {/* ── light search / filter header ── */}
      <div className="bg-white border-b border-outline-variant/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7">
          <div className="mb-5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container-low border border-outline-variant/50 text-on-surface-variant text-xs font-semibold uppercase tracking-wider mb-3">
              <Zap size={11} className="text-secondary" />
              Instant Discovery · {user?.state ? `${user.state} Prioritized` : "Central & State"}
            </div>
            <h1 className="font-display text-3xl md:text-4xl font-bold text-on-surface tracking-tight mb-1.5">
              Government Schemes
            </h1>
            <p className="text-on-surface-variant text-sm sm:text-base leading-relaxed">
              Your state &amp; district schemes appear first. Filter instantaneously by category, level, or target group.
            </p>
          </div>

          {/* search bar */}
          <div className="relative max-w-2xl mb-5">
            <div className="bg-surface-container-low/60 focus-within:bg-white rounded-xl border border-outline-variant/60 focus-within:border-black/40 shadow-sm flex items-center gap-3 px-4 h-14 relative text-on-surface transition">
              <div className="shrink-0 w-5 flex items-center justify-center z-10">
                {searching ? (
                  <span className="block w-4 h-4 border-2 border-secondary border-t-transparent rounded-full animate-spin" />
                ) : mode === "vector" && query ? (
                  <Sparkles size={18} className="text-secondary" />
                ) : (
                  <Search size={18} className="text-outline" />
                )}
              </div>

              <AnimatedPlaceholder active={query.length > 0} />

              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder=""
                className="flex-1 h-full bg-transparent text-base text-on-surface focus:outline-none relative z-10"
                aria-label="Search government schemes"
              />

              {mode === "vector" && query && !searching && (
                <span className="flex items-center gap-1 text-xs text-secondary font-semibold bg-secondary/10 border border-secondary/20 px-2.5 py-1 rounded-full shrink-0 z-10">
                  <Sparkles size={10} /> AI
                </span>
              )}
              {query && (
                <button
                  onClick={() => setQuery("")}
                  className="p-1.5 text-outline hover:text-on-surface rounded-lg hover:bg-surface-container transition shrink-0 z-10"
                >
                  <X size={16} />
                </button>
              )}
            </div>
          </div>

          {/* level pills + Near Me toggle + Sort */}
          <div className="flex flex-wrap items-center gap-2 mb-4">
            {user?.state && (
              <button
                onClick={() => setLocalOnly((v) => !v)}
                className={cn(
                  "inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-sm font-semibold border transition-all",
                  localOnly
                    ? "bg-black text-white border-black shadow-sm"
                    : "bg-white text-slate-700 border-slate-300 hover:border-slate-500 hover:text-black"
                )}
              >
                <MapPin size={13} />
                My State &amp; District ({user.state})
              </button>
            )}

            {LEVELS.map((l) => (
              <button
                key={l}
                onClick={() => setLevel(level === l ? null : l)}
                className={cn(
                  "px-4 py-1.5 rounded-full text-sm font-semibold border transition-all",
                  level === l
                    ? "bg-black text-white border-black shadow-sm"
                    : "bg-white text-slate-700 border-slate-300 hover:border-slate-500 hover:text-black"
                )}
              >
                {l}
              </button>
            ))}

            <div className="ml-auto flex items-center gap-2">
              <label className="text-xs text-on-surface-variant hidden sm:inline">Sort:</label>
              <select
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value as SortMode)}
                className="bg-white border border-slate-300 text-slate-800 text-xs font-semibold rounded-xl px-3 py-1.5 focus:outline-none focus:border-black"
              >
                <option value="recommended">Local &amp; Best Match</option>
                <option value="match">Highest Match %</option>
                <option value="az">Alphabetical (A–Z)</option>
              </select>
            </div>
          </div>

          {/* quick target group chips */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant shrink-0">
              For:
            </span>
            {QUICK_PERSONAS.map((p) => {
              const active = personaKeyword === p.keyword;
              return (
                <button
                  key={p.label}
                  onClick={() => setPersonaKeyword(active ? null : p.keyword)}
                  className={cn(
                    "shrink-0 px-3 py-1 rounded-full text-xs font-semibold border transition-all",
                    active
                      ? "bg-black text-white border-black shadow-sm"
                      : "bg-white text-slate-700 border-slate-300 hover:border-slate-500 hover:text-black"
                  )}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── category bar on light surface ── */}
      <div className="bg-surface-container-low border-b border-outline-variant/30 py-3">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <CategoryFilter selected={category} onChange={setCategory} />

          {hasFilters && (
            <div className="flex items-center gap-2 mt-3 flex-wrap">
              <SlidersHorizontal size={13} className="text-outline" />
              {query && (
                <span className="flex items-center gap-1 text-xs bg-secondary/10 text-secondary border border-secondary/20 px-3 py-1 rounded-full font-medium">
                  <Sparkles size={10} /> &ldquo;{query}&rdquo;
                </span>
              )}
              {localOnly && (
                <span className="text-xs bg-emerald-100 text-emerald-800 px-3 py-1 rounded-full font-medium">
                  {user?.state} &amp; Local
                </span>
              )}
              {category && (
                <span className="text-xs bg-black text-white px-3 py-1 rounded-full font-medium">
                  {category}
                </span>
              )}
              {level && (
                <span className="text-xs bg-black text-white px-3 py-1 rounded-full font-medium">
                  {level}
                </span>
              )}
              {personaKeyword && (
                <span className="text-xs bg-black text-white px-3 py-1 rounded-full font-medium">
                  {QUICK_PERSONAS.find((p) => p.keyword === personaKeyword)?.label}
                </span>
              )}
              <button onClick={clearAll} className="text-xs text-error hover:underline font-semibold ml-1">
                Clear all
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ── results area ── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7">
        {!fetching && totalSchemes > 0 && (
          <div className="flex items-center justify-between mb-5">
            <p className="text-sm text-on-surface-variant">
              {mode === "vector" ? (
                <>
                  <Sparkles size={13} className="inline text-secondary mr-1 mb-0.5" />
                  <span className="font-semibold text-on-surface">{totalSchemes}</span> results for
                  &ldquo;<span className="text-secondary">{query}</span>&rdquo;
                </>
              ) : (
                <>
                  Showing{" "}
                  <span className="font-semibold text-on-surface">
                    {startIdx}–{endIdx}
                  </span>{" "}
                  of <span className="font-semibold text-on-surface">{totalSchemes}</span> schemes
                </>
              )}
            </p>
            {totalPages > 1 && (
              <p className="text-xs text-on-surface-variant">
                Page <span className="font-semibold text-on-surface">{page}</span> of{" "}
                <span className="font-semibold text-on-surface">{totalPages}</span>
              </p>
            )}
          </div>
        )}

        {fetching && pageSlice.length === 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 items-start">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="bg-surface-container-lowest rounded-2xl h-52 shimmer" />
            ))}
          </div>
        ) : totalSchemes === 0 ? (
          <div className="bg-surface-container-lowest rounded-2xl border border-dashed border-outline-variant p-16 text-center">
            <div className="flex justify-center mb-4">
              <div className="w-14 h-14 rounded-full bg-surface-container-low flex items-center justify-center">
                {mode === "vector" ? (
                  <Sparkles size={26} className="text-outline" />
                ) : (
                  <Search size={26} className="text-outline" />
                )}
              </div>
            </div>
            <p className="font-display font-semibold text-on-surface text-xl mb-2">No schemes found</p>
            <p className="text-on-surface-variant text-base max-w-sm mx-auto">
              {mode === "vector"
                ? 'Try rephrasing — e.g. "loans for small farmers" or "girl student scholarship"'
                : "Try different filters or clear your selection"}
            </p>
            <button onClick={clearAll} className="mt-5 text-secondary text-sm font-semibold hover:underline">
              Clear filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
            {pageSlice.map((s) => (
              <SchemeCard key={s.id} scheme={s} />
            ))}
          </div>
        )}

        {/* pagination */}
        {!fetching && totalPages > 1 && (
          <div className="flex items-center justify-center gap-1.5 mt-10">
            <button
              onClick={() => goToPage(page - 1)}
              disabled={page === 1}
              className={cn(
                "w-9 h-9 flex items-center justify-center rounded-lg border transition-all",
                page === 1
                  ? "border-outline-variant/30 text-outline/40 cursor-not-allowed"
                  : "border-outline-variant text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
              )}
              aria-label="Previous page"
            >
              <ChevronLeft size={16} />
            </button>

            {buildPageList(page, totalPages).map((p, i) =>
              p === "…" ? (
                <span
                  key={`ellipsis-${i}`}
                  className="w-9 h-9 flex items-center justify-center text-on-surface-variant text-sm select-none"
                >
                  …
                </span>
              ) : (
                <button
                  key={p}
                  onClick={() => goToPage(p as number)}
                  className={cn(
                    "w-9 h-9 flex items-center justify-center rounded-lg border text-sm font-semibold transition-all",
                    page === p
                      ? "bg-primary text-on-primary border-primary shadow-chip"
                      : "border-outline-variant text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
                  )}
                >
                  {p}
                </button>
              )
            )}

            <button
              onClick={() => goToPage(page + 1)}
              disabled={page === totalPages}
              className={cn(
                "w-9 h-9 flex items-center justify-center rounded-lg border transition-all",
                page === totalPages
                  ? "border-outline-variant/30 text-outline/40 cursor-not-allowed"
                  : "border-outline-variant text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
              )}
              aria-label="Next page"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

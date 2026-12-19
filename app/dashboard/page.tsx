"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { schemes as schemesApi, Scheme } from "@/lib/api";
import { useBookmarks, getRecentlyViewed } from "@/lib/bookmarks";
import { loadSchemeCatalogFast } from "@/lib/scheme-cache";
import Navbar from "@/components/Navbar";
import SchemeCard from "@/components/SchemeCard";
import CategoryFilter from "@/components/CategoryFilter";
import {
  containsCategory,
  DB_CATEGORIES,
  classifySchemeLocation,
  computeClientMatchScore,
  sortSchemesForUser,
  cn,
} from "@/lib/utils";
import CategoryIcon from "@/components/CategoryIcon";
import {
  ArrowRight,
  CheckCircle2,
  Sparkles,
  ChevronRight,
  UserCheck,
  Search,
  Bookmark,
  MapPin,
  Clock,
  ChevronDown,
} from "lucide-react";
import toast from "react-hot-toast";
import Link from "next/link";

type RecType = "eligible" | "profile_match" | "popular" | "vector";
type ScopeFilter = "all" | "local" | "central";

const FEED_BATCH = 18;

export default function DashboardPage() {
  const { user, loading } = useAuth();
  const { bookmarks } = useBookmarks();
  const router = useRouter();

  const [recommended, setRecommended] = useState<Scheme[]>([]);
  const [catalogExtras, setCatalogExtras] = useState<Scheme[]>([]);
  const [schemesLoading, setSchemesLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const [scopeFilter, setScopeFilter] = useState<ScopeFilter>("all");
  const [source, setSource] = useState<RecType>("popular");
  const [bgRefreshing, setBgRefreshing] = useState(false);
  const [visibleCount, setVisibleCount] = useState(FEED_BATCH);
  const [recentlyViewed, setRecentlyViewed] = useState<Scheme[]>([]);

  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!loading && !user) router.push("/login");
  }, [user, loading, router]);

  useEffect(() => {
    if (user) {
      setRecentlyViewed(getRecentlyViewed(user.id));
      loadData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  async function loadData() {
    setSchemesLoading(true);
    try {
      const rec = await schemesApi.recommend({ limit: 100 });
      const recType = (rec as unknown as { recommendation_type: RecType }).recommendation_type;
      setRecommended(rec.schemes || []);
      setSource(recType);
      setSchemesLoading(false);

      // Load full catalog in parallel background to build a truly long personalized feed
      loadSchemeCatalogFast((partial) => {
        setCatalogExtras(partial);
      }).catch(() => {});

      // Silently trigger LLM eligibility refresh in background when user has a complete profile
      if (recType !== "eligible" && user?.profile_complete) {
        setBgRefreshing(true);
        schemesApi
          .refreshEligibility()
          .catch(() => {})
          .finally(() => setBgRefreshing(false));
      }
    } catch {
      toast.error("Failed to load recommendations");
      setSchemesLoading(false);
    }
  }

  // Merge recommended + catalog into one deduplicated, geo-prioritized long feed
  const longFeed = useMemo(() => {
    const map = new Map<string, Scheme>();
    for (const s of recommended) {
      map.set(s.id, {
        ...s,
        match_score: computeClientMatchScore(user, s),
      });
    }
    for (const s of catalogExtras) {
      if (!map.has(s.id)) {
        map.set(s.id, {
          ...s,
          match_score: computeClientMatchScore(user, s),
        });
      }
    }
    return sortSchemesForUser(Array.from(map.values()), user);
  }, [recommended, catalogExtras, user]);

  // Count local (district + user state) schemes
  const localCount = useMemo(
    () =>
      longFeed.filter((s) => classifySchemeLocation(s, user?.state, user?.district).isLocal)
        .length,
    [longFeed, user?.state, user?.district]
  );

  // Fast 0ms client-side filtering
  const filtered = useMemo(() => {
    return longFeed.filter((s) => {
      if (categoryFilter && !containsCategory(s.scheme_category, categoryFilter)) {
        return false;
      }
      if (scopeFilter === "local") {
        return classifySchemeLocation(s, user?.state, user?.district).isLocal;
      }
      if (scopeFilter === "central") {
        return s.level?.toLowerCase() === "central";
      }
      return true;
    });
  }, [longFeed, categoryFilter, scopeFilter, user?.state, user?.district]);

  // Reset visible count when filter changes
  useEffect(() => {
    setVisibleCount(FEED_BATCH);
  }, [categoryFilter, scopeFilter]);

  // Infinite scroll observer for long feed
  useEffect(() => {
    const el = loadMoreRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && visibleCount < filtered.length) {
          setVisibleCount((v) => Math.min(v + FEED_BATCH, filtered.length));
        }
      },
      { rootMargin: "320px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [visibleCount, filtered.length]);

  const displayedSchemes = filtered.slice(0, visibleCount);

  // Build category quick-filter tiles from personalized schemes
  const topCats = useMemo(() => {
    const catCount: Record<string, number> = {};
    longFeed.forEach((s) => {
      const cats = s.scheme_category?.split(",").map((c) => c.trim()) ?? [];
      cats.forEach((c) => {
        if ((DB_CATEGORIES as readonly string[]).includes(c)) {
          catCount[c] = (catCount[c] || 0) + 1;
        }
      });
    });
    return Object.entries(catCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);
  }, [longFeed]);

  if (loading) return null;

  const locationLabel = [user?.district, user?.state].filter(Boolean).join(", ");

  return (
    <div className="min-h-screen bg-surface">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* ── hero banner ── */}
        <section className="relative overflow-hidden rounded-2xl mb-7 bg-gradient-to-br from-slate-950 via-[#001428] to-emerald-950 text-white shadow-xl">
          <div
            className="absolute inset-0 opacity-[0.25] pointer-events-none"
            style={{
              backgroundImage: "radial-gradient(circle at 1px 1px, white 1px, transparent 0)",
              backgroundSize: "24px 24px",
            }}
          />
          <div className="absolute -top-20 -right-16 h-64 w-64 rounded-full bg-emerald-400/15 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-16 -left-12 h-48 w-48 rounded-full bg-secondary/15 blur-3xl pointer-events-none" />
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-secondary" />

          <div className="relative px-6 sm:px-8 py-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-white/75 uppercase tracking-wider">
                    {new Date().toLocaleDateString("en-IN", {
                      weekday: "long",
                      day: "numeric",
                      month: "long",
                    })}










                  </span>
                  {locationLabel && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-400/15 border border-emerald-400/30 text-xs font-semibold text-emerald-300">
                      <MapPin size={11} />
                      {locationLabel}
                    </span>
                  )}
                  {source === "eligible" && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-400/15 border border-emerald-400/30 text-xs font-semibold text-emerald-300">
                      <CheckCircle2 size={10} /> AI Verified
                    </span>
                  )}
                  {bgRefreshing && source !== "eligible" && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-white/60">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                      Refining eligibility…
                    </span>
                  )}
                </div>

                <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight leading-tight">
                  Welcome back,{" "}
                  <span className="text-emerald-300">
                    {user?.full_name?.split(" ")[0] || "Citizen"}
                  </span>
                </h1>
                <p className="text-white/65 text-sm mt-1.5 leading-snug">
                  {schemesLoading
                    ? "Personalizing your scheme feed…"
                    : localCount > 0
                    ? `${localCount} state & local programs in ${user?.state || "your area"} + ${longFeed.length} total schemes in your personalized feed`
                    : `${longFeed.length} personalized schemes matched to your profile`}
                </p>
              </div>

              {/* actions — Edit Profile */}
              <div className="flex items-center gap-3 shrink-0">
                {!schemesLoading && (
                  <div className="hidden sm:flex flex-col items-center px-5 py-3 rounded-xl bg-white/10 border border-white/15">
                    <span className="font-display text-3xl font-bold text-white leading-none">
                      {longFeed.length}
                    </span>
                    <span className="text-xs text-white/55 mt-1 uppercase tracking-wide">
                      feed schemes
                    </span>
                  </div>
                )}
                <Link
                  href="/onboarding"
                  className="flex items-center gap-2 bg-white text-[#001428] hover:bg-emerald-50 text-sm font-semibold px-4 py-2.5 rounded-xl transition shadow-sm"
                >
                  <UserCheck size={15} className="text-secondary" />
                  Edit Profile
                </Link>
              </div>
            </div>

            {/* category quick-filter tiles */}
            {topCats.length > 0 && (
              <div className="mt-5 pt-5 border-t border-white/10">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {topCats.map(([cat, count]) => {
                    const isActive = categoryFilter === cat;
                    const label = cat.split(",")[0].trim();
                    return (
                      <button
                        key={cat}
                        onClick={() => setCategoryFilter(isActive ? null : cat)}
                        className={`flex items-center gap-3 px-4 py-3 rounded-xl border transition-all text-left ${
                          isActive
                            ? "bg-white text-[#001428] border-white shadow-sm"
                            : "bg-white/[0.07] border-white/12 hover:bg-white/[0.14] hover:border-white/25 text-white"
                        }`}
                      >
                        <CategoryIcon
                          category={cat}
                          size={20}
                          strokeWidth={1.8}
                          className="shrink-0 opacity-90"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate leading-tight">{label}</p>
                          <p className={`text-xs mt-0.5 ${isActive ? "text-on-surface-variant" : "text-white/50"}`}>
                            {count} scheme{count !== 1 ? "s" : ""}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* ── quick tiles row: Bookmarks + Discover ── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-7">
          {bookmarks.slice(0, 2).map((b) => (
            <Link
              key={b.scheme.id}
              href={`/schemes/${b.scheme.slug}`}
              className="col-span-1 bg-surface-container-lowest rounded-xl border border-outline-variant/40 px-4 py-3 hover:border-secondary/50 hover:shadow-card transition group"
            >
              <p className="text-xs text-secondary font-semibold uppercase tracking-wide mb-1 flex items-center gap-1">
                <Bookmark size={10} className="fill-current" /> Bookmarked
              </p>
              <p className="text-sm font-semibold text-on-surface truncate">
                {b.scheme.scheme_name}
              </p>
              <div className="flex items-center justify-between mt-2">
                <span className="text-[11px] px-2 py-0.5 rounded-full font-semibold bg-secondary/10 text-secondary capitalize">
                  {b.status === "preparing" ? "Preparing Docs" : b.status}
                </span>
                <ChevronRight size={13} className="text-outline-variant group-hover:text-secondary transition" />
              </div>
            </Link>
          ))}

          <Link
            href="/bookmarks"
            className={cn(
              "bg-surface-container-lowest border border-outline-variant/40 rounded-xl px-4 py-3 hover:border-secondary/50 hover:shadow-card transition group",
              bookmarks.length === 0 ? "col-span-1 sm:col-span-2" : "col-span-1"
            )}
          >
            <p className="text-xs text-on-surface-variant font-semibold uppercase tracking-wide mb-1">
              Saved List
            </p>
            <p className="text-sm font-semibold text-on-surface flex items-center gap-1.5">
              <Bookmark size={14} className="text-secondary" />
              My Bookmarks ({bookmarks.length})
            </p>
            <div className="flex items-center justify-between mt-2">
              <span className="text-xs text-on-surface-variant">
                {bookmarks.length ? "Manage saved schemes & notes" : "Save schemes to track later"}
              </span>
              <ChevronRight size={13} className="text-outline-variant group-hover:text-secondary transition" />
            </div>
          </Link>

          <Link
            href="/schemes"
            className={cn(
              "bg-secondary/10 border border-secondary/25 rounded-xl px-4 py-3 hover:bg-secondary/15 hover:border-secondary/50 transition group",
              bookmarks.length === 0 ? "col-span-1 sm:col-span-2" : "col-span-1"
            )}
          >
            <p className="text-xs text-secondary font-semibold uppercase tracking-wide mb-1">
              Explore
            </p>
            <p className="text-sm font-semibold text-on-surface">All Schemes &amp; AI Search</p>
            <div className="flex items-center justify-between mt-2">
              <span className="text-xs text-on-surface-variant">Instant filters &amp; search</span>
              <ArrowRight size={13} className="text-secondary group-hover:translate-x-0.5 transition" />
            </div>
          </Link>
        </div>

        {/* ── recently viewed strip ── */}
        {recentlyViewed.length > 0 && (
          <div className="mb-7">
            <div className="flex items-center gap-2 mb-2.5">
              <Clock size={14} className="text-secondary" />
              <h2 className="text-xs font-bold uppercase tracking-widest text-on-surface-variant">
                Recently Viewed
              </h2>
            </div>
            <div className="flex gap-2.5 overflow-x-auto pb-1 scrollbar-hide">
              {recentlyViewed.slice(0, 6).map((s) => (
                <Link
                  key={s.id}
                  href={`/schemes/${s.slug}`}
                  className="shrink-0 max-w-[240px] bg-surface-container-lowest border border-outline-variant/40 hover:border-secondary/50 rounded-xl px-3.5 py-2.5 transition"
                >
                  <p className="text-xs font-semibold text-on-surface truncate">{s.scheme_name}</p>
                  <p className="text-[11px] text-secondary mt-0.5 truncate">{s.level}</p>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* ── personalized long scheme feed ── */}
        <div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-display font-bold text-on-surface flex items-center gap-2 text-lg sm:text-xl">
                {source === "eligible" ? (
                  <>
                    <CheckCircle2 size={18} className="text-secondary" />
                    Personalized Eligible Scheme Feed
                  </>
                ) : (
                  <>
                    <Sparkles size={18} className="text-secondary" />
                    Personalized Scheme Feed
                  </>
                )}
                {categoryFilter && (
                  <span className="text-secondary font-normal text-base">
                    · {categoryFilter.split(",")[0].trim()}
                  </span>
                )}
              </h2>
              <p className="text-xs text-on-surface-variant mt-0.5">
                Showing {user?.state ? `${user.district ? `${user.district} & ` : ""}${user.state} schemes first` : "top matched schemes"}, followed by Central &amp; national programs
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: "all" as const, label: "All Personalized" },
                { id: "local" as const, label: user?.state ? `${user.state} & Local (${localCount})` : "State & Local" },
                { id: "central" as const, label: "Central Govt" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setScopeFilter(tab.id)}
                  className={cn(
                    "px-3 py-1.5 rounded-full text-xs font-semibold border transition-all",
                    scopeFilter === tab.id
                      ? "bg-primary text-white border-primary shadow-sm"
                      : "bg-surface-container-lowest text-on-surface-variant border-outline-variant/60 hover:border-secondary/50"
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* category filter strip */}
          <div className="mb-5 overflow-x-auto pb-1">
            <CategoryFilter selected={categoryFilter} onChange={setCategoryFilter} />
          </div>

          {schemesLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-start">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="bg-surface-container-lowest rounded-2xl h-48 shimmer" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="bg-surface-container-lowest rounded-2xl border border-dashed border-outline-variant p-12 text-center">
              <div className="flex justify-center mb-3">
                <div className="w-12 h-12 rounded-full bg-surface-container-low flex items-center justify-center">
                  <Search size={22} className="text-outline" />
                </div>
              </div>
              <p className="font-display font-semibold text-on-surface text-base mb-1">
                No schemes match this filter
              </p>
              <p className="text-sm text-on-surface-variant">
                Try switching back to All Personalized or clearing your category filter.
              </p>
              <button
                onClick={() => {
                  setCategoryFilter(null);
                  setScopeFilter("all");
                }}
                className="mt-3 text-sm text-secondary hover:underline font-semibold"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
                {displayedSchemes.map((s) => (
                  <SchemeCard
                    key={s.id}
                    scheme={s}
                    showEligibility={source === "eligible" || s.eligible !== undefined}
                  />
                ))}
              </div>

              {/* Infinite scroll sentinel & manual load more of cource this real  */}
              <div ref={loadMoreRef} className="mt-8 flex flex-col items-center gap-3">
                {visibleCount < filtered.length ? (
                  <button
                    onClick={() => setVisibleCount((v) => Math.min(v + FEED_BATCH, filtered.length))}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/60 hover:border-secondary text-sm font-semibold text-on-surface hover:text-secondary shadow-sm transition"
                  >
                    <ChevronDown size={16} />
                    Load More Schemes ({filtered.length - visibleCount} remaining)
                  </button>
                ) : (
                  <p className="text-xs text-on-surface-variant py-2">
                    Showing all {filtered.length} schemes in your personalized feed
                  </p>
                )}
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { schemes as schemesApi, Scheme } from "@/lib/api";
import { useBookmarks, recordRecentlyViewed } from "@/lib/bookmarks";
import { useCompare } from "@/lib/compare";
import Navbar from "@/components/Navbar";
import CategoryIcon from "@/components/CategoryIcon";
import SchemeMarkdown from "@/components/SchemeMarkdown";
import DishaExplainer from "@/components/DishaExplainer";
import { cn, classifySchemeLocation, stripMarkdown, sanitizeEligibilityReason } from "@/lib/utils";
import {
  ArrowLeft,
  CheckCircle2,
  FileText,
  Users,
  Tag,
  AlertCircle,
  Sparkles,
  Bookmark,
  MapPin,
  Scale,
  Share2,
  Printer,
  CheckSquare,
  Square,
} from "lucide-react";
import Link from "next/link";
import toast from "react-hot-toast";

const LEVEL_PILL: Record<string, string> = {
  Central:         "bg-primary text-white",
  State:           "bg-secondary/10 text-secondary border border-secondary/30",
  "State-Central": "bg-surface-container text-on-surface border border-outline-variant/60",
};

function InfoSection({
  icon: Icon,
  title,
  content,
  aiContent,
  loading,
}: {
  icon: React.ElementType;
  title: string;
  content: string;
  aiContent?: string;
  loading?: boolean;
}) {
  const [showOriginal, setShowOriginal] = useState(false);
  const displayText = !showOriginal && aiContent ? aiContent : content;

  return (
    <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 p-5 shadow-card">
      <div className="flex items-center justify-between mb-3.5">
        <h3 className="flex items-center gap-2 font-display font-bold text-on-surface text-[15px]">
          <Icon size={16} className="text-secondary" />
          {title}
        </h3>
        {loading ? (
          <span className="flex items-center gap-1 text-[10px] text-secondary/70 font-semibold bg-secondary/10 px-2.5 py-0.5 rounded-full animate-pulse">
            <Sparkles size={9} /> Simplifying…
          </span>
        ) : aiContent ? (
          <button
            onClick={() => setShowOriginal((p) => !p)}
            className="flex items-center gap-1 text-[11px] text-secondary font-semibold bg-secondary/10 hover:bg-secondary/20 px-2.5 py-1 rounded-full transition"
          >
            <Sparkles size={10} />
            {showOriginal ? "Show AI simplified" : "Show official text"}
          </button>
        ) : null}
      </div>

      {loading && !aiContent ? (
        <div className="space-y-2">
          <div className="h-3 shimmer rounded w-full" />
          <div className="h-3 shimmer rounded w-5/6" />
          <div className="h-3 shimmer rounded w-4/6" />
        </div>
      ) : (
        <SchemeMarkdown text={displayText} />
      )}
    </div>
  );
}

function parseDocChecklist(raw?: string): string[] {
  if (!raw) return [];
  return raw
    .replace(/\s+(?=\((?:[ivxlcdm]+|[a-z])\)\s+)/gi, "\n")
    .split(/\n+/)
    .map((l) => l.replace(/^[•\-*\d.)]+\s*/, "").trim())
    .filter((l) => l.length > 2 && !/no specific documents/i.test(l));
}

export default function SchemeDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { user, loading } = useAuth();
  const router = useRouter();
  const { isBookmarked, getBookmark, toggleBookmark, updateBookmark } = useBookmarks();
  const { isCompared, toggleCompare } = useCompare();

  const [scheme, setScheme] = useState<Scheme | null>(null);
  const [fetching, setFetching] = useState(true);
  const [summaryLoading, setSummaryLoading] = useState(false);

  useEffect(() => {
    if (!loading && !user) router.push("/login");
  }, [user, loading, router]);

  useEffect(() => {
    if (!user || !slug) return;

    setFetching(true);

    schemesApi
      .getBySlug(slug)
      .then((data) => {
        setScheme(data);
        recordRecentlyViewed(user.id, data);

        if (!data.summary) {
          setSummaryLoading(true);
          schemesApi
            .getSummary(slug)
            .then((ai) => {
              setScheme((prev) =>
                prev
                  ? {
                      ...prev,
                      summary: ai.summary,
                      benefits_simple: ai.benefits_simple,
                      eligibility_simple: ai.eligibility_simple,
                      documents_simple: ai.documents_simple,
                    }
                  : prev
              );
            })
            .catch(() => {})
            .finally(() => setSummaryLoading(false));
        }
      })
      .catch(() => router.push("/schemes"))
      .finally(() => setFetching(false));
  }, [user, slug, router]);

  const docItems = useMemo(
    () => parseDocChecklist(scheme?.documents_simple || scheme?.documents),
    [scheme?.documents_simple, scheme?.documents]
  );

  if (loading || fetching) {
    return (
      <div className="min-h-screen bg-surface">
        <Navbar />
        <div className="max-w-4xl mx-auto px-4 py-10 space-y-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-40 shimmer rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  if (!scheme) return null;

  const bookmarked = isBookmarked(scheme.id);
  const bookmarkEntry = getBookmark(scheme.id);
  const checkedDocs = bookmarkEntry?.checkedDocs || [];
  const compared = isCompared(scheme.id);
  const loc = classifySchemeLocation(scheme, user?.state, user?.district);
  const levelPill = LEVEL_PILL[scheme.level] || "bg-surface-container text-on-surface-variant";
  const cleanEligibilityReason = sanitizeEligibilityReason(scheme.eligibility_reason);
  const showEligibilityStatus =
    scheme.eligible === true || (scheme.eligible === false && cleanEligibilityReason !== null);

  const handleBookmarkToggle = () => {
    const added = toggleBookmark(scheme);
    toast.success(added ? "Scheme bookmarked!" : "Removed from bookmarks");
  };

  const handleToggleDocCheck = (docLabel: string) => {
    if (!bookmarked) {
      toggleBookmark(scheme);
    }
    const next = checkedDocs.includes(docLabel)
      ? checkedDocs.filter((d) => d !== docLabel)
      : [...checkedDocs, docLabel];
    updateBookmark(scheme.id, { checkedDocs: next });
  };

  const handleShare = async () => {
    const text = `${scheme.scheme_name}\n\n${stripMarkdown(scheme.summary || scheme.details)}\n\nView on Scheme Sarthi: ${window.location.href}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: scheme.scheme_name, text, url: window.location.href });
      } else {
        await navigator.clipboard.writeText(text);
        toast.success("Scheme summary copied to clipboard!");
      }
    } catch {}
  };

  return (
    <div className="min-h-screen bg-surface">
      <Navbar />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-7">
        <div className="flex items-center justify-between gap-3 mb-5">
          <Link
            href="/schemes"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-on-surface-variant hover:text-secondary transition-colors"
          >
            <ArrowLeft size={14} /> Back to Schemes
          </Link>

          <div className="flex items-center gap-2">
            <button
              onClick={() => toggleCompare(scheme)}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition",
                compared
                  ? "bg-primary text-white border-primary"
                  : "bg-white text-on-surface-variant border-outline-variant/60 hover:border-secondary"
              )}
            >
              <Scale size={13} />
              {compared ? "Comparing" : "Compare"}
            </button>
            <button
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border bg-white text-on-surface-variant border-outline-variant/60 hover:border-secondary transition"
            >
              <Share2 size={13} />
              Share
            </button>
            <button
              onClick={() => window.print()}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border bg-white text-on-surface-variant border-outline-variant/60 hover:border-secondary transition"
            >
              <Printer size={13} />
              Print
            </button>
          </div>
        </div>

        {/* ── hero card ── */}
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 overflow-hidden mb-5 shadow-card">
          <div className="tricolor-bar h-[3px] w-full" />

          <div className="p-6 md:p-8">
            {/* badge row */}
            <div className="flex flex-wrap gap-2 mb-5">
              <span className={cn("text-[11px] px-2.5 py-1 rounded-full font-semibold", levelPill)}>
                {scheme.level} Government
              </span>
              {loc.isLocal && loc.label && (
                <span className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                  <MapPin size={11} />
                  {loc.label}
                </span>
              )}
              <span className="text-[11px] px-2.5 py-1 rounded-full bg-secondary/10 text-secondary border border-secondary/20 font-semibold">
                {scheme.scheme_category}
              </span>
              {showEligibilityStatus && (
                <span
                  className={cn(
                    "text-[11px] px-2.5 py-1 rounded-full font-semibold flex items-center gap-1",
                    scheme.eligible
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-surface-container text-on-surface-variant border border-outline-variant/40"
                  )}
                >
                  {scheme.eligible ? <CheckCircle2 size={11} /> : <AlertCircle size={11} />}
                  {scheme.eligible ? "You may be eligible" : "Eligibility unclear"}
                </span>
              )}
            </div>

            {/* title row */}
            <div className="flex items-start gap-4 mb-5">
              <div className="w-14 h-14 bg-surface-container-low rounded-2xl flex items-center justify-center shrink-0 border border-outline-variant/40">
                <CategoryIcon category={scheme.scheme_category} size={28} strokeWidth={1.6} className="text-secondary" />
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="font-display text-xl md:text-2xl font-bold text-on-surface leading-tight mb-2">
                  {scheme.scheme_name}
                </h1>
                {cleanEligibilityReason && (
                  <p
                    className={cn(
                      "text-[12px] px-3 py-1.5 rounded-xl inline-block border",
                      scheme.eligible
                        ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                        : "bg-surface-container text-on-surface-variant border-outline-variant/40"
                    )}
                  >
                    {cleanEligibilityReason}
                  </p>
                )}
              </div>
            </div>

            {/* tags */}
            {scheme.tags && scheme.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-5">
                {scheme.tags.map((t) => (
                  <span
                    key={t}
                    className="flex items-center gap-1 text-[11px] bg-primary-fixed/60 text-primary px-2.5 py-0.5 rounded-full font-medium"
                  >
                    <Tag size={9} />
                    {t}
                  </span>
                ))}
              </div>
            )}

            {/* AI summary / details formatted cleanly */}
            <div className="bg-surface-container-low/70 border border-outline-variant/30 rounded-2xl p-4 sm:p-5 mb-6">
              {summaryLoading && !scheme.summary ? (
                <div className="space-y-2">
                  <div className="h-3 shimmer rounded w-full" />
                  <div className="h-3 shimmer rounded w-5/6" />
                </div>
              ) : (
                <SchemeMarkdown text={scheme.summary || scheme.details} />
              )}
            </div>

            {/* Bookmark CTA strip (replaces Apply & Official Portal) */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-5 border-t border-surface-container">
              <div>
                <p className="text-[14px] font-semibold text-on-surface mb-0.5">
                  Save this scheme for quick access
                </p>
                <p className="text-[12px] text-on-surface-variant">
                  Bookmark it to track your document readiness and revisit anytime in Bookmarks.
                </p>
              </div>
              <div className="flex items-center gap-2.5 shrink-0">
                {bookmarked && (
                  <select
                    value={bookmarkEntry?.status || "saved"}
                    onChange={(e) =>
                      updateBookmark(scheme.id, {
                        status: e.target.value as "saved" | "preparing" | "ready",
                      })
                    }
                    className="form-input py-2.5 px-3 text-xs font-semibold w-auto"
                    aria-label="Bookmark readiness status"
                  >
                    <option value="saved">Saved</option>
                    <option value="preparing">Preparing Docs</option>
                    <option value="ready">Ready</option>
                  </select>
                )}
                <button
                  onClick={handleBookmarkToggle}
                  className={cn(
                    "inline-flex items-center justify-center gap-2 font-semibold rounded-xl px-6 py-3 text-[14px] transition-all shadow-sm",
                    bookmarked
                      ? "bg-primary text-white hover:bg-primary-container"
                      : "bg-secondary text-white hover:opacity-90"
                  )}
                >
                  <Bookmark size={16} className={bookmarked ? "fill-current" : ""} />
                  {bookmarked ? "Bookmarked" : "Bookmark Scheme"}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* ── detail sections (with fixed markdown & list formatting) ── */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <InfoSection
            icon={CheckCircle2}
            title="Benefits"
            content={scheme.benefits}
            aiContent={scheme.benefits_simple}
            loading={summaryLoading && !scheme.benefits_simple}
          />
          <InfoSection
            icon={Users}
            title="Eligibility Criteria"
            content={scheme.eligibility}
            aiContent={scheme.eligibility_simple}
            loading={summaryLoading && !scheme.eligibility_simple}
          />
        </div>

        {(scheme.documents || scheme.documents_simple) && (
          <div className="mb-4">
            <InfoSection
              icon={FileText}
              title="Required Documents"
              content={scheme.documents || ""}
              aiContent={scheme.documents_simple}
              loading={summaryLoading && !scheme.documents_simple}
            />
          </div>
        )}

        {/* ── Interactive Document Readiness Checklist ── */}
        {docItems.length > 0 && (
          <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 p-5 shadow-card mb-6">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="font-display font-bold text-on-surface text-[15px]">
                  Document Readiness Checklist
                </h3>
                <p className="text-xs text-on-surface-variant">
                  Tick off the documents you already have ready ({checkedDocs.length}/{docItems.length})
                </p>
              </div>
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-secondary/10 text-secondary">
                {Math.round((checkedDocs.length / docItems.length) * 100)}% Ready
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {docItems.map((doc) => {
                const checked = checkedDocs.includes(doc);
                return (
                  <button
                    key={doc}
                    type="button"
                    onClick={() => handleToggleDocCheck(doc)}
                    className={cn(
                      "flex items-start gap-2.5 p-3 rounded-xl border text-left text-xs transition",
                      checked
                        ? "bg-emerald-50/80 border-emerald-200 text-emerald-900"
                        : "bg-surface-container-low/50 border-outline-variant/30 text-on-surface-variant hover:border-secondary/40"
                    )}
                  >
                    {checked ? (
                      <CheckSquare size={15} className="text-secondary shrink-0 mt-0.5" />
                    ) : (
                      <Square size={15} className="text-outline shrink-0 mt-0.5" />
                    )}
                    <span className={checked ? "line-through opacity-80" : ""}>{doc}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </main>

      {/* mobile sticky bookmark CTA */}
      <div className="sm:hidden fixed bottom-0 left-0 right-0 bg-surface-container-lowest border-t border-outline-variant/40 p-4 z-30">
        <button
          onClick={handleBookmarkToggle}
          className={cn(
            "w-full flex items-center justify-center gap-2 font-semibold rounded-xl py-3.5 text-[14px] shadow-sm",
            bookmarked ? "bg-primary text-white" : "bg-secondary text-white"
          )}
        >
          <Bookmark size={16} className={bookmarked ? "fill-current" : ""} />
          {bookmarked ? "Bookmarked" : "Bookmark Scheme"}
        </button>
      </div>
      <div className="sm:hidden h-20" />

      {/* ── Disha AI Scheme Explainer (side pop-up) ── */}
      <DishaExplainer scheme={scheme} user={user} />
    </div>
  );
}

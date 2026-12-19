"use client";

import Link from "next/link";
import { Scheme } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { useBookmarks } from "@/lib/bookmarks";
import { useCompare } from "@/lib/compare";
import { cn, stripMarkdown, classifySchemeLocation, sanitizeEligibilityReason } from "@/lib/utils";
import { CheckCircle2, XCircle, ArrowRight, Bookmark, MapPin, Scale } from "lucide-react";
import CategoryIcon from "@/components/CategoryIcon";
import toast from "react-hot-toast";

interface Props {
  scheme: Scheme;
  showEligibility?: boolean;
  compact?: boolean;
}

const LEVEL_PILL: Record<string, string> = {
  Central:         "bg-primary text-white",
  State:           "bg-secondary/10 text-secondary border border-secondary/30",
  "State-Central": "bg-surface-container text-on-surface border border-outline-variant/60",
};

const CAT_BAR: Record<string, string> = {
  "Agriculture,Rural & Environment":           "bg-lime-500",
  "Banking,Financial Services and Insurance":  "bg-blue-500",
  "Business & Entrepreneurship":               "bg-orange-400",
  "Education & Learning":                      "bg-sky-500",
  "Health & Wellness":                         "bg-rose-400",
  "Housing & Shelter":                         "bg-amber-400",
  "Public Safety,Law & Justice":               "bg-slate-600",
  "Science, IT & Communications":              "bg-cyan-500",
  "Skills & Employment":                       "bg-violet-500",
  "Social welfare & Empowerment":              "bg-teal-500",
  "Sports & Culture":                          "bg-pink-400",
  "Transport & Infrastructure":                "bg-indigo-500",
  "Travel & Tourism":                          "bg-emerald-400",
  "Utility & Sanitation":                      "bg-yellow-500",
  "Women and Child":                           "bg-fuchsia-400",
};

const CAT_ICON_BG: Record<string, string> = {
  "Agriculture,Rural & Environment":           "bg-lime-50   text-lime-600",
  "Banking,Financial Services and Insurance":  "bg-blue-50   text-blue-600",
  "Business & Entrepreneurship":               "bg-orange-50 text-orange-600",
  "Education & Learning":                      "bg-sky-50    text-sky-600",
  "Health & Wellness":                         "bg-rose-50   text-rose-500",
  "Housing & Shelter":                         "bg-amber-50  text-amber-600",
  "Public Safety,Law & Justice":               "bg-slate-100 text-slate-600",
  "Science, IT & Communications":              "bg-cyan-50   text-cyan-600",
  "Skills & Employment":                       "bg-violet-50 text-violet-600",
  "Social welfare & Empowerment":              "bg-teal-50   text-teal-600",
  "Sports & Culture":                          "bg-pink-50   text-pink-500",
  "Transport & Infrastructure":                "bg-indigo-50 text-indigo-600",
  "Travel & Tourism":                          "bg-emerald-50 text-emerald-600",
  "Utility & Sanitation":                      "bg-yellow-50 text-yellow-600",
  "Women and Child":                           "bg-fuchsia-50 text-fuchsia-500",
};

const SHORT_CAT: Record<string, string> = {
  "Agriculture,Rural & Environment":           "Agriculture",
  "Banking,Financial Services and Insurance":  "Banking",
  "Business & Entrepreneurship":               "Business",
  "Education & Learning":                      "Education",
  "Health & Wellness":                         "Health",
  "Housing & Shelter":                         "Housing",
  "Public Safety,Law & Justice":               "Law & Justice",
  "Science, IT & Communications":              "Science & IT",
  "Skills & Employment":                       "Employment",
  "Social welfare & Empowerment":              "Social Welfare",
  "Sports & Culture":                          "Sports",
  "Transport & Infrastructure":                "Transport",
  "Travel & Tourism":                          "Travel",
  "Utility & Sanitation":                      "Utilities",
  "Women and Child":                           "Women & Child",
};

function MatchBadge({ score }: { score: number }) {
  const pct = Math.round(score);
  const color =
    pct >= 80
      ? "bg-emerald-100 text-emerald-800 border-emerald-200"
      : pct >= 55
      ? "bg-amber-50 text-amber-700 border-amber-200"
      : "bg-surface-container text-on-surface-variant border-outline-variant/50";
  return (
    <span className={cn("text-[10px] font-bold px-1.5 py-0.5 rounded-full border shrink-0", color)}>
      {pct}% match
    </span>
  );
}

export default function SchemeCard({ scheme, showEligibility = false, compact = false }: Props) {
  const { user } = useAuth();
  const { isBookmarked, toggleBookmark } = useBookmarks();
  const { isCompared, toggleCompare } = useCompare();

  const bookmarked = isBookmarked(scheme.id);
  const compared = isCompared(scheme.id);

  const primaryCat = scheme.scheme_category?.split(",")[0]?.trim() ?? scheme.scheme_category;
  const bar = CAT_BAR[primaryCat] ?? CAT_BAR[scheme.scheme_category] ?? "bg-secondary";
  const iconBg = CAT_ICON_BG[primaryCat] ?? CAT_ICON_BG[scheme.scheme_category] ?? "bg-surface-container text-secondary";
  const levelPill = LEVEL_PILL[scheme.level] ?? "bg-surface-container text-on-surface-variant";
  const catLabel = SHORT_CAT[primaryCat] ?? SHORT_CAT[scheme.scheme_category] ?? primaryCat;

  const loc = classifySchemeLocation(scheme, user?.state, user?.district);
  const cleanDetails = stripMarkdown(scheme.summary || scheme.details);
  const cleanBenefits = stripMarkdown(scheme.benefits_simple || scheme.benefits);
  const cleanEligReason = sanitizeEligibilityReason(scheme.eligibility_reason);

  const handleBookmark = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const added = toggleBookmark(scheme);
    toast.success(added ? "Saved to Bookmarks" : "Removed from Bookmarks");
  };

  const handleCompare = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleCompare(scheme);
  };

  return (
    <Link href={`/schemes/${scheme.slug}`} className="block group min-w-0 w-full h-full">
      <article
        className={cn(
          "bg-surface-container-lowest rounded-2xl border overflow-hidden flex flex-col h-full transition-all duration-200 scheme-card",
          loc.isLocal
            ? "border-secondary/40 ring-1 ring-secondary/10 hover:border-secondary"
            : "border-outline-variant/40 hover:border-secondary/50"
        )}
      >
        {/* category colour bar */}
        <div className={cn("h-[3px] w-full", bar)} />

        <div className={cn("flex flex-col flex-1", compact ? "p-4" : "p-5")}>
          {/* header row */}
          <div className="flex items-start gap-3 mb-3">
            <div
              className={cn(
                "rounded-xl flex items-center justify-center shrink-0 border border-outline-variant/20",
                iconBg,
                compact ? "w-10 h-10" : "w-11 h-11"
              )}
            >
              <CategoryIcon category={scheme.scheme_category} size={compact ? 18 : 20} strokeWidth={1.8} />
            </div>

            <div className="min-w-0 flex-1 overflow-hidden">
              <h3
                className={cn(
                  "font-semibold text-on-surface group-hover:text-secondary transition-colors leading-snug line-clamp-2",
                  compact ? "text-sm" : "text-[14.5px]"
                )}
              >
                {scheme.scheme_name}
              </h3>
              <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                <span className={cn("text-[10px] px-2 py-0.5 rounded-full font-bold whitespace-nowrap", levelPill)}>
                  {scheme.level}
                </span>
                {loc.isLocal && loc.label && (
                  <span className="inline-flex items-center gap-0.5 text-[10px] px-2 py-0.5 rounded-full font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap">
                    <MapPin size={9} />
                    {loc.label}
                  </span>
                )}
                {!loc.isLocal && loc.tier === 3 && loc.label && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full font-medium bg-surface-container-low text-on-surface-variant whitespace-nowrap">
                    {loc.label}
                  </span>
                )}
                <span className="text-[11px] text-on-surface-variant truncate">{catLabel}</span>
              </div>
            </div>

            {/* right badges & actions */}
            <div className="shrink-0 flex flex-col items-end gap-1.5 mt-0.5">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleCompare}
                  title={compared ? "Remove from comparison" : "Compare scheme"}
                  className={cn(
                    "p-1.5 rounded-lg border transition-all",
                    compared
                      ? "bg-primary text-white border-primary"
                      : "bg-surface-container-low text-on-surface-variant border-outline-variant/40 hover:border-secondary/50 hover:text-secondary"
                  )}
                >
                  <Scale size={13} />
                </button>
                <button
                  type="button"
                  onClick={handleBookmark}
                  title={bookmarked ? "Remove bookmark" : "Bookmark scheme"}
                  className={cn(
                    "p-1.5 rounded-lg border transition-all",
                    bookmarked
                      ? "bg-secondary text-white border-secondary shadow-sm"
                      : "bg-surface-container-low text-on-surface-variant border-outline-variant/40 hover:border-secondary/50 hover:text-secondary"
                  )}
                >
                  <Bookmark size={13} className={bookmarked ? "fill-current" : ""} />
                </button>
              </div>
              {typeof scheme.match_score === "number" && <MatchBadge score={scheme.match_score} />}
              {showEligibility &&
                (scheme.eligible === true || (scheme.eligible === false && cleanEligReason !== null)) &&
                (scheme.eligible ? (
                  <CheckCircle2 size={15} className="text-secondary" />
                ) : (
                  <XCircle size={15} className="text-outline-variant" />
                ))}
            </div>
          </div>

          {/* description */}
          {!compact && (
            <p className="text-[12.5px] text-on-surface-variant leading-relaxed line-clamp-2 mb-3">
              {cleanDetails}
            </p>
          )}

          {/* eligibility reason */}
          {showEligibility && cleanEligReason && (
            <div
              className={cn(
                "text-[11px] px-2.5 py-1.5 rounded-lg mb-3 leading-snug border",
                scheme.eligible
                  ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                  : "bg-surface-container-low text-on-surface-variant border-outline-variant/40"
              )}
            >
              {cleanEligReason}
            </div>
          )}

          <div className="flex-1" />

          {/* footer */}
          <div className="flex items-center justify-between pt-3 border-t border-surface-container mt-2">
            <p className="text-[11px] text-on-surface-variant/80 truncate flex-1 min-w-0 mr-2">
              {cleanBenefits.slice(0, 72)}
              {cleanBenefits.length > 72 ? "…" : ""}
            </p>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-secondary shrink-0">
              Details
              <ArrowRight size={13} className="group-hover:translate-x-0.5 transition-all" />
            </span>
          </div>
        </div>
      </article>
    </Link>
  );
}

import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import type { Scheme, UserProfile } from "./api";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number): string {
  if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(1)}Cr`;
  if (amount >= 100000)   return `₹${(amount / 100000).toFixed(1)}L`;
  if (amount >= 1000)     return `₹${(amount / 1000).toFixed(0)}K`;
  return `₹${amount}`;
}

export function formatDate(dateStr: string): string {
  if (!dateStr) return "";
  try {
    return new Date(dateStr).toLocaleDateString("en-IN", {
      day: "numeric", month: "short", year: "numeric",
    });
  } catch {
    return dateStr;
  }
}

export function timeAgo(dateStr: string): string {
  const now  = new Date();
  const date = new Date(dateStr);
  const diff = Math.floor((now.getTime() - date.getTime()) / 1000);
  if (diff < 60)    return `${diff}s ago`;
  if (diff < 3600)  return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

// ── DB category names (as stored in government_schemes.scheme_category) ─────
// Values in DB can be comma-joined multi-category strings.
// Use containsCategory() for filtering.
export const DB_CATEGORIES = [
  "Agriculture,Rural & Environment",
  "Banking,Financial Services and Insurance",
  "Business & Entrepreneurship",
  "Education & Learning",
  "Health & Wellness",
  "Housing & Shelter",
  "Public Safety,Law & Justice",
  "Science, IT & Communications",
  "Skills & Employment",
  "Social welfare & Empowerment",
  "Sports & Culture",
  "Transport & Infrastructure",
  "Travel & Tourism",
  "Utility & Sanitation",
  "Women and Child",
] as const;

export type DBCategory = typeof DB_CATEGORIES[number];

/**
 * Returns true if a scheme's scheme_category value (which may be a
 * comma-joined multi-category string like "Education & Learning, Health & Wellness")
 * contains the given filter category.
 */
export function containsCategory(schemeCategory: string, filter: string): boolean {
  if (!schemeCategory || !filter) return false;
  if (schemeCategory === filter) return true;
  return schemeCategory
    .split(",")
    .map((s) => s.trim())
    .some((s) => s === filter);
}

// No emojis — icons are SVGs via CategoryIcon component (components/CategoryIcon.tsx).
// Kept as empty maps for backwards-compat imports that reference CATEGORY_ICONS.
export const CATEGORY_ICONS: Record<string, string> = {};
export const CATEGORY_EMOJI: Record<string, string> = {};

export const LEVEL_COLORS: Record<string, string> = {
  Central:         "bg-slate-900 text-white",
  State:           "bg-white text-slate-900 border border-slate-300",
  "State-Central": "bg-slate-100 text-slate-700 border border-slate-200",
};

export const STATUS_CONFIG: Record<string, { label: string; color: string; icon: string }> = {
  queued:       { label: "Queued",           color: "bg-yellow-100 text-yellow-800", icon: "clock" },
  running:      { label: "Agent Running",    color: "bg-blue-100   text-blue-800",   icon: "bot"   },
  completed:    { label: "Completed",        color: "bg-green-100  text-green-800",  icon: "check" },
  failed:       { label: "Failed",           color: "bg-red-100    text-red-800",    icon: "x"     },
  needs_review: { label: "Needs Your Input", color: "bg-orange-100 text-orange-800", icon: "eye"   },
};

export const STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh",
  "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka",
  "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram",
  "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu",
  "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
  "Andaman and Nicobar Islands", "Chandigarh", "Dadra and Nagar Haveli",
  "Daman and Diu", "Delhi", "Jammu and Kashmir", "Ladakh", "Lakshadweep", "Puducherry",
];

export const DOC_TYPE_LABELS: Record<string, string> = {
  aadhaar:               "Aadhaar Card",
  pan:                   "PAN Card",
  income_certificate:    "Income Certificate",
  caste_certificate:     "Caste Certificate",
  domicile_certificate:  "Domicile Certificate",
  birth_certificate:     "Birth Certificate",
  marksheet:             "Marksheet / Certificate",
  bank_passbook:         "Bank Passbook",
  photo:                 "Passport Photo",
  signature:             "Signature",
  disability_certificate:"Disability Certificate",
  farmer_id:             "Farmer ID / Kisan Card",
};

/** Strip markdown & inline list tokens for clean single-line card previews */
export function stripMarkdown(text?: string | null): string {
  if (!text) return "";
  return text
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[*_`~#>]+/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Hide cached backend LLM error strings from user-facing eligibility banners */
export function sanitizeEligibilityReason(reason?: string | null): string | null {
  if (!reason) return null;
  const trimmed = reason.trim();
  if (!trimmed) return null;
  if (
    /check failed|error code|unknown request url|openai\/v1|traceback|status_code|\{\s*'error'/i.test(
      trimmed
    )
  ) {
    return null;
  }
  return trimmed;
}

export interface LocationClassification {
  tier: 0 | 1 | 2 | 3; // 0: District/Local, 1: User's State, 2: Central/All-India, 3: Other State
  label: string | null;
  matchedState: string | null;
  isLocal: boolean;
}

const STATE_ALIASES: Record<string, string[]> = {
  "Delhi": ["delhi", "nct of delhi", "new delhi"],
  "Jammu and Kashmir": ["jammu and kashmir", "jammu & kashmir", "j&k"],
  "Andaman and Nicobar Islands": ["andaman", "nicobar"],
  "Dadra and Nagar Haveli": ["dadra", "nagar haveli"],
  "Daman and Diu": ["daman", "diu"],
};

function matchesTerm(haystack: string, term: string): boolean {
  const clean = term.trim().toLowerCase();
  if (clean.length < 3) return false;
  const escaped = clean.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`\\b${escaped}\\b`, "i").test(haystack);
}

/**
 * Classifies a scheme by geographic relevance to the user:
 * 0 = District / Local Government program
 * 1 = User's State scheme
 * 2 = Central / Pan-India scheme
 * 3 = Another State's scheme
 */
export function classifySchemeLocation(
  scheme: Pick<Scheme, "scheme_name" | "details" | "eligibility" | "level" | "tags">,
  userState?: string | null,
  userDistrict?: string | null
): LocationClassification {
  const haystack = [
    scheme.scheme_name || "",
    scheme.details || "",
    scheme.eligibility || "",
    (scheme.tags || []).join(" "),
  ]
    .join(" ")
    .toLowerCase();

  const district = (userDistrict || "").trim();
  const state = (userState || "").trim();

  if (district.length >= 3 && matchesTerm(haystack, district)) {
    return {
      tier: 0,
      label: `Local · ${district}`,
      matchedState: state || null,
      isLocal: true,
    };
  }

  if (state) {
    const aliases = STATE_ALIASES[state] || [state.toLowerCase()];
    if (aliases.some((a) => matchesTerm(haystack, a))) {
      return {
        tier: 1,
        label: `${state} Scheme`,
        matchedState: state,
        isLocal: true,
      };
    }
  }

  // Check if it explicitly mentions another Indian state (for State-level schemes)
  const levelLower = (scheme.level || "").toLowerCase();
  if (levelLower.includes("state")) {
    for (const s of STATES) {
      if (state && s.toLowerCase() === state.toLowerCase()) continue;
      const aliases = STATE_ALIASES[s] || [s.toLowerCase()];
      if (aliases.some((a) => matchesTerm(haystack, a))) {
        return {
          tier: 3,
          label: `${s} Scheme`,
          matchedState: s,
          isLocal: false,
        };
      }
    }
  }

  if (levelLower === "central") {
    return {
      tier: 2,
      label: "All India · Central",
      matchedState: null,
      isLocal: false,
    };
  }

  return {
    tier: 2,
    label: scheme.level || null,
    matchedState: null,
    isLocal: false,
  };
}

/** Client-side demographic match score (0–100) for fast sorting & display */
export function computeClientMatchScore(
  user: UserProfile | null | undefined,
  scheme: Scheme
): number {
  if (typeof scheme.match_score === "number" && scheme.match_score > 0) {
    return scheme.match_score;
  }
  if (!user) return 40;

  let score = 0;
  const cat = (scheme.scheme_category || "").toLowerCase();
  const elig = (scheme.eligibility || "").toLowerCase();
  const occ = (user.occupation || "").toLowerCase();

  if (user.is_farmer || occ.includes("farmer")) {
    if (cat.includes("agricultur") || cat.includes("rural")) score += 30;
    else if (elig.includes("farmer") || elig.includes("kisan")) score += 20;
  }
  if (user.is_student || occ.includes("student")) {
    if (cat.includes("education") || cat.includes("learning")) score += 30;
    else if (elig.includes("student") || elig.includes("scholarship")) score += 20;
  }
  if (occ.includes("business") || occ.includes("entrepreneur") || occ.includes("self")) {
    if (cat.includes("business") || cat.includes("entrepreneur")) score += 25;
  }
  if (user.disability_status) {
    if (elig.includes("disability") || elig.includes("divyang") || elig.includes("differently abled")) {
      score += 30;
    }
  }

  const gender = (user.gender || "").toLowerCase();
  if (gender === "female") {
    if (cat.includes("women") || cat.includes("child")) score += 25;
    else if (elig.includes("women") || elig.includes("girl") || elig.includes("widow")) score += 20;
  }

  const caste = (user.caste_category || "").toUpperCase();
  if (caste === "SC" || caste === "ST") {
    if (cat.includes("social welfare") || cat.includes("empowerment")) score += 20;
    else if (elig.includes("sc") || elig.includes("st") || elig.includes("scheduled")) score += 15;
  } else if (caste === "OBC" && (elig.includes("obc") || elig.includes("backward"))) {
    score += 15;
  } else if (caste === "EWS" && (elig.includes("ews") || elig.includes("economically weaker"))) {
    score += 15;
  }

  const loc = classifySchemeLocation(scheme, user.state, user.district);
  if (loc.tier === 0) score += 25;
  else if (loc.tier === 1) score += 18;
  else if (loc.tier === 2) score += 8;

  if (score === 0) {
    score = cat.includes("health") || cat.includes("social welfare") || cat.includes("education") ? 28 : 18;
  }
  return Math.min(score, 100);
}

/**
 * Sorts schemes so District / State-specific local schemes always come first,
 * followed by Central / Pan-India schemes, and then other states' schemes.
 */
export function sortSchemesForUser(
  list: Scheme[],
  user?: UserProfile | null
): Scheme[] {
  return [...list].sort((a, b) => {
    const locA = classifySchemeLocation(a, user?.state, user?.district);
    const locB = classifySchemeLocation(b, user?.state, user?.district);
    if (locA.tier !== locB.tier) return locA.tier - locB.tier;
    const scoreA = computeClientMatchScore(user, a);
    const scoreB = computeClientMatchScore(user, b);
    return scoreB - scoreA;
  });
}

/** Pure-JS MD5 for Gravatar email hashing (zero dependencies) */
export function md5(str: string): string {
  function cmn(q: number, a: number, b: number, x: number, s: number, t: number) {
    a = (((a + q) | 0) + ((x + t) | 0)) | 0;
    return (((a << s) | (a >>> (32 - s))) + b) | 0;
  }
  function ff(a: number, b: number, c: number, d: number, x: number, s: number, t: number) {
    return cmn((b & c) | (~b & d), a, b, x, s, t);
  }
  function gg(a: number, b: number, c: number, d: number, x: number, s: number, t: number) {
    return cmn((b & d) | (c & ~d), a, b, x, s, t);
  }
  function hh(a: number, b: number, c: number, d: number, x: number, s: number, t: number) {
    return cmn(b ^ c ^ d, a, b, x, s, t);
  }
  function ii(a: number, b: number, c: number, d: number, x: number, s: number, t: number) {
    return cmn(c ^ (b | ~d), a, b, x, s, t);
  }
  function md5cycle(x: number[], k: number[]) {
    let [a, b, c, d] = x;
    a = ff(a, b, c, d, k[0], 7, -680876936); d = ff(d, a, b, c, k[1], 12, -389564586);
    c = ff(c, d, a, b, k[2], 17, 606105819); b = ff(b, c, d, a, k[3], 22, -1044525330);
    a = ff(a, b, c, d, k[4], 7, -176418897); d = ff(d, a, b, c, k[5], 12, 1200080426);
    c = ff(c, d, a, b, k[6], 17, -1473231341); b = ff(b, c, d, a, k[7], 22, -45705983);
    a = ff(a, b, c, d, k[8], 7, 1770035416); d = ff(d, a, b, c, k[9], 12, -1958414417);
    c = ff(c, d, a, b, k[10], 17, -42063); b = ff(b, c, d, a, k[11], 22, -1990404162);
    a = ff(a, b, c, d, k[12], 7, 1804603682); d = ff(d, a, b, c, k[13], 12, -40341101);
    c = ff(c, d, a, b, k[14], 17, -1502002290); b = ff(b, c, d, a, k[15], 22, 1236535329);

    a = gg(a, b, c, d, k[1], 5, -165796510); d = gg(d, a, b, c, k[6], 9, -1069501632);
    c = gg(c, d, a, b, k[11], 14, 643717713); b = gg(b, c, d, a, k[0], 20, -373897302);
    a = gg(a, b, c, d, k[5], 5, -701558691); d = gg(d, a, b, c, k[10], 9, 38016083);
    c = gg(c, d, a, b, k[15], 14, -660478335); b = gg(b, c, d, a, k[4], 20, -405537848);
    a = gg(a, b, c, d, k[9], 5, 568446438); d = gg(d, a, b, c, k[14], 9, -1019803690);
    c = gg(c, d, a, b, k[3], 14, -187363961); b = gg(b, c, d, a, k[8], 20, 1163531501);
    a = gg(a, b, c, d, k[13], 5, -1444681467); d = gg(d, a, b, c, k[2], 9, -51403784);
    c = gg(c, d, a, b, k[7], 14, 1735328473); b = gg(b, c, d, a, k[12], 20, -1926607734);

    a = hh(a, b, c, d, k[5], 4, -378558); d = hh(d, a, b, c, k[8], 11, -2022574463);
    c = hh(c, d, a, b, k[11], 16, 1839030562); b = hh(b, c, d, a, k[14], 23, -35309556);
    a = hh(a, b, c, d, k[1], 4, -1530992060); d = hh(d, a, b, c, k[4], 11, 1272893353);
    c = hh(c, d, a, b, k[7], 16, -155497632); b = hh(b, c, d, a, k[10], 23, -1094730640);
    a = hh(a, b, c, d, k[13], 4, 681279174); d = hh(d, a, b, c, k[0], 11, -358537222);
    c = hh(c, d, a, b, k[3], 16, -722521979); b = hh(b, c, d, a, k[6], 23, 76029189);
    a = hh(a, b, c, d, k[9], 4, -640364487); d = hh(d, a, b, c, k[12], 11, -421815835);
    c = hh(c, d, a, b, k[15], 16, 530742520); b = hh(b, c, d, a, k[2], 23, -995338651);

    a = ii(a, b, c, d, k[0], 6, -198630844); d = ii(d, a, b, c, k[7], 10, 1126891415);
    c = ii(c, d, a, b, k[14], 15, -1416354905); b = ii(b, c, d, a, k[5], 21, -57434055);
    a = ii(a, b, c, d, k[12], 6, 1700485571); d = ii(d, a, b, c, k[3], 10, -1894986606);
    c = ii(c, d, a, b, k[10], 15, -1051523); b = ii(b, c, d, a, k[1], 21, -2054922799);
    a = ii(a, b, c, d, k[8], 6, 1873313359); d = ii(d, a, b, c, k[15], 10, -30611744);
    c = ii(c, d, a, b, k[6], 15, -1560198380); b = ii(b, c, d, a, k[13], 21, 1309151649);
    a = ii(a, b, c, d, k[4], 6, -145523070); d = ii(d, a, b, c, k[11], 10, -1120210379);
    c = ii(c, d, a, b, k[2], 15, 718787259); b = ii(b, c, d, a, k[9], 21, -343485551);

    x[0] = (a + x[0]) | 0; x[1] = (b + x[1]) | 0;
    x[2] = (c + x[2]) | 0; x[3] = (d + x[3]) | 0;
  }

  const bytes = new TextEncoder().encode(str);
  const n = bytes.length;
  const state = [1732584193, -271733879, -1732584194, 271733878];
  const tail = new Array(16).fill(0);
  let i = 0;
  for (; i + 64 <= n; i += 64) {
    const k = new Array(16);
    for (let j = 0; j < 16; j++) {
      k[j] =
        bytes[i + j * 4] |
        (bytes[i + j * 4 + 1] << 8) |
        (bytes[i + j * 4 + 2] << 16) |
        (bytes[i + j * 4 + 3] << 24);
    }
    md5cycle(state, k);
  }
  for (let j = 0; i < n; i++, j++) {
    tail[j >> 2] |= bytes[i] << ((j % 4) << 3);
  }
  const rem = n % 64;
  tail[rem >> 2] |= 0x80 << ((rem % 4) << 3);
  if (rem > 55) {
    md5cycle(state, tail);
    tail.fill(0);
  }
  tail[14] = n * 8;
  md5cycle(state, tail);
  const hex = "0123456789abcdef";
  return state
    .map((v) => {
      let s = "";
      for (let j = 0; j < 4; j++) {
        s += hex[(v >> (j * 8 + 4)) & 0xf] + hex[(v >> (j * 8)) & 0xf];
      }
      return s;
    })
    .join("");
}

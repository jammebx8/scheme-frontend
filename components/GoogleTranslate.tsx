"use client";

import { useEffect, useState } from "react";
import { Languages } from "lucide-react";
import { cn } from "@/lib/utils";

declare global {
  interface Window {
    google?: {
      translate?: {
        TranslateElement?: {
          new (
            options: {
              pageLanguage: string;
              includedLanguages?: string;
              layout?: number;
              autoDisplay?: boolean;
            },
            elementId: string
          ): unknown;
          InlineLayout?: { SIMPLE: number; HORIZONTAL: number };
        };
      };
    };
    googleTranslateElementInit?: () => void;
  }
}

const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "hi", label: "हिन्दी (Hindi)" },
  { code: "bn", label: "বাংলা (Bengali)" },
  { code: "te", label: "తెలుగు (Telugu)" },
  { code: "mr", label: "मराठी (Marathi)" },
  { code: "ta", label: "தமிழ் (Tamil)" },
  { code: "gu", label: "ગુજરાતી (Gujarati)" },
  { code: "kn", label: "ಕನ್ನಡ (Kannada)" },
  { code: "ml", label: "മലയാളം (Malayalam)" },
  { code: "pa", label: "ਪੰਜਾਬੀ (Punjabi)" },
  { code: "or", label: "ଓଡ଼ିଆ (Odia)" },
  { code: "as", label: "অসমীয়া (Assamese)" },
  { code: "ur", label: "اردو (Urdu)" },
];

export default function GoogleTranslate({
  variant = "light",
  className,
}: {
  variant?: "light" | "dark";
  className?: string;
}) {
  const [selectedLang, setSelectedLang] = useState("en");

  useEffect(() => {
    // Sync initial language from googtrans cookie if already translated
    const match = document.cookie.match(/(?:^|;\s*)googtrans=\/[^/]+\/([^;]+)/);
    if (match?.[1]) {
      setSelectedLang(match[1]);
    }

    window.googleTranslateElementInit = () => {
      const container = document.getElementById("google_translate_element");
      if (!container || container.childElementCount > 0) return;
      const TranslateElement = window.google?.translate?.TranslateElement;
      if (!TranslateElement) return;
      new TranslateElement(
        {
          pageLanguage: "en",
          includedLanguages: LANGUAGES.map((l) => l.code).join(","),
          autoDisplay: false,
        },
        "google_translate_element"
      );
    };

    if (!document.getElementById("google-translate-script")) {
      const script = document.createElement("script");
      script.id = "google-translate-script";
      script.src = "//translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
      script.async = true;
      document.body.appendChild(script);
    } else if (window.google?.translate?.TranslateElement) {
      window.googleTranslateElementInit();
    }
  }, []);

  const handleLanguageChange = (lang: string) => {
    setSelectedLang(lang);

    // Update Google's hidden <select class="goog-te-combo">
    const combo = document.querySelector<HTMLSelectElement>(".goog-te-combo");
    if (combo) {
      combo.value = lang;
      combo.dispatchEvent(new Event("change", { bubbles: true }));
      return;
    }

    // Fallback cookie + reload if Google widget hasn't mounted the select yet
    if (lang === "en") {
      document.cookie = "googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
      document.cookie = `googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=${window.location.hostname};`;
    } else {
      document.cookie = `googtrans=/en/${lang}; path=/;`;
    }
    window.location.reload();
  };

  return (
    <div className={cn("relative inline-flex items-center notranslate", className)} translate="no">
      {/* Hidden Google Translate mount point */}
      <div id="google_translate_element" className="sr-only" aria-hidden="true" />

      <div
        className={cn(
          "flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-semibold transition-all",
          variant === "dark"
            ? "bg-white/10 border-white/15 text-white hover:bg-white/15"
            : "bg-white border-slate-200 text-slate-700 hover:border-secondary/40 hover:shadow-sm"
        )}
      >
        <Languages
          size={14}
          className={variant === "dark" ? "text-emerald-300 shrink-0" : "text-secondary shrink-0"}
        />
        <select
          aria-label="Translate website language"
          value={selectedLang}
          onChange={(e) => handleLanguageChange(e.target.value)}
          className={cn(
            "bg-transparent text-xs font-semibold focus:outline-none cursor-pointer pr-1 max-w-[115px] truncate",
            variant === "dark" ? "text-white [&>option]:text-slate-900" : "text-slate-700"
          )}
        >
          {LANGUAGES.map((l) => (
            <option key={l.code} value={l.code}>
              {l.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

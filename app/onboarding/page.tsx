"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import Image from "next/image";
import PersonalDetails from "./steps/PersonalDetails";
import GoogleTranslate from "@/components/GoogleTranslate";
import UserAvatar from "@/components/UserAvatar";
import { Sparkles } from "lucide-react";

export default function OnboardingPage() {
  const { user, loading, refreshUser } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) router.push("/login");
  }, [user, loading, router]);

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface">
        <div className="animate-spin w-7 h-7 border-2 border-secondary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface flex flex-col">
      {/* ── top bar ── */}
      <div className="tricolor-bar h-[3px] w-full" />
      <header className="bg-surface-container-lowest border-b border-outline-variant/30 shadow-[0_1px_8px_rgba(0,0,0,0.06)]">
        <div className="max-w-3xl mx-auto px-5 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 notranslate" translate="no">
            <Image
              src="/Agent Image - Design a modern_ professional logo for a digital government services portal that unifi.png"
              alt="Scheme Sarthi"
              width={150}
              height={40}
              className="h-10 w-auto object-contain"
            />
          </div>
          <div className="flex items-center gap-3">
            <GoogleTranslate />
            <UserAvatar user={user} size="sm" />
          </div>
        </div>
      </header>

      {/* ── content ── */}
      <div className="flex-1 flex items-start justify-center px-4 py-8">
        <div className="w-full max-w-2xl bg-surface-container-lowest rounded-2xl border border-outline-variant/40 shadow-card overflow-hidden">
          {/* hero strip matching dashboard */}
          <div className="bg-gradient-to-br from-slate-950 via-[#001428] to-emerald-950 px-7 py-6 text-white">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-400/15 border border-emerald-400/30 text-emerald-300 text-[11px] font-semibold uppercase tracking-wider mb-3">
              <Sparkles size={11} />
              Quick Profile Setup
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-white">
              Personalize Your Scheme Feed
            </h1>
            <p className="text-[13px] text-white/65 mt-1">
              Share your basic details and location so we can show State, District, and Central
              schemes tailored for you — no document uploads required.
            </p>
          </div>

          <div className="p-7">
            <PersonalDetails
              user={user}
              onComplete={async () => {
                await refreshUser();
                router.push("/dashboard");
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

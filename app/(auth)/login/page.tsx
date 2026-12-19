"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAuth } from "@/lib/auth-context";
import GoogleTranslate from "@/components/GoogleTranslate";
import toast from "react-hot-toast";
import Image from "next/image";
import {
  Eye,
  EyeOff,
  ArrowRight,
  CheckCircle2,
  Search,
  Sparkles,
  Bookmark,
  MapPin,
  ShieldCheck,
} from "lucide-react";

const schema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(6, "At least 6 characters"),
});
type F = z.infer<typeof schema>;

const FEATURES = [
  {
    icon: MapPin,
    title: "Local, State & Central Discovery",
    desc: "Automatically prioritizes schemes available in your district and state alongside pan-India Central programs.",
  },
  {
    icon: Sparkles,
    title: "Meet Disha — AI Scheme Explainer",
    desc: "Ask questions in plain language on any scheme page. Disha explains benefits, eligibility, and documents clearly.",
  },
  {
    icon: Bookmark,
    title: "Bookmark & Track Readiness",
    desc: "Save relevant schemes, prepare required document checklists, and access the portal in 12+ Indian languages.",
  },
];

const STATS = [
  { value: "1000+", label: "Schemes Indexed" },
  { value: "28+8", label: "States & UTs" },
  { value: "13", label: "Languages" },
];

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<F>({ resolver: zodResolver(schema) });

  const onSubmit = async (data: F) => {
    setLoading(true);
    try {
      await login(data.email, data.password);
      toast.success("Welcome back!");
      router.push("/dashboard");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-surface">
      {/* ── LEFT: brand / hero panel matching Dashboard aesthetic ───── */}
      <div className="hidden lg:flex lg:w-[49%] xl:w-[47%] relative flex-col bg-gradient-to-br from-slate-950 via-[#001428] to-emerald-950 overflow-hidden">
        {/* dot grid */}
        <div
          className="absolute inset-0 opacity-[0.18] pointer-events-none"
          style={{
            backgroundImage: "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.45) 1px, transparent 0)",
            backgroundSize: "24px 24px",
          }}
        />
        {/* glow blobs */}
        <div className="absolute -right-24 -top-24 w-96 h-96 rounded-full bg-emerald-400/15 blur-3xl pointer-events-none" />
        <div className="absolute -left-20 bottom-12 w-80 h-80 rounded-full bg-secondary/20 blur-3xl pointer-events-none" />
        {/* tricolor top stripe */}
        <div className="tricolor-bar absolute top-0 left-0 right-0 h-[3px]" />

        <div className="relative flex flex-col justify-between h-full p-10 xl:p-14 text-white">
          {/* Scheme Sarthi Logo */}
          <div className="flex items-center justify-between gap-4">
            <div className="inline-flex items-center bg-white/95 backdrop-blur-md rounded-2xl px-4 py-2.5 shadow-lg border border-white/20 notranslate" translate="no">
              <Image
                src="/Agent Image - Design a modern_ professional logo for a digital government services portal that unifi.png"
                alt="Scheme Sarthi"
                width={190}
                height={52}
                className="h-11 w-auto object-contain"
                priority
              />
            </div>
            <GoogleTranslate variant="dark" />
          </div>

          {/* headline + feature cards */}
          <div className="my-auto py-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-400/15 border border-emerald-400/30 text-emerald-300 text-[11px] font-semibold uppercase tracking-wider mb-5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              India&apos;s AI-First Scheme Portal
            </div>

            <h1 className="font-display text-3xl xl:text-[2.65rem] font-extrabold leading-[1.15] mb-4 tracking-tight">
              Every Government<br />
              Scheme You Deserve,<br />
              <span className="text-emerald-300">Personalized for You</span>
            </h1>

            <p className="text-white/65 text-[14.5px] leading-relaxed max-w-md mb-8">
              Discover Central, State, and local district schemes tailored to your profile —
              explained simply by <strong className="text-emerald-300 font-semibold">Disha</strong> in your preferred language.
            </p>

            {/* Glass feature cards */}
            <div className="space-y-3.5">
              {FEATURES.map(({ icon: Icon, title, desc }) => (
                <div
                  key={title}
                  className="flex items-start gap-4 p-4 rounded-2xl bg-white/[0.06] border border-white/10 backdrop-blur-sm hover:bg-white/[0.09] transition"
                >
                  <div className="w-10 h-10 rounded-xl bg-emerald-400/15 border border-emerald-400/25 flex items-center justify-center shrink-0">
                    <Icon size={18} className="text-emerald-300" strokeWidth={1.9} />
                  </div>
                  <div>
                    <p className="font-semibold text-[13.5px] text-white mb-0.5">{title}</p>
                    <p className="text-white/55 text-[12px] leading-relaxed">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* stats row */}
          <div className="flex items-center justify-between pt-6 border-t border-white/10">
            <div className="flex items-center gap-8">
              {STATS.map(({ value, label }) => (
                <div key={label}>
                  <p className="font-display text-2xl font-bold text-white leading-none">{value}</p>
                  <p className="text-white/45 text-[11px] mt-1 uppercase tracking-wide">{label}</p>
                </div>
              ))}
            </div>
            <div className="hidden xl:flex items-center gap-1.5 text-xs text-emerald-300/90 font-medium">
              <Search size={13} />
              Smart Semantic Search
            </div>
          </div>
        </div>
      </div>

      {/* ── RIGHT: aesthetic login card ──────────────────────────────── */}
      <div className="flex-1 flex flex-col justify-center items-center bg-surface px-5 py-8 sm:px-8 relative overflow-hidden">
        {/* subtle background decoration matching dashboard surface */}
        <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-secondary/10 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-primary/5 blur-3xl pointer-events-none" />

        {/* Mobile top bar */}
        <div className="lg:hidden w-full max-w-[430px] mb-6">
          <div className="tricolor-bar w-full h-[3px] mb-5 rounded-full" />
          <div className="flex items-center justify-between gap-3">
            <Image
              src="/Agent Image - Design a modern_ professional logo for a digital government services portal that unifi.png"
              alt="Scheme Sarthi"
              width={170}
              height={46}
              className="h-11 w-auto object-contain"
              priority
            />
            <GoogleTranslate />
          </div>
        </div>

        <div className="relative w-full max-w-[430px] bg-surface-container-lowest rounded-3xl border border-outline-variant/40 shadow-xl p-7 sm:p-9">
          {/* Logo badge inside form card */}
          <div className="flex items-center justify-between mb-6 pb-5 border-b border-surface-container">
            <div className="flex items-center gap-2.5 notranslate" translate="no">
              <Image
                src="/Agent Image - Design a modern_ professional logo for a digital government services portal that unifi.png"
                alt="Scheme Sarthi"
                width={155}
                height={42}
                className="h-10 w-auto object-contain"
                priority
              />
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-secondary/10 text-secondary text-[11px] font-semibold">
              <ShieldCheck size={12} /> Citizen Portal
            </span>
          </div>

          <h2 className="font-display text-2xl font-bold text-on-surface mb-1 tracking-tight">
            Welcome back
          </h2>
          <p className="text-on-surface-variant text-sm mb-7">
            New to Scheme Sarthi?{" "}
            <Link href="/signup" className="text-secondary font-semibold hover:underline">
              Create a free account
            </Link>
          </p>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="block text-[11.5px] font-semibold text-on-surface-variant mb-1.5 uppercase tracking-wide">
                Email address
              </label>
              <input
                {...register("email")}
                type="email"
                autoComplete="email"
                placeholder="you@gmail.com"
                className="form-input"
              />
              {errors.email && (
                <p className="mt-1 text-[11px] text-error">{errors.email.message}</p>
              )}
            </div>

            <div>
              <label className="block text-[11.5px] font-semibold text-on-surface-variant mb-1.5 uppercase tracking-wide">
                Password
              </label>
              <div className="relative">
                <input
                  {...register("password")}
                  type={showPw ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className="form-input pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-outline hover:text-on-surface transition"
                  aria-label={showPw ? "Hide password" : "Show password"}
                >
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-[11px] text-error">{errors.password.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-[#001428] via-[#062d38] to-secondary hover:opacity-95 text-white font-semibold py-3.5 rounded-xl transition-all text-sm shadow-md disabled:opacity-50 disabled:cursor-not-allowed mt-2"
            >
              {loading ? (
                <span className="animate-spin border-2 border-white border-t-transparent rounded-full w-4 h-4" />
              ) : (
                <>
                  <span>Sign In to Dashboard</span>
                  <ArrowRight size={15} />
                </>
              )}
            </button>
          </form>

          {/* trust signals */}
          <div className="mt-7 pt-5 border-t border-surface-container space-y-2.5">
            <div className="flex items-center gap-2 text-[12px] text-on-surface-variant">
              <CheckCircle2 size={14} className="text-secondary shrink-0" />
              Personalized to your State, District &amp; Profile
            </div>
            <div className="flex items-center gap-2 text-[12px] text-on-surface-variant">
              <CheckCircle2 size={14} className="text-secondary shrink-0" />
              AI Scheme Explainer (Disha) + 13 Indian Languages
            </div>
            <div className="flex items-center gap-2 text-[12px] text-on-surface-variant">
              <CheckCircle2 size={14} className="text-secondary shrink-0" />
              100% Free to use · Encrypted &amp; Citizen-first
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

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
import { Eye, EyeOff, ArrowRight, CheckCircle2, ShieldCheck } from "lucide-react";

const schema = z
  .object({
    full_name: z.string().min(2, "Enter your full name"),
    email: z.string().email("Enter a valid email"),
    phone: z.string().optional(),
    password: z.string().min(8, "At least 8 characters"),
    confirm_password: z.string(),
  })
  .refine((d) => d.password === d.confirm_password, {
    message: "Passwords don't match",
    path: ["confirm_password"],
  });
type F = z.infer<typeof schema>;

const STEPS = [
  {
    num: "01",
    title: "Create your account",
    desc: "Sign up with your email in under a minute.",
  },
  {
    num: "02",
    title: "Complete your profile",
    desc: "Share your state, district, age, income, and category — no document upload required.",
  },
  {
    num: "03",
    title: "Discover, bookmark & ask Disha",
    desc: "Get state & district schemes first, bookmark favorites, and ask Disha AI anything.",
  },
];

export default function SignupPage() {
  const { signup } = useAuth();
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
      await signup({
        email: data.email,
        password: data.password,
        full_name: data.full_name,
        phone: data.phone,
      });
      toast.success("Account created!");
      router.push("/onboarding");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Signup failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-surface">
      {/* ── LEFT: brand / how it works matching Dashboard ─────────── */}
      <div className="hidden lg:flex lg:w-[48%] xl:w-[46%] relative flex-col bg-gradient-to-br from-slate-950 via-[#001428] to-emerald-950 overflow-hidden">
        <div
          className="absolute inset-0 opacity-[0.18] pointer-events-none"
          style={{
            backgroundImage: "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.45) 1px, transparent 0)",
            backgroundSize: "24px 24px",
          }}
        />
        <div className="absolute -right-24 top-10 w-80 h-80 rounded-full bg-emerald-400/15 blur-3xl pointer-events-none" />
        <div className="absolute left-0 bottom-0 w-72 h-72 rounded-full bg-secondary/20 blur-3xl pointer-events-none" />
        <div className="tricolor-bar absolute top-0 left-0 right-0 h-[3px]" />

        <div className="relative flex flex-col justify-between h-full p-10 xl:p-14 text-white">
          {/* Logo */}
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

          <div>
            <h1 className="font-display text-3xl xl:text-[2.5rem] font-extrabold leading-tight mb-3 tracking-tight">
              Start your journey<br />
              <span className="text-emerald-300">in 3 simple steps</span>
            </h1>
            <p className="text-white/60 text-[14px] mb-8 leading-relaxed max-w-sm">
              Thousands of citizens are discovering Central, State, and District benefits they never
              knew existed. Join them — completely free.
            </p>

            <div className="space-y-4">
              {STEPS.map(({ num, title, desc }) => (
                <div
                  key={num}
                  className="flex items-start gap-4 p-4 rounded-2xl bg-white/[0.06] border border-white/10 backdrop-blur-sm"
                >
                  <div className="w-9 h-9 rounded-full bg-emerald-400/20 border border-emerald-400/35 flex items-center justify-center shrink-0">
                    <span className="text-emerald-300 text-[11px] font-bold">{num}</span>
                  </div>
                  <div>
                    <p className="font-semibold text-[13.5px] mb-0.5">{title}</p>
                    <p className="text-white/55 text-[12px] leading-relaxed">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
            <p className="text-white/85 text-[13px] font-semibold mb-1">
              100% Free · No Document Upload Required · Available in 13 Languages
            </p>
            <p className="text-white/50 text-[12px] leading-relaxed">
              Scheme Sarthi helps every Indian citizen discover Central, State, and local schemes
              with instant eligibility insights and Disha AI explanations.
            </p>
          </div>
        </div>
      </div>

      {/* ── RIGHT: signup form ──────────────────────────────────── */}
      <div className="flex-1 flex flex-col items-center justify-center bg-surface px-5 py-8 sm:px-8 overflow-y-auto">
        <div className="lg:hidden w-full max-w-[440px] mb-6">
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

        <div className="w-full max-w-[440px] bg-surface-container-lowest rounded-3xl border border-outline-variant/40 shadow-xl p-7 sm:p-8">
          <div className="flex items-center justify-between mb-5 pb-4 border-b border-surface-container">
            <Image
              src="/Agent Image - Design a modern_ professional logo for a digital government services portal that unifi.png"
              alt="Scheme Sarthi"
              width={145}
              height={38}
              className="h-9 w-auto object-contain"
              priority
            />
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-secondary/10 text-secondary text-[11px] font-semibold">
              <ShieldCheck size={12} /> Free Signup
            </span>
          </div>

          <h2 className="font-display text-2xl font-bold text-on-surface mb-1 tracking-tight">
            Create your account
          </h2>
          <p className="text-on-surface-variant text-sm mb-6">
            Already have one?{" "}
            <Link href="/login" className="text-secondary font-semibold hover:underline">
              Sign in
            </Link>
          </p>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="block text-[11.5px] font-semibold text-on-surface-variant mb-1.5 uppercase tracking-wide">
                Full Name
              </label>
              <input
                {...register("full_name")}
                placeholder="Your full name"
                className="form-input"
              />
              {errors.full_name && (
                <p className="mt-1 text-[11px] text-error">{errors.full_name.message}</p>
              )}
            </div>

            <div>
              <label className="block text-[11.5px] font-semibold text-on-surface-variant mb-1.5 uppercase tracking-wide">
                Email Address
              </label>
              <input
                {...register("email")}
                type="email"
                placeholder="you@gmail.com"
                className="form-input"
              />
              {errors.email && (
                <p className="mt-1 text-[11px] text-error">{errors.email.message}</p>
              )}
            </div>

            <div>
              <label className="block text-[11.5px] font-semibold text-on-surface-variant mb-1.5 uppercase tracking-wide">
                Mobile{" "}
                <span className="text-outline font-normal normal-case">(optional)</span>
              </label>
              <input
                {...register("phone")}
                type="tel"
                placeholder="+91 98765 43210"
                className="form-input"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11.5px] font-semibold text-on-surface-variant mb-1.5 uppercase tracking-wide">
                  Password
                </label>
                <div className="relative">
                  <input
                    {...register("password")}
                    type={showPw ? "text" : "password"}
                    placeholder="Min 8 chars"
                    className="form-input pr-9"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw(!showPw)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-outline hover:text-on-surface transition"
                    aria-label={showPw ? "Hide password" : "Show password"}
                  >
                    {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
                {errors.password && (
                  <p className="mt-1 text-[11px] text-error">{errors.password.message}</p>
                )}
              </div>
              <div>
                <label className="block text-[11.5px] font-semibold text-on-surface-variant mb-1.5 uppercase tracking-wide">
                  Confirm
                </label>
                <input
                  {...register("confirm_password")}
                  type="password"
                  placeholder="Repeat"
                  className="form-input"
                />
                {errors.confirm_password && (
                  <p className="mt-1 text-[11px] text-error">{errors.confirm_password.message}</p>
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-[#001428] via-[#062d38] to-secondary hover:opacity-95 text-white font-semibold py-3.5 rounded-xl transition-all text-sm mt-1 shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <span className="animate-spin border-2 border-white border-t-transparent rounded-full w-4 h-4" />
              ) : (
                <>
                  <span>Create Account</span>
                  <ArrowRight size={15} />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-surface-container space-y-2">
            <div className="flex items-center gap-2 text-[12px] text-on-surface-variant">
              <CheckCircle2 size={13} className="text-secondary shrink-0" />
              Covers 1000+ Central, State &amp; District schemes
            </div>
            <div className="flex items-center gap-2 text-[12px] text-on-surface-variant">
              <CheckCircle2 size={13} className="text-secondary shrink-0" />
              AI-powered eligibility matching — no document upload needed
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

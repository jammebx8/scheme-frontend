"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { useBookmarks } from "@/lib/bookmarks";
import { invalidateSchemeCatalog } from "@/lib/scheme-cache";
import GoogleTranslate from "@/components/GoogleTranslate";
import UserAvatar from "@/components/UserAvatar";
import { cn } from "@/lib/utils";
import Image from "next/image";
import {
  LayoutDashboard,
  Search,
  Bookmark,
  LogOut,
  User,
  ChevronDown,
  Menu,
  X,
  RefreshCw,
} from "lucide-react";
import { useState, useEffect } from "react";
import toast from "react-hot-toast";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/schemes", label: "Schemes", icon: Search },
  { href: "/bookmarks", label: "Bookmarks", icon: Bookmark },
];

export default function Navbar() {
  const { user, logout, refreshUser } = useAuth();
  const { bookmarks } = useBookmarks();
  const pathname = usePathname();
  const router = useRouter();

  const [dropdown, setDropdown] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    setLoading(true);
    setProgress(25);

    const t1 = setTimeout(() => setProgress(70), 120);
    const t2 = setTimeout(() => setProgress(100), 320);
    const t3 = setTimeout(() => {
      setLoading(false);
      setProgress(0);
    }, 650);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [pathname]);

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    invalidateSchemeCatalog();
    await refreshUser();
    router.refresh();
    toast.success("Feed refreshed");
    setTimeout(() => setRefreshing(false), 500);
  };

  return (
    <>
      {/* Progress Bar */}
      <div
        className={cn(
          "fixed top-0 left-0 z-[70] h-[3px] bg-secondary transition-all duration-300",
          loading ? "opacity-100" : "opacity-0"
        )}
        style={{ width: `${progress}%` }}
      />

      {/* Navbar */}
      <header className="fixed top-0 inset-x-0 z-50 border-b border-outline-variant/30 bg-white/95 backdrop-blur-xl shadow-[0_4px_30px_rgba(0,20,40,0.06)]">
        <div className="tricolor-bar h-[2px] w-full" />
        <div className="w-full max-w-7xl mx-auto h-[74px] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">

          {/* Logo */}
          <Link
            href="/dashboard"
            className="flex items-center shrink-0 group notranslate"
            translate="no"
          >
            <div className="group-hover:scale-[1.03] transition-transform duration-200">
              <Image
                src="/Agent Image - Design a modern_ professional logo for a digital government services portal that unifi.png"
                alt="Scheme Sarthi"
                width={190}
                height={52}
                className="h-12 w-auto object-contain"
                priority
              />
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center bg-surface-container-low border border-outline-variant/30 rounded-2xl p-1 gap-1">
            {NAV.map(({ href, label, icon: Icon }) => {
              const active =
                pathname === href ||
                (href !== "/dashboard" && pathname.startsWith(href));

              return (
                <Link
                  key={href}
                  href={href}
                  className={cn(
                    "flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-200",
                    active
                      ? "bg-primary text-white shadow-sm"
                      : "text-on-surface-variant hover:text-on-surface hover:bg-white/80"
                  )}
                >
                  <Icon size={15} strokeWidth={2} />
                  <span>{label}</span>
                  {href === "/bookmarks" && bookmarks.length > 0 && (
                    <span
                      className={cn(
                        "ml-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none",
                        active
                          ? "bg-emerald-400 text-[#001428]"
                          : "bg-secondary/15 text-secondary"
                      )}
                    >
                      {bookmarks.length}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right Section */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            {/* Google Translate Language Selector */}
            <GoogleTranslate className="hidden sm:inline-flex" />

            {/* Refresh button */}
            <button
              onClick={handleRefresh}
              title="Refresh recommendations & schemes"
              className="hidden lg:flex h-10 w-10 items-center justify-center rounded-xl border border-outline-variant/50 bg-white hover:bg-surface-container-low hover:border-secondary/40 transition"
            >
              <RefreshCw
                size={15}
                className={cn("text-on-surface-variant", refreshing && "animate-spin text-secondary")}
              />
            </button>

            {/* Profile */}
            <div className="relative hidden sm:block">
              <button
                onClick={() => setDropdown(!dropdown)}
                className="flex items-center gap-2.5 rounded-2xl border border-outline-variant/50 bg-white px-2.5 py-1.5 hover:border-secondary/40 hover:shadow-md transition-all"
              >
                <UserAvatar user={user} size="sm" />

                <div className="hidden lg:block text-left">
                  <p className="text-sm font-semibold text-on-surface leading-none">
                    {user?.full_name?.split(" ")[0] || "User"}
                  </p>
                  <p className="text-[11px] text-secondary font-medium mt-0.5 truncate max-w-[110px]">
                    {user?.state || "Citizen"}
                  </p>
                </div>

                <ChevronDown size={14} className="text-outline" />
              </button>

              {dropdown && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setDropdown(false)}
                  />

                  <div className="absolute right-0 mt-3 w-72 rounded-2xl border border-outline-variant/40 bg-white shadow-2xl overflow-hidden z-20">
                    <div className="px-5 py-4 bg-gradient-to-br from-slate-950 via-[#001428] to-emerald-950 text-white flex items-center gap-3">
                      <UserAvatar user={user} size="md" className="border-emerald-400/50" />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-white truncate">
                          {user?.full_name || "Citizen"}
                        </p>
                        <p className="text-xs text-white/70 truncate">
                          {user?.email}
                        </p>
                        {user?.state && (
                          <p className="text-[11px] text-emerald-300 mt-0.5 truncate">
                            {[user.district, user.state].filter(Boolean).join(", ")}
                          </p>
                        )}
                      </div>
                    </div>

                    <Link
                      href="/onboarding"
                      onClick={() => setDropdown(false)}
                      className="flex items-center gap-3 px-5 py-3.5 text-sm text-on-surface hover:bg-surface-container-low transition"
                    >
                      <User size={16} className="text-secondary" />
                      Edit Profile &amp; Location
                    </Link>

                    <Link
                      href="/bookmarks"
                      onClick={() => setDropdown(false)}
                      className="flex items-center justify-between px-5 py-3 text-sm text-on-surface hover:bg-surface-container-low transition border-t border-surface-container"
                    >
                      <span className="flex items-center gap-3">
                        <Bookmark size={16} className="text-secondary" />
                        Saved Bookmarks
                      </span>
                      <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-secondary/10 text-secondary">
                        {bookmarks.length}
                      </span>
                    </Link>

                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center gap-3 px-5 py-3.5 text-sm text-error hover:bg-error-container/30 transition border-t border-surface-container"
                    >
                      <LogOut size={16} />
                      Sign Out
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* Mobile Menu */}
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="md:hidden h-10 w-10 flex items-center justify-center rounded-xl border border-outline-variant/50 text-on-surface"
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="md:hidden border-t border-outline-variant/30 bg-white px-4 py-3 space-y-1">
            <div className="flex items-center justify-between pb-3 mb-2 border-b border-surface-container">
              <div className="flex items-center gap-2.5 min-w-0">
                <UserAvatar user={user} size="sm" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-on-surface truncate">
                    {user?.full_name || "Citizen"}
                  </p>
                  <p className="text-xs text-on-surface-variant truncate">{user?.email}</p>
                </div>
              </div>
              <GoogleTranslate />
            </div>

            {NAV.map(({ href, label, icon: Icon }) => {
              const active = pathname.startsWith(href);

              return (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "flex items-center justify-between px-4 py-3 rounded-xl text-sm font-semibold",
                    active
                      ? "bg-primary text-white"
                      : "text-on-surface-variant hover:bg-surface-container-low"
                  )}
                >
                  <span className="flex items-center gap-3">
                    <Icon size={17} />
                    {label}
                  </span>
                  {href === "/bookmarks" && bookmarks.length > 0 && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-400 text-[#001428] font-bold">
                      {bookmarks.length}
                    </span>
                  )}
                </Link>
              );
            })}

            <Link
              href="/onboarding"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-on-surface-variant hover:bg-surface-container-low"
            >
              <User size={17} />
              Edit Profile
            </Link>

            <div className="border-t border-surface-container pt-2 mt-2">
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 text-error px-4 py-2.5 text-sm font-semibold"
              >
                <LogOut size={17} />
                Sign Out
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Spacer */}
      <div className="h-[76px]" />
    </>
  );
}

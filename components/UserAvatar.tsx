"use client";

import { useEffect, useMemo, useState } from "react";
import { UserProfile } from "@/lib/api";
import { cn, md5 } from "@/lib/utils";

interface Props {
  user?: UserProfile | null;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export default function UserAvatar({ user, size = "md", className }: Props) {
  const email = (user?.email || "").trim().toLowerCase();

  // Build prioritized candidate list for Gmail / Google / Gravatar profile pictures
  const candidates = useMemo(() => {
    const list: string[] = [];
    if (user?.avatar_url) {
      list.push(user.avatar_url);
    }
    if (typeof window !== "undefined" && user?.id) {
      const localAvatar = localStorage.getItem(`sarthi_avatar_${user.id}`);
      if (localAvatar) list.push(localAvatar);
    }
    if (email) {
      // 1. Gravatar (works for Gmail addresses linked to Google/Gravatar)
      const hash = md5(email);
      list.push(`https://www.gravatar.com/avatar/${hash}?s=160&d=404`);
      // 2. Unavatar Google/Gmail lookup
      list.push(`https://unavatar.io/google/${encodeURIComponent(email)}?fallback=false`);
      list.push(`https://unavatar.io/${encodeURIComponent(email)}?fallback=false`);
    }
    return Array.from(new Set(list));
  }, [email, user?.avatar_url, user?.id]);

  const [idx, setIdx] = useState(0);

  useEffect(() => {
    setIdx(0);
  }, [candidates]);

  const sizeClasses = {
    sm: "h-8 w-8 text-xs",
    md: "h-10 w-10 text-sm",
    lg: "h-14 w-14 text-lg",
  }[size];

  const initial =
    user?.full_name?.[0]?.toUpperCase() ||
    user?.email?.[0]?.toUpperCase() ||
    "U";

  const src = idx < candidates.length ? candidates[idx] : null;

  if (!src) {
    return (
      <div
        className={cn(
          "rounded-full bg-gradient-to-br from-[#001428] via-[#004d46] to-emerald-600 flex items-center justify-center text-white font-bold shadow-sm shrink-0 select-none",
          sizeClasses,
          className
        )}
      >
        {initial}
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={user?.full_name || "Profile picture"}
      referrerPolicy="no-referrer"
      onError={() => setIdx((i) => i + 1)}
      className={cn(
        "rounded-full object-cover border border-emerald-500/25 shadow-sm shrink-0 bg-surface-container",
        sizeClasses,
        className
      )}
    />
  );
}

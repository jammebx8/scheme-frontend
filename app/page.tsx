"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";

export default function HomePage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      if (user) {
        router.replace(user.profile_complete ? "/dashboard" : "/onboarding");
      } else {
        router.replace("/login");
      }
    }
  }, [user, loading, router]);

  return null;
}

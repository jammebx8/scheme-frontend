"use client";

import { useEffect, useState, useCallback } from "react";
import { Scheme, bookmarksApi } from "./api";
import { useAuth } from "./auth-context";

export type BookmarkStatus = "saved" | "preparing" | "ready";

export interface BookmarkedScheme {
  scheme: Scheme;
  savedAt: string;
  status: BookmarkStatus;
  notes?: string;
  checkedDocs?: string[];
}

const CHANGE_EVENT = "sarthi_bookmarks_changed";
const RECENT_KEY_PREFIX = "sarthi_recent_";

function storageKey(userId?: string | null) {
  return `sarthi_bookmarks_${userId || "guest"}`;
}

export function readBookmarksFromStorage(userId?: string | null): BookmarkedScheme[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(storageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeBookmarksToStorage(userId: string | null | undefined, items: BookmarkedScheme[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify(items));
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
  } catch {}
}

export function useBookmarks() {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [bookmarks, setBookmarks] = useState<BookmarkedScheme[]>([]);
  const [loaded, setLoaded] = useState(false);

  const syncFromStorage = useCallback(() => {
    setBookmarks(readBookmarksFromStorage(userId));
    setLoaded(true);
  }, [userId]);

  useEffect(() => {
    syncFromStorage();
    const handler = () => syncFromStorage();
    window.addEventListener(CHANGE_EVENT, handler);
    window.addEventListener("storage", handler);
    return () => {
      window.removeEventListener(CHANGE_EVENT, handler);
      window.removeEventListener("storage", handler);
    };
  }, [syncFromStorage]);

  // Background best-effort sync with backend bookmarks endpoint (if deployed)
  useEffect(() => {
    if (!userId) return;
    let active = true;
    bookmarksApi
      .list()
      .then((res) => {
        if (!active || !res?.bookmarks?.length) return;
        const local = readBookmarksFromStorage(userId);
        const localMap = new Map(local.map((b) => [b.scheme.id, b]));
        let changed = false;
        for (const item of res.bookmarks) {
          if (item.government_schemes && !localMap.has(item.scheme_id)) {
            localMap.set(item.scheme_id, {
              scheme: item.government_schemes,
              savedAt: new Date().toISOString(),
              status: (item.status as BookmarkStatus) || "saved",
              notes: item.notes,
            });
            changed = true;
          }
        }
        if (changed) {
          writeBookmarksToStorage(userId, Array.from(localMap.values()));
        }
      })
      .catch(() => {
        // Backend endpoint optional if not yet deployed — localStorage remains authoritative
      });
    return () => {
      active = false;
    };
  }, [userId]);

  const isBookmarked = useCallback(
    (schemeId: string) => bookmarks.some((b) => b.scheme.id === schemeId),
    [bookmarks]
  );

  const getBookmark = useCallback(
    (schemeId: string) => bookmarks.find((b) => b.scheme.id === schemeId),
    [bookmarks]
  );

  const toggleBookmark = useCallback(
    (scheme: Scheme): boolean => {
      const current = readBookmarksFromStorage(userId);
      const exists = current.some((b) => b.scheme.id === scheme.id);
      let next: BookmarkedScheme[];
      if (exists) {
        next = current.filter((b) => b.scheme.id !== scheme.id);
        bookmarksApi.remove(scheme.id).catch(() => {});
      } else {
        const entry: BookmarkedScheme = {
          scheme,
          savedAt: new Date().toISOString(),
          status: "saved",
          notes: "",
          checkedDocs: [],
        };
        next = [entry, ...current];
        bookmarksApi.add(scheme.id, { status: "saved" }).catch(() => {});
      }
      writeBookmarksToStorage(userId, next);
      return !exists;
    },
    [userId]
  );

  const updateBookmark = useCallback(
    (schemeId: string, patch: Partial<Pick<BookmarkedScheme, "status" | "notes" | "checkedDocs">>) => {
      const current = readBookmarksFromStorage(userId);
      const next = current.map((b) => (b.scheme.id === schemeId ? { ...b, ...patch } : b));
      writeBookmarksToStorage(userId, next);
      if (patch.status !== undefined || patch.notes !== undefined) {
        bookmarksApi.add(schemeId, { status: patch.status, notes: patch.notes }).catch(() => {});
      }
    },
    [userId]
  );

  const removeBookmark = useCallback(
    (schemeId: string) => {
      const current = readBookmarksFromStorage(userId);
      const next = current.filter((b) => b.scheme.id !== schemeId);
      writeBookmarksToStorage(userId, next);
      bookmarksApi.remove(schemeId).catch(() => {});
    },
    [userId]
  );

  return {
    bookmarks,
    loaded,
    isBookmarked,
    getBookmark,
    toggleBookmark,
    updateBookmark,
    removeBookmark,
  };
}

// ─── Recently Viewed Tracker ───────────────────────────────
export function recordRecentlyViewed(userId: string | undefined | null, scheme: Scheme) {
  if (typeof window === "undefined") return;
  try {
    const key = `${RECENT_KEY_PREFIX}${userId || "guest"}`;
    const raw = localStorage.getItem(key);
    const list: Scheme[] = raw ? JSON.parse(raw) : [];
    const filtered = list.filter((s) => s.id !== scheme.id);
    const next = [scheme, ...filtered].slice(0, 8);
    localStorage.setItem(key, JSON.stringify(next));
  } catch {}
}

export function getRecentlyViewed(userId: string | undefined | null): Scheme[] {
  if (typeof window === "undefined") return [];
  try {
    const key = `${RECENT_KEY_PREFIX}${userId || "guest"}`;
    const raw = localStorage.getItem(key);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

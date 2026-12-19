import { schemes as schemesApi, Scheme } from "./api";

const STORAGE_KEY = "sarthi_scheme_catalog_v1";
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

let memCatalog: Scheme[] | null = null;
let memLoadedAt = 0;
let inflightPromise: Promise<Scheme[]> | null = null;

function readSessionCache(): Scheme[] | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { ts: number; schemes: Scheme[] };
    if (Date.now() - parsed.ts < CACHE_TTL_MS && Array.isArray(parsed.schemes) && parsed.schemes.length > 0) {
      return parsed.schemes;
    }
  } catch {
    // ignore storage quota/parse errors
  }
  return null;
}

function writeSessionCache(list: Scheme[]) {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ ts: Date.now(), schemes: list }));
  } catch {
    // ignore storage quota errors
  }
}

export function getCachedCatalogSync(): Scheme[] | null {
  if (memCatalog && Date.now() - memLoadedAt < CACHE_TTL_MS) {
    return memCatalog;
  }
  const sess = readSessionCache();
  if (sess) {
    memCatalog = sess;
    memLoadedAt = Date.now();
    return sess;
  }
  return null;
}

/**
 * Loads the scheme catalog rapidly:
 * - Returns cached list immediately if warm.
 * - Otherwise fetches page 1 right away (triggers onProgress so UI renders immediately),
 *   then fetches remaining pages in parallel batches of 5 instead of 20 slow serial requests.
 */
export async function loadSchemeCatalogFast(
  onProgress?: (partial: Scheme[]) => void
): Promise<Scheme[]> {
  const cached = getCachedCatalogSync();
  if (cached) {
    onProgress?.(cached);
    return cached;
  }

  if (inflightPromise) {
    const res = await inflightPromise;
    onProgress?.(res);
    return res;
  }

  inflightPromise = (async () => {
    const PAGE_SIZE = 50;
    const first = await schemesApi.list({ page: 1, page_size: PAGE_SIZE });
    const actualPageSize = first.page_size || PAGE_SIZE;
    const map = new Map<string, Scheme>();
    for (const s of first.schemes) map.set(s.id, s);

    const initial = Array.from(map.values());
    onProgress?.(initial);

    if (first.schemes.length >= actualPageSize) {
      // Fetch pages 2..25 in parallel waves of 5
      let nextPage = 2;
      const MAX_PAGES = 30;
      while (nextPage <= MAX_PAGES) {
        const batchPages: number[] = [];
        for (let i = 0; i < 5 && nextPage <= MAX_PAGES; i++, nextPage++) {
          batchPages.push(nextPage);
        }
        const results = await Promise.allSettled(
          batchPages.map((pg) => schemesApi.list({ page: pg, page_size: actualPageSize }))
        );
        let reachedEnd = false;
        for (const r of results) {
          if (r.status === "fulfilled") {
            for (const s of r.value.schemes) map.set(s.id, s);
            if (r.value.schemes.length < actualPageSize) {
              reachedEnd = true;
            }
          }
        }
        onProgress?.(Array.from(map.values()));
        if (reachedEnd) break;
      }
    }

    const fullList = Array.from(map.values());
    memCatalog = fullList;
    memLoadedAt = Date.now();
    writeSessionCache(fullList);
    return fullList;
  })().finally(() => {
    inflightPromise = null;
  });

  return inflightPromise;
}

export function invalidateSchemeCatalog() {
  memCatalog = null;
  memLoadedAt = 0;
  if (typeof window !== "undefined") {
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {}
  }
}

import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export function toMediaPath(s?: string | null): string | null {
  if (!s) return null;
  if (s.startsWith("http")) {
    const i = s.indexOf("/media/");
    return i >= 0 ? decodeURIComponent(s.slice(i + "/media/".length).split("?")[0]) : null;
  }
  return s;
}

// In-memory signed URL cache (path -> { url, exp })
const cache = new Map<string, { url: string; exp: number }>();
const inflight = new Map<string, Promise<string | null>>();

async function fetchSigned(paths: string[]): Promise<Record<string, string | null>> {
  if (paths.length === 0) return {};
  const { data, error } = await supabase.functions.invoke("sign-media", {
    body: { paths },
  });
  if (error) throw error;
  return (data?.urls as Record<string, string | null>) || {};
}

async function getSignedUrl(path: string): Promise<string | null> {
  const now = Date.now();
  const cached = cache.get(path);
  if (cached && cached.exp > now + 30_000) return cached.url;
  if (inflight.has(path)) return inflight.get(path)!;
  const p = (async () => {
    try {
      const urls = await fetchSigned([path]);
      const url = urls[path] ?? null;
      if (url) cache.set(path, { url, exp: now + 55 * 60 * 1000 });
      return url;
    } finally {
      inflight.delete(path);
    }
  })();
  inflight.set(path, p);
  return p;
}

export function useSignedMediaUrl(srcOrPath?: string | null): string | undefined {
  const path = useMemo(() => toMediaPath(srcOrPath), [srcOrPath]);
  const [url, setUrl] = useState<string | undefined>(() => {
    if (!path) return undefined;
    const c = cache.get(path);
    return c && c.exp > Date.now() ? c.url : undefined;
  });
  useEffect(() => {
    let mounted = true;
    if (!path) { setUrl(undefined); return; }
    const c = cache.get(path);
    if (c && c.exp > Date.now() + 30_000) {
      setUrl(c.url);
      return;
    }
    getSignedUrl(path).then((u) => { if (mounted) setUrl(u ?? undefined); }).catch(() => {});
    return () => { mounted = false; };
  }, [path]);
  return url;
}

export function useSignedMediaUrls(srcs: (string | null | undefined)[]): Record<string, string | undefined> {
  const paths = useMemo(
    () => Array.from(new Set(srcs.map(toMediaPath).filter((p): p is string => !!p))),
    [srcs.join("|")]
  );
  const [map, setMap] = useState<Record<string, string | undefined>>(() => {
    const out: Record<string, string | undefined> = {};
    const now = Date.now();
    paths.forEach((p) => { const c = cache.get(p); if (c && c.exp > now) out[p] = c.url; });
    return out;
  });
  const lastKey = useRef("");
  useEffect(() => {
    const key = paths.join("|");
    if (key === lastKey.current) return;
    lastKey.current = key;
    let mounted = true;
    const now = Date.now();
    const missing = paths.filter((p) => {
      const c = cache.get(p);
      return !c || c.exp <= now + 30_000;
    });
    if (missing.length === 0) return;
    fetchSigned(missing).then((urls) => {
      const exp = Date.now() + 55 * 60 * 1000;
      Object.entries(urls).forEach(([p, u]) => { if (u) cache.set(p, { url: u, exp }); });
      if (!mounted) return;
      setMap((prev) => {
        const next = { ...prev };
        paths.forEach((p) => {
          const c = cache.get(p);
          next[p] = c?.url;
        });
        return next;
      });
    }).catch(() => {});
    return () => { mounted = false; };
  }, [paths]);
  return useMemo(() => {
    const out: Record<string, string | undefined> = {};
    paths.forEach((p) => { out[p] = map[p] ?? cache.get(p)?.url; });
    return out;
  }, [paths, map]);
}

export async function getSignedMediaUrl(srcOrPath?: string | null): Promise<string | null> {
  const path = toMediaPath(srcOrPath);
  if (!path) return null;
  return getSignedUrl(path);
}
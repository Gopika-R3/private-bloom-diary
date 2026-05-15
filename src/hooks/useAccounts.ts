import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

const STORAGE_KEY = "soulspace-accounts";
const PENDING_SWITCH_KEY = "soulspace-pending-switch-email";

// Note: refresh tokens are intentionally NOT persisted.
// Switching accounts requires the user to re-authenticate — preventing
// silent multi-account compromise from a single XSS foothold.
export type StoredAccount = {
  userId: string;
  email: string;
  displayName: string;
  avatarUrl?: string;
  addedAt: number;
};

const read = (): StoredAccount[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Array<StoredAccount & { refreshToken?: string }>;
    // Strip any legacy refreshToken field that may still be on disk
    return parsed.map(({ refreshToken: _rt, ...rest }) => rest);
  } catch {
    return [];
  }
};
const write = (list: StoredAccount[]) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  window.dispatchEvent(new Event("soulspace-accounts-changed"));
};

export const captureAccountAfterAuth = async () => {
  const { data } = await supabase.auth.getSession();
  const sess = data.session;
  if (!sess?.user) return;
  const list = read().filter((a) => a.userId !== sess.user.id);
  list.unshift({
    userId: sess.user.id,
    email: sess.user.email || "",
    displayName: sess.user.email || "Account",
    addedAt: Date.now(),
  });
  write(list);
};

export const consumePendingSwitchEmail = (): string | null => {
  try {
    const v = sessionStorage.getItem(PENDING_SWITCH_KEY);
    if (v) sessionStorage.removeItem(PENDING_SWITCH_KEY);
    return v;
  } catch { return null; }
};

export const useAccounts = () => {
  const [accounts, setAccounts] = useState<StoredAccount[]>(read);

  useEffect(() => {
    const sync = () => setAccounts(read());
    window.addEventListener("storage", sync);
    window.addEventListener("soulspace-accounts-changed", sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("soulspace-accounts-changed", sync);
    };
  }, []);

  const captureCurrent = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    const sess = data.session;
    if (!sess?.user) return;
    const { data: profile } = await supabase
      .from("profiles")
      .select("display_name, avatar_url")
      .eq("user_id", sess.user.id)
      .maybeSingle();
    const next = read().filter((a) => a.userId !== sess.user.id);
    next.unshift({
      userId: sess.user.id,
      email: sess.user.email || "",
      displayName: profile?.display_name || sess.user.email || "Account",
      avatarUrl: profile?.avatar_url || undefined,
      addedAt: Date.now(),
    });
    write(next);
  }, []);

  // Switching always requires re-authentication. We sign the current user out
  // and stash the target email so the auth screen can prefill it.
  const switchTo = useCallback(async (userId: string) => {
    const acc = read().find((a) => a.userId === userId);
    if (!acc) throw new Error("Account not found");
    try { sessionStorage.setItem(PENDING_SWITCH_KEY, acc.email); } catch { /* ignore */ }
    await supabase.auth.signOut();
  }, []);

  const forget = useCallback((userId: string) => {
    write(read().filter((a) => a.userId !== userId));
  }, []);

  return { accounts, captureCurrent, switchTo, forget };
};
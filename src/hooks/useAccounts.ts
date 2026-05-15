import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";

const STORAGE_KEY = "soulspace-accounts";

export type StoredAccount = {
  userId: string;
  email: string;
  displayName: string;
  avatarUrl?: string;
  refreshToken: string;
  addedAt: number;
};

const read = (): StoredAccount[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as StoredAccount[]) : [];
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
  if (!sess?.refresh_token || !sess.user) return;
  const list = read().filter((a) => a.userId !== sess.user.id);
  list.unshift({
    userId: sess.user.id,
    email: sess.user.email || "",
    displayName: sess.user.email || "Account",
    refreshToken: sess.refresh_token,
    addedAt: Date.now(),
  });
  write(list);
};

export const useAccounts = () => {
  const [accounts, setAccounts] = useState<StoredAccount[]>(read);
  const qc = useQueryClient();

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
    if (!sess?.refresh_token || !sess.user) return;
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
      refreshToken: sess.refresh_token,
      addedAt: Date.now(),
    });
    write(next);
  }, []);

  const switchTo = useCallback(
    async (userId: string) => {
      const acc = read().find((a) => a.userId === userId);
      if (!acc) return;
      const { data, error } = await supabase.auth.refreshSession({
        refresh_token: acc.refreshToken,
      });
      if (error || !data.session) {
        write(read().filter((a) => a.userId !== userId));
        throw error || new Error("Could not switch account");
      }
      const updated = read().map((a) =>
        a.userId === userId ? { ...a, refreshToken: data.session!.refresh_token } : a
      );
      write(updated);
      qc.clear();
    },
    [qc]
  );

  const forget = useCallback((userId: string) => {
    write(read().filter((a) => a.userId !== userId));
  }, []);

  return { accounts, captureCurrent, switchTo, forget };
};
import { useEffect, useId } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";

/** Heartbeat: marks the current user online while the app is open. */
export const usePresenceHeartbeat = () => {
  const { user } = useAuth();
  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    const ping = async (online: boolean) => {
      try {
        await supabase.rpc("set_presence", { _online: online });
      } catch {
        /* ignore */
      }
    };

    ping(true);
    const interval = setInterval(() => !cancelled && ping(true), 30_000);

    const onVisibility = () => ping(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onVisibility);
    const onBeforeUnload = () => ping(false);
    window.addEventListener("beforeunload", onBeforeUnload);

    return () => {
      cancelled = true;
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("beforeunload", onBeforeUnload);
      ping(false);
    };
  }, [user]);
};

export type PresenceMap = Record<string, { is_online: boolean; last_seen_at: string }>;

/** Watch presence for the given user IDs (your circle). Realtime-aware. */
export const usePresenceFor = (userIds: string[]) => {
  const { user } = useAuth();
  const qc = useQueryClient();
  const key = userIds.slice().sort().join(",");
  const instanceId = useId();

  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel(`presence-watch-${instanceId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "user_presence" },
        () => qc.invalidateQueries({ queryKey: ["presence"] })
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, qc, instanceId]);

  return useQuery({
    queryKey: ["presence", key],
    queryFn: async (): Promise<PresenceMap> => {
      if (userIds.length === 0) return {};
      const { data, error } = await supabase
        .from("user_presence")
        .select("user_id, is_online, last_seen_at")
        .in("user_id", userIds);
      if (error) throw error;
      const map: PresenceMap = {};
      (data || []).forEach((p) => {
        map[p.user_id] = { is_online: p.is_online, last_seen_at: p.last_seen_at };
      });
      return map;
    },
    enabled: !!user && userIds.length > 0,
    refetchInterval: 60_000,
  });
};

/** Treat user as online if heartbeat seen in last 90s. */
export const isLive = (entry?: { is_online: boolean; last_seen_at: string }) => {
  if (!entry) return false;
  if (!entry.is_online) return false;
  const age = Date.now() - new Date(entry.last_seen_at).getTime();
  return age < 90_000;
};

export const lastSeenLabel = (entry?: { is_online: boolean; last_seen_at: string }) => {
  if (!entry) return "Offline";
  if (isLive(entry)) return "Online";
  const diff = Date.now() - new Date(entry.last_seen_at).getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 60) return `Last seen ${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `Last seen ${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `Last seen ${days}d ago`;
};
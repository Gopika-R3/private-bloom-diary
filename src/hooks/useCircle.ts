import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";

export type CircleStatus = "pending" | "accepted" | "rejected";

export const useMyInviteCode = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["my-invite-code", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("invite_code")
        .eq("user_id", user!.id)
        .maybeSingle();
      if (error) throw error;
      return data?.invite_code as string | undefined;
    },
    enabled: !!user,
  });
};

export const useCircleConnections = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["circle-connections", user?.id],
    queryFn: async () => {
      // Fetch all rows where I'm follower or following
      const { data: rows, error } = await supabase
        .from("circles")
        .select("*")
        .or(`follower_id.eq.${user!.id},following_id.eq.${user!.id}`);
      if (error) throw error;

      const allRows = rows || [];
      const otherIds = Array.from(
        new Set(allRows.map((r) => (r.follower_id === user!.id ? r.following_id : r.follower_id)))
      );

      // Fetch profiles for the others (mutual followers can be read; for pending, lookup may fail — fallback to id)
      let profileMap = new Map<string, { display_name: string | null; user_id: string }>();
      if (otherIds.length > 0) {
        const { data: profs } = await supabase
          .from("profiles")
          .select("user_id, display_name")
          .in("user_id", otherIds);
        (profs || []).forEach((p) => profileMap.set(p.user_id, p));
      }

      // Build mutual / pending sent / pending received
      const sent = allRows.filter((r) => r.follower_id === user!.id);
      const received = allRows.filter((r) => r.following_id === user!.id);

      const mutual = sent
        .filter((s) => s.status === "accepted")
        .filter((s) => received.some((r) => r.follower_id === s.following_id && r.status === "accepted"))
        .map((s) => ({
          user_id: s.following_id,
          display_name: profileMap.get(s.following_id)?.display_name || "Friend",
        }));

      const pendingSent = sent
        .filter((s) => s.status === "pending")
        .map((s) => ({
          row_id: s.id,
          user_id: s.following_id,
          display_name: profileMap.get(s.following_id)?.display_name || "Pending friend",
        }));

      const pendingReceived = received
        .filter((r) => r.status === "pending")
        .map((r) => ({
          row_id: r.id,
          user_id: r.follower_id,
          display_name: profileMap.get(r.follower_id)?.display_name || "Someone",
        }));

      return { mutual, pendingSent, pendingReceived };
    },
    enabled: !!user,
  });
};

export const useRedeemInvite = () => {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (code: string) => {
      if (!user) throw new Error("Not authenticated");
      const cleanCode = code.trim().toUpperCase();
      if (cleanCode.length !== 6) throw new Error("Invite codes are 6 characters");

      const { data, error } = await supabase.rpc("find_profile_by_invite", { _code: cleanCode });
      if (error) throw error;
      const target = (data as Array<{ user_id: string; display_name: string | null }>)?.[0];
      if (!target) throw new Error("No one found with that code");
      if (target.user_id === user.id) throw new Error("That's your own code 🌸");

      // Insert follow request (idempotent by virtue of likely unique constraint? — handle duplicates)
      const { error: insertErr } = await supabase
        .from("circles")
        .insert({ follower_id: user.id, following_id: target.user_id, status: "pending" });
      if (insertErr && !insertErr.message.toLowerCase().includes("duplicate")) {
        throw insertErr;
      }

      return target.display_name || "Friend";
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["circle-connections"] });
    },
  });
};

export const useRespondInvite = () => {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async ({ rowId, accept, otherUserId }: { rowId: string; accept: boolean; otherUserId: string }) => {
      if (!user) throw new Error("Not authenticated");
      if (accept) {
        // Accept their request
        const { error } = await supabase.from("circles").update({ status: "accepted" }).eq("id", rowId);
        if (error) throw error;
        // Auto-create the reverse follow (mutual) if not exists
        const { data: existing } = await supabase
          .from("circles")
          .select("id")
          .eq("follower_id", user.id)
          .eq("following_id", otherUserId)
          .maybeSingle();
        if (!existing) {
          await supabase
            .from("circles")
            .insert({ follower_id: user.id, following_id: otherUserId, status: "accepted" });
        } else {
          await supabase.from("circles").update({ status: "accepted" }).eq("id", existing.id);
        }
      } else {
        const { error } = await supabase.from("circles").delete().eq("id", rowId);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["circle-connections"] });
    },
  });
};

export const useRemoveFriend = () => {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (otherUserId: string) => {
      if (!user) throw new Error("Not authenticated");
      const { error } = await supabase
        .from("circles")
        .delete()
        .or(
          `and(follower_id.eq.${user.id},following_id.eq.${otherUserId}),and(follower_id.eq.${otherUserId},following_id.eq.${user.id})`
        );
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["circle-connections"] }),
  });
};

// Friend streaks (from journal entries created_at)
export const useFriendStreaks = () => {
  const { data: connections } = useCircleConnections();
  return useQuery({
    queryKey: ["friend-streaks", connections?.mutual.map((m) => m.user_id).join(",")],
    queryFn: async () => {
      if (!connections?.mutual.length) return {};
      const ids = connections.mutual.map((m) => m.user_id);
      const { data, error } = await supabase
        .from("journal_entries")
        .select("user_id, created_at")
        .in("user_id", ids)
        .order("created_at", { ascending: false });
      if (error) throw error;

      const byUser: Record<string, Set<string>> = {};
      (data || []).forEach((e) => {
        const key = new Date(e.created_at).toDateString();
        if (!byUser[e.user_id]) byUser[e.user_id] = new Set();
        byUser[e.user_id].add(key);
      });

      const streaks: Record<string, number> = {};
      Object.entries(byUser).forEach(([uid, dates]) => {
        let s = 0;
        const d = new Date();
        if (dates.has(d.toDateString())) {
          s = 1;
          d.setDate(d.getDate() - 1);
        } else {
          d.setDate(d.getDate() - 1);
          if (!dates.has(d.toDateString())) {
            streaks[uid] = 0;
            return;
          }
        }
        while (dates.has(d.toDateString())) {
          s++;
          d.setDate(d.getDate() - 1);
        }
        streaks[uid] = s;
      });
      return streaks;
    },
    enabled: !!connections?.mutual.length,
  });
};

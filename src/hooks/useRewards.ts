import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";
import { getLeagueForXp } from "@/lib/rewards";

export const useUserXp = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["user-xp", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("user_xp")
        .select("*")
        .eq("user_id", user!.id)
        .maybeSingle();
      if (error) throw error;
      // If row doesn't exist yet (no entries), return zeros
      if (!data) return { xp: 0, gems: 0, week_xp: 0, league: "bronze" as const };
      return data;
    },
    enabled: !!user,
  });
};

export const useUserInventory = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["user-inventory", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("user_inventory")
        .select("*")
        .eq("user_id", user!.id);
      if (error) throw error;
      return data || [];
    },
    enabled: !!user,
  });
};

export const useClaimChest = () => {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      itemType,
      itemId,
      quantity = 1,
    }: {
      itemType: string;
      itemId: string;
      quantity?: number;
    }) => {
      if (!user) throw new Error("Not authenticated");
      // Try insert; on conflict bump quantity
      const { data: existing } = await supabase
        .from("user_inventory")
        .select("id, quantity")
        .eq("user_id", user.id)
        .eq("item_type", itemType)
        .eq("item_id", itemId)
        .maybeSingle();

      if (existing) {
        const { error } = await supabase
          .from("user_inventory")
          .update({ quantity: existing.quantity + quantity })
          .eq("id", existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("user_inventory")
          .insert({ user_id: user.id, item_type: itemType, item_id: itemId, quantity });
        if (error) throw error;
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["user-inventory"] }),
  });
};

// Friend leaderboard — combines mutual circle XP
export const useFriendLeaderboard = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["friend-leaderboard", user?.id],
    queryFn: async () => {
      // Get mutual friends
      const { data: rows } = await supabase
        .from("circles")
        .select("follower_id, following_id, status")
        .eq("status", "accepted");
      const allRows = rows || [];
      const sent = allRows.filter((r) => r.follower_id === user!.id).map((r) => r.following_id);
      const received = allRows.filter((r) => r.following_id === user!.id).map((r) => r.follower_id);
      const mutualIds = sent.filter((id) => received.includes(id));
      const allIds = [user!.id, ...mutualIds];

      const [{ data: xpRows }, { data: profs }] = await Promise.all([
        supabase.from("user_xp").select("user_id, week_xp, xp").in("user_id", allIds),
        supabase.from("profiles").select("user_id, display_name").in("user_id", allIds),
      ]);
      const profMap = new Map((profs || []).map((p) => [p.user_id, p.display_name || "Soul"]));

      const board = allIds.map((uid) => {
        const row = (xpRows || []).find((x) => x.user_id === uid);
        return {
          user_id: uid,
          display_name: uid === user!.id ? "You" : profMap.get(uid) || "Friend",
          week_xp: row?.week_xp || 0,
          xp: row?.xp || 0,
          league: getLeagueForXp(row?.week_xp || 0),
          is_me: uid === user!.id,
        };
      });
      board.sort((a, b) => b.week_xp - a.week_xp);
      return board;
    },
    enabled: !!user,
  });
};

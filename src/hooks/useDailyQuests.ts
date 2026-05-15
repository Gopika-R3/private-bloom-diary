import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";
import { QUEST_CATALOG } from "@/lib/rewards";

const todayStr = () => new Date().toISOString().slice(0, 10);

export const useDailyQuests = () => {
  const { user } = useAuth();
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ["daily-quests", user?.id, todayStr()],
    queryFn: async () => {
      if (!user) return [];
      // Server seeds + returns today's quests (idempotent)
      const { data, error } = await supabase.rpc("seed_daily_quests");
      if (error) throw error;
      const rows = data || [];
      // Decorate with catalog meta
      return rows.map((r) => {
        const meta = QUEST_CATALOG.find((q) => q.key === r.quest_key)!;
        return { ...r, meta };
      });
    },
    enabled: !!user,
  });

  const claim = useMutation({
    mutationFn: async (questId: string) => {
      if (!user) throw new Error("Not authenticated");
      const { error } = await supabase.rpc("claim_daily_quest", { _quest_id: questId });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["daily-quests"] });
      qc.invalidateQueries({ queryKey: ["user-xp"] });
    },
  });

  return { ...query, claim };
};

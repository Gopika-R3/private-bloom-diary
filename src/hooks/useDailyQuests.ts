import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";
import { pickDailyQuests, QUEST_CATALOG, XP_REWARDS } from "@/lib/rewards";

const todayStr = () => new Date().toISOString().slice(0, 10);

export const useDailyQuests = () => {
  const { user } = useAuth();
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ["daily-quests", user?.id, todayStr()],
    queryFn: async () => {
      if (!user) return [];
      const date = todayStr();
      // Read existing
      const { data: existing, error } = await supabase
        .from("daily_quests")
        .select("*")
        .eq("user_id", user.id)
        .eq("quest_date", date);
      if (error) throw error;

      let rows = existing || [];
      if (rows.length === 0) {
        // Seed 3 deterministic quests for today
        const picks = pickDailyQuests(`${user.id}-${date}`);
        const inserts = picks.map((p) => ({
          user_id: user.id,
          quest_date: date,
          quest_key: p.key,
          target: p.target,
        }));
        const { data: inserted, error: insErr } = await supabase
          .from("daily_quests")
          .insert(inserts)
          .select();
        if (insErr) throw insErr;
        rows = inserted || [];
      }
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
      const quest = (query.data || []).find((q) => q.id === questId);
      if (!quest) throw new Error("Quest not found");
      if (!quest.completed || quest.claimed) throw new Error("Not ready to claim");

      // Mark claimed
      const { error: upErr } = await supabase
        .from("daily_quests")
        .update({ claimed: true })
        .eq("id", questId);
      if (upErr) throw upErr;

      // Award XP + gems
      const xp = quest.meta.xp;
      const gems = quest.meta.gems;
      const { data: cur } = await supabase
        .from("user_xp")
        .select("xp, gems, week_xp")
        .eq("user_id", user.id)
        .maybeSingle();
      if (cur) {
        await supabase
          .from("user_xp")
          .update({
            xp: (cur.xp || 0) + xp,
            gems: (cur.gems || 0) + gems,
            week_xp: (cur.week_xp || 0) + xp,
          })
          .eq("user_id", user.id);
      } else {
        await supabase.from("user_xp").insert({ user_id: user.id, xp, gems, week_xp: xp });
      }

      // If all 3 are now claimed, award bonus
      const all = (query.data || []).filter((q) => q.id !== questId).every((q) => q.claimed);
      if (all) {
        const { data: cur2 } = await supabase
          .from("user_xp")
          .select("xp, gems, week_xp")
          .eq("user_id", user.id)
          .maybeSingle();
        if (cur2) {
          await supabase
            .from("user_xp")
            .update({
              xp: (cur2.xp || 0) + XP_REWARDS.QUEST_BONUS,
              gems: (cur2.gems || 0) + XP_REWARDS.QUEST_BONUS_GEMS,
              week_xp: (cur2.week_xp || 0) + XP_REWARDS.QUEST_BONUS,
            })
            .eq("user_id", user.id);
        }
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["daily-quests"] });
      qc.invalidateQueries({ queryKey: ["user-xp"] });
    },
  });

  return { ...query, claim };
};

import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/**
 * Compute a per-conversation message streak: number of consecutive days
 * (ending today or yesterday) where BOTH participants sent at least one message.
 * For groups we just count distinct days with any messages.
 */
export const useFriendStreak = (conversationId: string | null, isGroup: boolean) => {
  return useQuery({
    queryKey: ["friend-streak", conversationId],
    queryFn: async () => {
      if (!conversationId) return 0;
      const since = new Date();
      since.setDate(since.getDate() - 60);
      const { data, error } = await supabase
        .from("messages")
        .select("sender_id, created_at")
        .eq("conversation_id", conversationId)
        .gte("created_at", since.toISOString())
        .order("created_at", { ascending: false });
      if (error) throw error;
      const rows = data || [];
      if (rows.length === 0) return 0;

      // Group by YYYY-MM-DD (UTC day)
      const byDay = new Map<string, Set<string>>();
      for (const r of rows) {
        const day = r.created_at.slice(0, 10);
        if (!byDay.has(day)) byDay.set(day, new Set());
        byDay.get(day)!.add(r.sender_id);
      }

      // Walk back from today
      const today = new Date();
      let streak = 0;
      for (let i = 0; i < 60; i++) {
        const d = new Date(today);
        d.setDate(today.getDate() - i);
        const key = d.toISOString().slice(0, 10);
        const senders = byDay.get(key);
        const qualifies = isGroup ? !!senders && senders.size >= 1 : !!senders && senders.size >= 2;
        if (qualifies) {
          streak += 1;
        } else if (i === 0) {
          continue; // allow today not yet messaged
        } else {
          break;
        }
      }
      return streak;
    },
    enabled: !!conversationId,
  });
};
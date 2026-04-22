import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";

export const useStreak = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["user-streak", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("user_streak")
        .select("current_streak, longest_streak, last_active_date")
        .eq("user_id", user!.id)
        .maybeSingle();
      if (error) throw error;
      return data ?? { current_streak: 0, longest_streak: 0, last_active_date: null as string | null };
    },
    enabled: !!user,
  });
};

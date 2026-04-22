import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";

const fetchStreak = async (userId: string) => {
  const { data, error } = await supabase
    .from("user_streak")
    .select("current_streak, longest_streak, last_active_date")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return data ?? { current_streak: 0, longest_streak: 0, last_active_date: null as string | null };
};

// Back-compat: returns just the current streak number
export const useStreak = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["user-streak-number", user?.id],
    queryFn: async () => {
      if (!user) return 0;
      const s = await fetchStreak(user.id);
      return s.current_streak;
    },
    enabled: !!user,
  });
};

// New: full streak object
export const useStreakDetails = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["user-streak-details", user?.id],
    queryFn: async () => {
      if (!user) return { current_streak: 0, longest_streak: 0, last_active_date: null };
      return await fetchStreak(user.id);
    },
    enabled: !!user,
  });
};

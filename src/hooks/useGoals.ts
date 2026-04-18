import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";

export type Goal = {
  id: string;
  user_id: string;
  title: string;
  why: string | null;
  target_date: string | null;
  frequency: string;
  current_streak: number;
  longest_streak: number;
  last_checkin_date: string | null;
  status: "active" | "paused" | "completed" | "archived";
  created_at: string;
};

export type GoalCheckin = {
  id: string;
  goal_id: string;
  content: string | null;
  media_url: string | null;
  mood: string | null;
  ai_reflection: string | null;
  xp_awarded: number;
  milestone: string | null;
  created_at: string;
};

export const useGoals = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["goals", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("goals")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data as Goal[]) || [];
    },
    enabled: !!user,
  });
};

export const useGoalCheckins = (goalId: string | null) => {
  return useQuery({
    queryKey: ["goal-checkins", goalId],
    queryFn: async () => {
      if (!goalId) return [];
      const { data, error } = await supabase
        .from("goal_checkins")
        .select("*")
        .eq("goal_id", goalId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data as GoalCheckin[]) || [];
    },
    enabled: !!goalId,
  });
};

export const useCreateGoal = () => {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (input: { title: string; why?: string; target_date?: string }) => {
      if (!user) throw new Error("Not signed in");
      const { data, error } = await supabase
        .from("goals")
        .insert({ user_id: user.id, title: input.title, why: input.why || null, target_date: input.target_date || null })
        .select()
        .single();
      if (error) throw error;
      return data as Goal;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["goals"] }),
  });
};

export const useDeleteGoal = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("goals").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["goals"] });
      qc.invalidateQueries({ queryKey: ["goal-checkins"] });
    },
  });
};

export const useGoalCheckIn = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { goal_id: string; content: string; media_url?: string; mood?: string }) => {
      const { data, error } = await supabase.functions.invoke("goal-coach", {
        body: input,
      });
      if (error) throw error;
      return data as { reflection: string; xp: number; gems: number; streak: number; milestone: string | null };
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ["goals"] });
      qc.invalidateQueries({ queryKey: ["goal-checkins", vars.goal_id] });
      qc.invalidateQueries({ queryKey: ["user-xp"] });
    },
  });
};

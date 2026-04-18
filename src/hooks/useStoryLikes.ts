import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";

export const useStoryLikes = (storyId: string | null) => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["story-likes", storyId],
    queryFn: async () => {
      if (!storyId) return { count: 0, liked: false };
      const { data, error } = await supabase
        .from("story_likes")
        .select("user_id")
        .eq("story_id", storyId);
      if (error) throw error;
      return {
        count: (data || []).length,
        liked: !!(data || []).find((d) => d.user_id === user?.id),
      };
    },
    enabled: !!storyId,
  });
};

export const useToggleStoryLike = () => {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ storyId, liked }: { storyId: string; liked: boolean }) => {
      if (!user) throw new Error("Not signed in");
      if (liked) {
        const { error } = await supabase.from("story_likes").delete().eq("story_id", storyId).eq("user_id", user.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("story_likes").insert({ story_id: storyId, user_id: user.id });
        if (error) throw error;
      }
    },
    onSuccess: (_d, vars) => qc.invalidateQueries({ queryKey: ["story-likes", vars.storyId] }),
  });
};

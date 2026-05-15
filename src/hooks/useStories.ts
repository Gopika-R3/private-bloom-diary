import { useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";

export type Story = {
  id: string;
  user_id: string;
  media_url: string;
  media_type: string;
  caption: string | null;
  created_at: string;
  expires_at: string;
  display_name?: string | null;
};

export const useStories = () => {
  const { user } = useAuth();
  const qc = useQueryClient();

  useEffect(() => {
    if (!user) return;
    const ch = supabase
      .channel("stories-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "stories" }, () =>
        qc.invalidateQueries({ queryKey: ["stories"] })
      )
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [user, qc]);

  return useQuery({
    queryKey: ["stories", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("stories")
        .select("*")
        .gt("expires_at", new Date().toISOString())
        .order("created_at", { ascending: false });
      if (error) throw error;
      const userIds = Array.from(new Set((data || []).map((s) => s.user_id)));
      if (userIds.length === 0) return [];
      const { data: profs } = await supabase
        .from("profiles")
        .select("user_id, display_name")
        .in("user_id", userIds);
      const pm = new Map((profs || []).map((p) => [p.user_id, p.display_name]));
      return (data || []).map((s) => ({ ...s, display_name: pm.get(s.user_id) || "Friend" })) as Story[];
    },
    enabled: !!user,
  });
};

export const useMyViewedStoryIds = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["story-views-mine", user?.id],
    queryFn: async () => {
      if (!user) return new Set<string>();
      const { data } = await supabase.from("story_views").select("story_id").eq("viewer_id", user.id);
      return new Set((data || []).map((r) => r.story_id));
    },
    enabled: !!user,
  });
};

export const useMarkStoryViewed = () => {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (storyId: string) => {
      if (!user) return;
      await supabase.from("story_views").upsert(
        { story_id: storyId, viewer_id: user.id },
        { onConflict: "story_id,viewer_id" }
      );
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["story-views-mine"] }),
  });
};

export const useCreateStory = () => {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { media_url: string; media_type: string; caption?: string; save_to_archive?: boolean }) => {
      if (!user) throw new Error("Not signed in");
      const { error } = await supabase.from("stories").insert({
        user_id: user.id,
        media_url: input.media_url,
        media_type: input.media_type,
        caption: input.caption || null,
        save_to_archive: input.save_to_archive ?? true,
      });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["stories"] }),
  });
};

export const useDeleteStory = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("stories").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["stories"] }),
  });
};

/** Group active stories by user for the StoriesBar */
export const groupStoriesByUser = (stories: Story[]) => {
  const map = new Map<string, Story[]>();
  for (const s of stories) {
    if (!map.has(s.user_id)) map.set(s.user_id, []);
    map.get(s.user_id)!.push(s);
  }
  return Array.from(map.entries()).map(([user_id, list]) => ({
    user_id,
    display_name: list[0].display_name || "Friend",
    stories: list.sort((a, b) => a.created_at.localeCompare(b.created_at)),
  }));
};
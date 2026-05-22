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

/** Viewers for a story I own (with display names) */
export const useStoryViewers = (storyId: string | null) => {
  return useQuery({
    queryKey: ["story-viewers", storyId],
    queryFn: async () => {
      if (!storyId) return [];
      const { data } = await supabase
        .from("story_views")
        .select("viewer_id, created_at")
        .eq("story_id", storyId)
        .order("created_at", { ascending: false });
      const ids = Array.from(new Set((data || []).map((r) => r.viewer_id)));
      if (ids.length === 0) return [];
      const { data: profs } = await supabase
        .from("profiles")
        .select("user_id, display_name, avatar_url")
        .in("user_id", ids);
      const pm = new Map((profs || []).map((p) => [p.user_id, p]));
      return (data || []).map((r) => ({
        viewer_id: r.viewer_id,
        viewed_at: r.created_at,
        display_name: pm.get(r.viewer_id)?.display_name || "Friend",
        avatar_url: pm.get(r.viewer_id)?.avatar_url || null,
      }));
    },
    enabled: !!storyId,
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

/** Like state for the current user on a story */
export const useStoryLike = (storyId: string | null) => {
  const { user } = useAuth();
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ["story-like", storyId, user?.id],
    queryFn: async () => {
      if (!storyId || !user) return { liked: false, count: 0 };
      const [mine, all] = await Promise.all([
        supabase.from("story_likes").select("story_id").eq("story_id", storyId).eq("user_id", user.id).maybeSingle(),
        supabase.from("story_likes").select("story_id", { count: "exact", head: true }).eq("story_id", storyId),
      ]);
      return { liked: !!mine.data, count: all.count || 0 };
    },
    enabled: !!storyId && !!user,
  });

  const toggle = useMutation({
    mutationFn: async () => {
      if (!storyId || !user) return;
      if (query.data?.liked) {
        await supabase.from("story_likes").delete().eq("story_id", storyId).eq("user_id", user.id);
      } else {
        await supabase.from("story_likes").insert({ story_id: storyId, user_id: user.id });
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["story-like", storyId] }),
  });

  return { ...query, toggle };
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
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";

export type Story = {
  id: string;
  user_id: string;
  media_url: string;
  media_type: string;
  caption: string | null;
  save_to_archive: boolean;
  expires_at: string;
  created_at: string;
};

// Active stories (mine + mutual friends', not expired)
export const useActiveStories = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["active-stories", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("stories")
        .select("*")
        .gt("expires_at", new Date().toISOString())
        .order("created_at", { ascending: false });
      if (error) throw error;

      // Group by user_id
      const stories = (data || []) as Story[];
      const userIds = Array.from(new Set(stories.map((s) => s.user_id)));
      let profMap: Record<string, string> = {};
      if (userIds.length) {
        const { data: profs } = await supabase
          .from("profiles")
          .select("user_id, display_name")
          .in("user_id", userIds);
        (profs || []).forEach((p) => {
          profMap[p.user_id] = p.display_name || "Friend";
        });
      }

      const grouped = userIds.map((uid) => ({
        user_id: uid,
        display_name: uid === user?.id ? "Your story" : profMap[uid] || "Friend",
        is_me: uid === user?.id,
        stories: stories.filter((s) => s.user_id === uid),
      }));

      // Put "me" first
      grouped.sort((a, b) => (a.is_me ? -1 : b.is_me ? 1 : 0));
      return grouped;
    },
    enabled: !!user,
  });
};

// My archived (faded) stories
export const useArchivedStories = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["archived-stories", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("stories")
        .select("*")
        .eq("user_id", user!.id)
        .eq("save_to_archive", true)
        .lt("expires_at", new Date().toISOString())
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Story[];
    },
    enabled: !!user,
  });
};

export const useCreateStory = () => {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      mediaUrl,
      mediaType,
      caption,
      saveToArchive,
    }: {
      mediaUrl: string;
      mediaType: string;
      caption?: string;
      saveToArchive: boolean;
    }) => {
      if (!user) throw new Error("Not authenticated");
      const { data, error } = await supabase
        .from("stories")
        .insert({
          user_id: user.id,
          media_url: mediaUrl,
          media_type: mediaType,
          caption: caption || null,
          save_to_archive: saveToArchive,
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["active-stories"] });
      qc.invalidateQueries({ queryKey: ["archived-stories"] });
    },
  });
};

export const useDeleteStory = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("stories").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["active-stories"] });
      qc.invalidateQueries({ queryKey: ["archived-stories"] });
    },
  });
};

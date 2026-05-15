import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";
import type { Database } from "@/integrations/supabase/types";

type EntryType = Database["public"]["Enums"]["entry_type"];
type JournalEntry = Database["public"]["Tables"]["journal_entries"]["Row"];

export type MediaItem = { url: string; type: string; name?: string; mimeType?: string };

export const useEntries = (entryType?: EntryType) => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["entries", entryType],
    queryFn: async () => {
      let query = supabase
        .from("journal_entries")
        .select("*")
        .order("created_at", { ascending: false });

      if (entryType) {
        query = query.eq("entry_type", entryType);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as JournalEntry[];
    },
    enabled: !!user,
  });
};

export const useMediaEntries = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["media-entries"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("journal_entries")
        .select("*")
        .or("media_url.not.is.null,media_items.not.is.null")
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as JournalEntry[];
    },
    enabled: !!user,
  });
};

export const useFavoriteEntries = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["favorite-entries"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("journal_entries")
        .select("*")
        .eq("is_favorite", true)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as JournalEntry[];
    },
    enabled: !!user,
  });
};

export const useOnThisDay = () => {
  const { user } = useAuth();
  const today = new Date();
  const month = today.getMonth() + 1;
  const day = today.getDate();

  return useQuery({
    queryKey: ["on-this-day", month, day],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("journal_entries")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;

      return (data as JournalEntry[]).filter((entry) => {
        const d = new Date(entry.created_at);
        return d.getMonth() + 1 === month && d.getDate() === day &&
          d.getFullYear() !== today.getFullYear();
      });
    },
    enabled: !!user,
  });
};

// Streak now lives in src/hooks/useStreak.ts (DB-driven user_streak table).
// Re-export for back-compat with existing imports.
export { useStreak } from "./useStreak";

export const useMoodStats = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["mood-stats"],
    queryFn: async () => {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const { data, error } = await supabase
        .from("journal_entries")
        .select("mood, created_at")
        .not("mood", "is", null)
        .gte("created_at", thirtyDaysAgo.toISOString())
        .order("created_at", { ascending: true });

      if (error) throw error;

      const moodCounts: Record<string, number> = {};
      (data || []).forEach((e) => {
        if (e.mood) {
          moodCounts[e.mood] = (moodCounts[e.mood] || 0) + 1;
        }
      });

      return { entries: data || [], moodCounts };
    },
    enabled: !!user,
  });
};

export const useCreateEntry = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      entryType,
      content,
      mood,
      isShared = false,
      title,
      mediaUrl,
      mediaType,
      mediaItems,
      tags,
      unlockAt,
      folderId,
      blocks,
    }: {
      entryType: EntryType;
      content: string;
      mood?: string;
      isShared?: boolean;
      title?: string;
      mediaUrl?: string;
      mediaType?: string;
      mediaItems?: MediaItem[];
      tags?: string[];
      unlockAt?: string;
      folderId?: string;
      blocks?: unknown;
    }) => {
      if (!user) throw new Error("Not authenticated");

      // Mirror first item into media_url/media_type for legacy reads
      const first = mediaItems?.[0];
      const finalUrl = mediaUrl ?? first?.url ?? null;
      const finalType = mediaType ?? first?.type ?? null;

      const { data, error } = await supabase
        .from("journal_entries")
        .insert({
          user_id: user.id,
          entry_type: entryType,
          content,
          mood: mood || null,
          is_shared: isShared,
          title: title || null,
          media_url: finalUrl,
          media_type: finalType,
          media_items: (mediaItems && mediaItems.length > 0 ? (mediaItems as never) : null),
          tags: tags || null,
          unlock_at: unlockAt ? new Date(unlockAt).toISOString() : null,
          folder_id: folderId || null,
          blocks: (blocks as never) ?? null,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["entries"] });
      queryClient.invalidateQueries({ queryKey: ["entry-counts"] });
      queryClient.invalidateQueries({ queryKey: ["media-entries"] });
      queryClient.invalidateQueries({ queryKey: ["streak"] });
      queryClient.invalidateQueries({ queryKey: ["mood-stats"] });
      queryClient.invalidateQueries({ queryKey: ["favorite-entries"] });
      queryClient.invalidateQueries({ queryKey: ["folder-entries"] });
    },
  });
};

export const useToggleFavorite = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, isFavorite }: { id: string; isFavorite: boolean }) => {
      const { error } = await supabase
        .from("journal_entries")
        .update({ is_favorite: isFavorite })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["entries"] });
      queryClient.invalidateQueries({ queryKey: ["favorite-entries"] });
    },
  });
};

export const useEntryCounts = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["entry-counts"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("journal_entries")
        .select("entry_type");

      if (error) throw error;

      const counts: Record<string, number> = {};
      data.forEach((entry) => {
        counts[entry.entry_type] = (counts[entry.entry_type] || 0) + 1;
      });
      return counts;
    },
    enabled: !!user,
  });
};

export const useDeleteEntry = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("journal_entries")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["entries"] });
      queryClient.invalidateQueries({ queryKey: ["entry-counts"] });
      queryClient.invalidateQueries({ queryKey: ["media-entries"] });
      queryClient.invalidateQueries({ queryKey: ["favorite-entries"] });
    },
  });
};

export const useUpdateEntry = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      folderId,
      tags,
      title,
      content,
      isShared,
      mediaUrl,
      mediaType,
      mediaItems,
      blocks,
    }: {
      id: string;
      folderId?: string | null;
      tags?: string[] | null;
      title?: string | null;
      content?: string;
      isShared?: boolean;
      mediaUrl?: string | null;
      mediaType?: string | null;
      mediaItems?: MediaItem[] | null;
      blocks?: unknown;
    }) => {
      const patch: Database["public"]["Tables"]["journal_entries"]["Update"] = {};
      if (folderId !== undefined) patch.folder_id = folderId;
      if (tags !== undefined) patch.tags = tags;
      if (title !== undefined) patch.title = title;
      if (content !== undefined) patch.content = content;
      if (isShared !== undefined) patch.is_shared = isShared;
      if (mediaUrl !== undefined) patch.media_url = mediaUrl;
      if (mediaType !== undefined) patch.media_type = mediaType;
      if (mediaItems !== undefined) {
        patch.media_items = (mediaItems && mediaItems.length > 0 ? (mediaItems as never) : null);
        // Keep mirror columns in sync if caller didn't override
        if (mediaUrl === undefined) patch.media_url = mediaItems?.[0]?.url ?? null;
        if (mediaType === undefined) patch.media_type = mediaItems?.[0]?.type ?? null;
      }
      if (blocks !== undefined) patch.blocks = (blocks as never) ?? null;
      const { error } = await supabase
        .from("journal_entries")
        .update(patch)
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["entries"] });
      queryClient.invalidateQueries({ queryKey: ["folder-entries"] });
      queryClient.invalidateQueries({ queryKey: ["media-entries"] });
      queryClient.invalidateQueries({ queryKey: ["favorite-entries"] });
      queryClient.invalidateQueries({ queryKey: ["entry-counts"] });
    },
  });
};

export const useSearchEntries = (searchTerm: string) => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["search-entries", searchTerm],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("journal_entries")
        .select("*")
        .ilike("content", `%${searchTerm}%`)
        .order("created_at", { ascending: false })
        .limit(50);

      if (error) throw error;
      return data as JournalEntry[];
    },
    enabled: !!user && searchTerm.length >= 2,
  });
};

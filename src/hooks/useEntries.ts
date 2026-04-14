import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";
import type { Database } from "@/integrations/supabase/types";

type EntryType = Database["public"]["Enums"]["entry_type"];
type JournalEntry = Database["public"]["Tables"]["journal_entries"]["Row"];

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
        .not("media_url", "is", null)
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

export const useStreak = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["streak"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("journal_entries")
        .select("created_at")
        .order("created_at", { ascending: false });

      if (error) throw error;

      const dates = new Set(
        (data || []).map((e) => new Date(e.created_at).toDateString())
      );

      let streak = 0;
      const d = new Date();
      // Check if today has entry
      if (dates.has(d.toDateString())) {
        streak = 1;
        d.setDate(d.getDate() - 1);
      } else {
        // Check yesterday
        d.setDate(d.getDate() - 1);
        if (!dates.has(d.toDateString())) return 0;
      }

      while (dates.has(d.toDateString())) {
        streak++;
        d.setDate(d.getDate() - 1);
      }

      return streak;
    },
    enabled: !!user,
  });
};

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
      tags,
    }: {
      entryType: EntryType;
      content: string;
      mood?: string;
      isShared?: boolean;
      title?: string;
      mediaUrl?: string;
      mediaType?: string;
      tags?: string[];
    }) => {
      if (!user) throw new Error("Not authenticated");

      const { data, error } = await supabase
        .from("journal_entries")
        .insert({
          user_id: user.id,
          entry_type: entryType,
          content,
          mood: mood || null,
          is_shared: isShared,
          title: title || null,
          media_url: mediaUrl || null,
          media_type: mediaType || null,
          tags: tags || null,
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

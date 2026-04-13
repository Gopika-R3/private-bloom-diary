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

export const useCreateEntry = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      entryType,
      content,
      mood,
      isShared = false,
    }: {
      entryType: EntryType;
      content: string;
      mood?: string;
      isShared?: boolean;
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
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["entries"] });
      queryClient.invalidateQueries({ queryKey: ["entry-counts"] });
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
    },
  });
};

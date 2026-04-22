import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";

export type Folder = {
  id: string;
  user_id: string;
  name: string;
  emoji: string | null;
  template_key: string | null;
  is_auto: boolean;
  created_at: string;
};

export const useFolders = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["folders", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("journal_folders")
        .select("*")
        .order("is_auto", { ascending: false })
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data || []) as Folder[];
    },
    enabled: !!user,
  });
};

export const useCreateFolder = () => {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { name: string; emoji?: string; template_key?: string; is_auto?: boolean }) => {
      if (!user) throw new Error("Not signed in");
      const { data, error } = await supabase
        .from("journal_folders")
        .insert({
          user_id: user.id,
          name: input.name,
          emoji: input.emoji || "📁",
          template_key: input.template_key || null,
          is_auto: !!input.is_auto,
        })
        .select()
        .single();
      if (error) throw error;
      return data as Folder;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["folders"] }),
  });
};

export const useDeleteFolder = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("journal_folders").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["folders"] });
      qc.invalidateQueries({ queryKey: ["entries"] });
    },
  });
};

/**
 * Make sure a folder exists for the given template (auto-folder).
 * Returns the folder id.
 */
export const ensureTemplateFolder = async (
  userId: string,
  templateKey: string,
  name: string,
  emoji: string
): Promise<string> => {
  // Try find existing
  const { data: existing } = await supabase
    .from("journal_folders")
    .select("id")
    .eq("user_id", userId)
    .eq("template_key", templateKey)
    .maybeSingle();
  if (existing?.id) return existing.id;

  const { data, error } = await supabase
    .from("journal_folders")
    .insert({ user_id: userId, name, emoji, template_key: templateKey, is_auto: true })
    .select("id")
    .single();
  if (error) throw error;
  return data.id;
};
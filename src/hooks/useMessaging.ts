import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";
import { useEffect } from "react";
import { toast } from "sonner";

export type Conversation = {
  id: string;
  is_group: boolean;
  name: string | null;
  created_by: string;
  updated_at: string;
  theme?: string;
  members: { user_id: string; display_name: string | null }[];
  last_message?: { content: string | null; created_at: string; sender_id: string } | null;
};

export type Message = {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string | null;
  media_url: string | null;
  reply_to_story_id: string | null;
  created_at: string;
  kind?: string;
  viewed_by?: string[];
  media_type?: string | null;
};

export const useConversations = () => {
  const { user } = useAuth();
  const qc = useQueryClient();

  // Realtime invalidation on new messages
  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel("messages-realtime")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, () => {
        qc.invalidateQueries({ queryKey: ["conversations"] });
        qc.invalidateQueries({ queryKey: ["messages"] });
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user, qc]);

  return useQuery({
    queryKey: ["conversations", user?.id],
    queryFn: async () => {
      if (!user) return [];
      // 1. Get convs I'm a member of
      const { data: myMembers, error: e1 } = await supabase
        .from("conversation_members")
        .select("conversation_id")
        .eq("user_id", user.id);
      if (e1) throw e1;
      const convIds = (myMembers || []).map((m) => m.conversation_id);
      if (convIds.length === 0) return [];

      // 2. Conversations
      const { data: convs, error: e2 } = await supabase
        .from("conversations")
        .select("*")
        .in("id", convIds)
        .order("updated_at", { ascending: false });
      if (e2) throw e2;

      // 3. All members
      const { data: members } = await supabase
        .from("conversation_members")
        .select("conversation_id, user_id")
        .in("conversation_id", convIds);

      const otherIds = Array.from(new Set((members || []).map((m) => m.user_id)));
      const { data: profs } = await supabase
        .from("profiles")
        .select("user_id, display_name")
        .in("user_id", otherIds);
      const profMap = new Map((profs || []).map((p) => [p.user_id, p.display_name]));

      // 4. Last message per conversation
      const { data: lastMsgs } = await supabase
        .from("messages")
        .select("conversation_id, content, created_at, sender_id")
        .in("conversation_id", convIds)
        .order("created_at", { ascending: false });
      const lastMap = new Map<string, any>();
      (lastMsgs || []).forEach((m) => {
        if (!lastMap.has(m.conversation_id)) lastMap.set(m.conversation_id, m);
      });

      return (convs || []).map((c) => ({
        ...c,
        members: (members || [])
          .filter((m) => m.conversation_id === c.id)
          .map((m) => ({ user_id: m.user_id, display_name: profMap.get(m.user_id) || null })),
        last_message: lastMap.get(c.id) || null,
      })) as Conversation[];
    },
    enabled: !!user,
  });
};

export const useMessages = (conversationId: string | null) => {
  const qc = useQueryClient();
  useEffect(() => {
    if (!conversationId) return;
    const ch = supabase
      .channel(`msg-${conversationId}`)
      .on("postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${conversationId}` },
        () => qc.invalidateQueries({ queryKey: ["messages", conversationId] })
      )
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [conversationId, qc]);

  return useQuery({
    queryKey: ["messages", conversationId],
    queryFn: async () => {
      if (!conversationId) return [];
      const { data, error } = await supabase
        .from("messages")
        .select("*")
        .eq("conversation_id", conversationId)
        .order("created_at", { ascending: true })
        .limit(500);
      if (error) throw error;
      return (data as Message[]) || [];
    },
    enabled: !!conversationId,
  });
};

export const useSendMessage = () => {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      conversation_id: string;
      content?: string;
      reply_to_story_id?: string;
      kind?: "text" | "voice" | "snap" | "gif" | "sticker";
      media_url?: string;
      media_type?: string;
    }) => {
      if (!user) throw new Error("Not signed in");
      const { error } = await supabase.from("messages").insert({
        conversation_id: input.conversation_id,
        sender_id: user.id,
        content: input.content ?? null,
        reply_to_story_id: input.reply_to_story_id,
        kind: input.kind ?? "text",
        media_url: input.media_url ?? null,
        media_type: input.media_type ?? null,
      });
      if (error) throw error;
      // Bump conversation updated_at
      await supabase.from("conversations").update({ updated_at: new Date().toISOString() }).eq("id", input.conversation_id);
    },
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ["messages", vars.conversation_id] });
      qc.invalidateQueries({ queryKey: ["conversations"] });
      qc.invalidateQueries({ queryKey: ["friend-streak", vars.conversation_id] });
    },
  });
};

export const useShareAboutToFriend = () => {
  const { user } = useAuth();
  const openDM = useOpenDM();
  const send = useSendMessage();

  return useMutation({
    mutationFn: async (friendUserId: string) => {
      if (!user) throw new Error("Not signed in");
      const { data: profile, error } = await supabase
        .from("profiles")
        .select("display_name, bio, profile_answers")
        .eq("user_id", user.id)
        .maybeSingle();
      if (error) throw error;

      const answers = (profile?.profile_answers as Record<string, string>) || {};
      const answerLines = Object.entries(answers)
        .filter(([, value]) => value?.trim())
        .slice(0, 12)
        .map(([key, value]) => `• ${key.replaceAll("_", " ")}: ${value}`);
      const content = [
        `💫 About ${profile?.display_name || "me"}`,
        profile?.bio ? `“${profile.bio}”` : "",
        ...answerLines,
      ]
        .filter(Boolean)
        .join("\n");

      const conversationId = await openDM.mutateAsync(friendUserId);
      await send.mutateAsync({ conversation_id: conversationId, content });
      return conversationId;
    },
  });
};

/** Mark a snap as viewed by current user (appends to viewed_by uuid[]) */
export const useMarkSnapViewed = () => {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { id: string; conversation_id: string; viewed_by: string[] }) => {
      if (!user) return;
      if (input.viewed_by.includes(user.id)) return;
      const next = [...input.viewed_by, user.id];
      await supabase.from("messages").update({ viewed_by: next }).eq("id", input.id);
    },
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ["messages", vars.conversation_id] });
    },
  });
};

export const useUpdateConversationTheme = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { conversation_id: string; theme: string }) => {
      const { error } = await supabase
        .from("conversations")
        .update({ theme: input.theme })
        .eq("id", input.conversation_id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["conversations"] }),
  });
};

/**
 * Global notifier — toasts when a message arrives in any conversation
 * the current user is a member of (and they didn't send it themselves).
 * Mount once near the app root.
 */
export const useCircleMessageNotifier = (opts?: { activeConversationId?: string | null }) => {
  const { user } = useAuth();
  const qc = useQueryClient();

  useEffect(() => {
    if (!user) return;
    let convIds: Set<string> = new Set();

    const refreshConvIds = async () => {
      const { data } = await supabase
        .from("conversation_members")
        .select("conversation_id")
        .eq("user_id", user.id);
      convIds = new Set((data || []).map((r) => r.conversation_id));
    };
    refreshConvIds();

    const channel = supabase
      .channel("global-msg-notifier")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages" },
        async (payload) => {
          const m = payload.new as any;
          if (!m || m.sender_id === user.id) return;
          if (!convIds.has(m.conversation_id)) {
            await refreshConvIds();
            if (!convIds.has(m.conversation_id)) return;
          }
          if (opts?.activeConversationId === m.conversation_id) return;

          // Resolve sender display name
          const { data: prof } = await supabase
            .from("profiles")
            .select("display_name")
            .eq("user_id", m.sender_id)
            .maybeSingle();
          const name = prof?.display_name || "Someone";
          const preview = (m.content || "sent a message").toString().slice(0, 80);
          toast(`${name} 💬`, { description: preview });
          qc.invalidateQueries({ queryKey: ["conversations"] });
        }
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "conversation_members", filter: `user_id=eq.${user.id}` },
        () => refreshConvIds()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, opts?.activeConversationId]);
};

// Find or create a 1-on-1 conversation with a friend
export const useOpenDM = () => {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (otherUserId: string): Promise<string> => {
      if (!user) throw new Error("Not signed in");

      // Find existing 1-on-1 convs where I am a member, then check if other is also a member
      const { data: myConvs } = await supabase
        .from("conversation_members")
        .select("conversation_id")
        .eq("user_id", user.id);
      const myIds = (myConvs || []).map((c) => c.conversation_id);
      if (myIds.length > 0) {
        const { data: theirs } = await supabase
          .from("conversation_members")
          .select("conversation_id")
          .eq("user_id", otherUserId)
          .in("conversation_id", myIds);
        const shared = (theirs || []).map((t) => t.conversation_id);
        if (shared.length > 0) {
          // Make sure it's a 1-on-1 (not group)
          const { data: convs } = await supabase
            .from("conversations")
            .select("id, is_group")
            .in("id", shared);
          const dm = (convs || []).find((c) => !c.is_group);
          if (dm) return dm.id;
        }
      }

      // Create new — generate id client-side so we don't need SELECT-after-INSERT
      const newId = crypto.randomUUID();
      const { error: e1 } = await supabase
        .from("conversations")
        .insert({ id: newId, is_group: false, created_by: user.id });
      if (e1) throw e1;
      // Add self first (RLS allows self-add), then the friend (allowed because creator is me)
      const { error: e2a } = await supabase.from("conversation_members").insert({ conversation_id: newId, user_id: user.id });
      if (e2a) throw e2a;
      const { error: e2b } = await supabase.from("conversation_members").insert({ conversation_id: newId, user_id: otherUserId });
      if (e2b) throw e2b;
      return newId;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["conversations"] }),
  });
};

export const useCreateGroup = () => {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { name: string; memberIds: string[] }): Promise<string> => {
      if (!user) throw new Error("Not signed in");
      const newId = crypto.randomUUID();
      const { error: e1 } = await supabase
        .from("conversations")
        .insert({ id: newId, is_group: true, name: input.name, created_by: user.id });
      if (e1) throw e1;
      // Self first, then others
      const { error: e2a } = await supabase.from("conversation_members").insert({ conversation_id: newId, user_id: user.id });
      if (e2a) throw e2a;
      if (input.memberIds.length > 0) {
        const { error: e2b } = await supabase
          .from("conversation_members")
          .insert(input.memberIds.map((id) => ({ conversation_id: newId, user_id: id })));
        if (e2b) throw e2b;
      }
      return newId;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["conversations"] }),
  });
};

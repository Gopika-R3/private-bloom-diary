import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function toPath(s: string): string | null {
  if (!s) return null;
  if (s.startsWith("http")) {
    const i = s.indexOf("/media/");
    return i >= 0 ? decodeURIComponent(s.slice(i + "/media/".length).split("?")[0]) : null;
  }
  return s;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;

    const authHeader = req.headers.get("Authorization") || "";
    const userClient = createClient(SUPABASE_URL, ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user } } = await userClient.auth.getUser();
    if (!user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json().catch(() => ({}));
    const inputs: string[] = Array.isArray(body?.paths)
      ? body.paths
      : Array.isArray(body?.urls) ? body.urls : [];
    const paths = Array.from(new Set(inputs.map(toPath).filter((p): p is string => !!p)));
    if (paths.length === 0) {
      return new Response(JSON.stringify({ urls: {} }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const admin = createClient(SUPABASE_URL, SERVICE_KEY);
    const result: Record<string, string | null> = {};

    // Pre-compute mutual-friend ids of caller
    const { data: friends } = await admin
      .from("circles")
      .select("following_id")
      .eq("follower_id", user.id)
      .eq("status", "accepted");
    const followsBack = new Set<string>();
    if (friends && friends.length) {
      const ids = friends.map((f: any) => f.following_id);
      const { data: backs } = await admin
        .from("circles")
        .select("follower_id")
        .in("follower_id", ids)
        .eq("following_id", user.id)
        .eq("status", "accepted");
      (backs || []).forEach((b: any) => followsBack.add(b.follower_id));
    }
    const isMutual = (otherId: string) => followsBack.has(otherId);

    for (const path of paths) {
      const ownerId = path.split("/")[0];
      let allowed = false;

      if (ownerId === user.id) {
        allowed = true;
      } else if (isMutual(ownerId)) {
        // Mutual: allow if a story / shared entry / avatar references it, or message in shared conv.
        // Media references may be stored as either the bare storage path ("uid/file.png")
        // or a legacy full URL containing "/media/uid/file.png".
        const [storyRef, sharedEntryRef, avatarRef, msgRef] = await Promise.all([
          admin.from("stories").select("id").eq("user_id", ownerId)
            .or(`media_url.eq.${path},media_url.ilike.%/media/${path}`).limit(1).maybeSingle(),
          admin.from("journal_entries").select("id").eq("user_id", ownerId).eq("is_shared", true)
            .or(`media_url.eq.${path},media_url.ilike.%/media/${path},media_items::text.ilike.%${path}%`).limit(1).maybeSingle(),
          admin.from("profiles").select("user_id").eq("user_id", ownerId)
            .or(`avatar_url.eq.${path},avatar_url.ilike.%/media/${path}`).limit(1).maybeSingle(),
          admin.from("messages").select("conversation_id").eq("sender_id", ownerId)
            .or(`media_url.eq.${path},media_url.ilike.%/media/${path}`).limit(5),
        ]);
        if (storyRef.data || sharedEntryRef.data || avatarRef.data) {
          allowed = true;
        } else if (msgRef.data && msgRef.data.length) {
          // Verify caller is a member of one of those conversations
          const convIds = msgRef.data.map((m: any) => m.conversation_id);
          const { data: mem } = await admin.from("conversation_members")
            .select("conversation_id").eq("user_id", user.id).in("conversation_id", convIds).limit(1);
          if (mem && mem.length) allowed = true;
        }
      }

      if (!allowed) {
        result[path] = null;
        continue;
      }

      const { data: signed } = await admin.storage.from("media").createSignedUrl(path, 60 * 60);
      result[path] = signed?.signedUrl ?? null;
    }

    return new Response(JSON.stringify({ urls: result }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("sign-media error", e);
    return new Response(JSON.stringify({ error: "Internal error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
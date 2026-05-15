import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function pathFromUrl(s: string | null | undefined): string | null {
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

    // Require an authenticated admin user
    const userClient = createClient(SUPABASE_URL, ANON_KEY, {
      global: { headers: { Authorization: req.headers.get("Authorization") || "" } },
    });
    const { data: { user } } = await userClient.auth.getUser();
    if (!user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const admin = createClient(SUPABASE_URL, SERVICE_KEY);

    const { data: roles } = await admin.from("user_roles").select("role").eq("user_id", user.id);
    const isAdmin = (roles || []).some((r: any) => r.role === "admin");
    if (!isAdmin) {
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 1) Collect all referenced storage paths
    const refs = new Set<string>();
    const addRef = (s: string | null | undefined) => {
      const p = pathFromUrl(s);
      if (p) refs.add(p);
    };

    const [entries, stories, messages, profiles] = await Promise.all([
      admin.from("journal_entries").select("media_url, media_items"),
      admin.from("stories").select("media_url"),
      admin.from("messages").select("media_url"),
      admin.from("profiles").select("avatar_url"),
    ]);
    (entries.data || []).forEach((r: any) => {
      addRef(r.media_url);
      if (Array.isArray(r.media_items)) r.media_items.forEach((it: any) => addRef(it?.url));
    });
    (stories.data || []).forEach((r: any) => addRef(r.media_url));
    (messages.data || []).forEach((r: any) => addRef(r.media_url));
    (profiles.data || []).forEach((r: any) => addRef(r.avatar_url));

    // 2) List all storage objects in media bucket (paginate by user folders)
    // Strategy: list root prefixes (user folders), then list each folder's files.
    const { data: rootList } = await admin.storage.from("media").list("", { limit: 1000 });
    const folders = (rootList || []).filter((e) => !e.metadata).map((e) => e.name);

    const orphans: string[] = [];
    for (const folder of folders) {
      let offset = 0;
      const PAGE = 1000;
      // eslint-disable-next-line no-constant-condition
      while (true) {
        const { data: files } = await admin.storage.from("media").list(folder, { limit: PAGE, offset });
        const list = files || [];
        for (const f of list) {
          if (!f.metadata) continue; // skip subfolders
          const fullPath = `${folder}/${f.name}`;
          if (!refs.has(fullPath)) orphans.push(fullPath);
        }
        if (list.length < PAGE) break;
        offset += PAGE;
      }
    }

    let deleted = 0;
    if (orphans.length > 0) {
      // delete in batches of 100
      for (let i = 0; i < orphans.length; i += 100) {
        const batch = orphans.slice(i, i + 100);
        const { error } = await admin.storage.from("media").remove(batch);
        if (!error) deleted += batch.length;
      }
    }

    return new Response(JSON.stringify({ scanned: refs.size, orphans: orphans.length, deleted }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("cleanup-orphan-media error", e);
    return new Response(JSON.stringify({ error: "Internal error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
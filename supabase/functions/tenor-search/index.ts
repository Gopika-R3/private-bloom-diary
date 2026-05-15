import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  try {
    // Require an authenticated user
    const sb = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } } }
    );
    const { data: { user } } = await sb.auth.getUser();
    if (!user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const url = new URL(req.url);
    const q = (url.searchParams.get("q") || "").trim().slice(0, 80);
    const limit = Math.min(parseInt(url.searchParams.get("limit") || "24", 10) || 24, 50);
    const key = Deno.env.get("GIPHY_API_KEY") || Deno.env.get("TENOR_API_KEY");
    if (!key) {
      return new Response(JSON.stringify({ error: "Missing GIPHY_API_KEY" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const endpoint = q
      ? `https://api.giphy.com/v1/gifs/search?api_key=${key}&q=${encodeURIComponent(q)}&limit=${limit}&rating=pg-13&lang=en`
      : `https://api.giphy.com/v1/gifs/trending?api_key=${key}&limit=${limit}&rating=pg-13`;
    const res = await fetch(endpoint);
    if (!res.ok) {
      console.error("giphy upstream error:", res.status, await res.text().catch(() => ""));
      return new Response(JSON.stringify({ error: "GIF service unavailable" }), {
        status: 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const json = await res.json();
    const results = ((json.data as any[]) || []).map((g) => ({
      id: g.id,
      preview: g.images?.fixed_width_small?.url || g.images?.preview_gif?.url || g.images?.fixed_width?.url,
      full: g.images?.original?.url || g.images?.fixed_width?.url,
      alt: g.title || "GIF",
    }));
    return new Response(JSON.stringify({ results }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
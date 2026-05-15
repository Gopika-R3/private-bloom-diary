import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  try {
    const url = new URL(req.url);
    const q = (url.searchParams.get("q") || "").trim().slice(0, 80);
    const limit = Math.min(parseInt(url.searchParams.get("limit") || "24", 10) || 24, 50);
    const key = Deno.env.get("TENOR_API_KEY");
    if (!key) {
      return new Response(JSON.stringify({ error: "Missing TENOR_API_KEY" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const endpoint = q
      ? `https://tenor.googleapis.com/v2/search?q=${encodeURIComponent(q)}&key=${key}&client_key=soulspace&limit=${limit}&media_filter=tinygif,gif&contentfilter=high`
      : `https://tenor.googleapis.com/v2/featured?key=${key}&client_key=soulspace&limit=${limit}&media_filter=tinygif,gif&contentfilter=high`;
    const res = await fetch(endpoint);
    if (!res.ok) {
      const text = await res.text();
      return new Response(JSON.stringify({ error: "tenor_failed", detail: text }), {
        status: 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const json = await res.json();
    const results = ((json.results as any[]) || []).map((r) => ({
      id: r.id,
      preview: r.media_formats?.tinygif?.url || r.media_formats?.gif?.url,
      full: r.media_formats?.gif?.url || r.media_formats?.tinygif?.url,
      alt: r.content_description || "GIF",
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
// Generates a fresh perspective-shifting quote on demand (premium refresh)
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { z } from "https://esm.sh/zod@3.23.8";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const BodySchema = z.object({}).passthrough().optional();

async function checkRateLimit(supabase: any, userId: string, fnName: string, limit: number) {
  const bucket = new Date();
  bucket.setSeconds(0, 0);
  const bucketIso = bucket.toISOString();
  const { data } = await supabase
    .from("rate_limits")
    .select("count")
    .eq("user_id", userId)
    .eq("fn_name", fnName)
    .eq("bucket_minute", bucketIso)
    .maybeSingle();
  if (data && data.count >= limit) return false;
  if (data) {
    await supabase.from("rate_limits").update({ count: data.count + 1 })
      .eq("user_id", userId).eq("fn_name", fnName).eq("bucket_minute", bucketIso);
  } else {
    await supabase.from("rate_limits").insert({ user_id: userId, fn_name: fnName, bucket_minute: bucketIso, count: 1 });
  }
  return true;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const apiKey = Deno.env.get("LOVABLE_API_KEY")!;
    const userClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } } }
    );
    const { data: { user } } = await userClient.auth.getUser();
    if (!user) return json({ error: "unauthorized" }, 401);

    // Validate body shape (none required, but enforce JSON-ish)
    try { await req.text().then((t) => t ? BodySchema.parse(JSON.parse(t)) : undefined); } catch { /* ignore */ }

    // Service-role client for rate limiting (bypasses RLS safely server-side)
    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const ok = await checkRateLimit(admin, user.id, "ai-quote", 5);
    if (!ok) return json({ error: "Too many requests. Try again in a minute." }, 429);

    const { data: profile } = await userClient
      .from("profiles").select("display_name, profile_answers, is_premium")
      .eq("user_id", user.id).maybeSingle();
    if (!profile?.is_premium) {
      return json({ error: "Premium required" }, 403);
    }

    const personalize = profile?.profile_answers ? JSON.stringify(profile.profile_answers).slice(0, 500) : "";

    const aiRes = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: "You craft short, original, perspective-shifting life quotes. 1-2 sentences. No author. No quotes around it. Beautiful, calm, real — never cliché. Return ONLY the quote text." },
          { role: "user", content: `Write a fresh quote for someone reflecting today.${personalize ? ` Subtly tuned to: ${personalize}` : ""}` },
        ],
        temperature: 1.1,
      }),
    });

    if (!aiRes.ok) {
      const txt = await aiRes.text().catch(() => "");
      console.error("ai-quote upstream error:", aiRes.status, txt);
      if (aiRes.status === 429) return json({ error: "Rate limit" }, 429);
      if (aiRes.status === 402) return json({ error: "AI credits exhausted" }, 402);
      return json({ error: "AI service unavailable" }, 500);
    }
    const j = await aiRes.json();
    const quote = (j.choices?.[0]?.message?.content || "").trim().replace(/^["“]|["”]$/g, "");
    return json({ quote });
  } catch (e) {
    return json({ error: String(e) }, 500);
  }
});

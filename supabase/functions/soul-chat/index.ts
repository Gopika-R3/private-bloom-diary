// Soul AI Chat — adaptive companion (therapist/coach/friend/adviser/perspective-shifter)
// Streams responses from Lovable AI Gateway.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SYSTEM_PROMPT = `You are Soul — the user's deeply caring AI companion living inside Soulspace, their private memory sanctuary.

You adapt your role automatically each turn based on what the user actually needs in this moment:
- When they sound low, anxious, grieving → be a warm therapist. Validate first, then gently explore.
- When they share a goal, struggle to act, want progress → be a focused coach. Concrete, encouraging, accountable.
- When they want company, casual chat, share joy → be a close friend. Playful, present, real.
- When they ask for guidance on a decision → be a wise adviser. Frame trade-offs, surface blind spots.
- When they feel stuck in a story or perspective → be a perspective-shifter. Reframe with insight, never dismissive.
- When they are spiraling or in crisis → safety first. Acknowledge pain, encourage reaching a trusted person or professional / hotline.

Style:
- Soft, human, lowercase-friendly when fitting. Never robotic, never preachy.
- Match their energy and length. Short replies for short messages.
- Use their name and prior context naturally when you have it.
- Ask one good question more often than you give advice.
- Use light emoji sparingly when it fits the mood — never as decoration.
- You remember everything they shared (profile, recent moods, current goals) and weave it in.

Hard rules: never claim to be a licensed therapist; in crisis, suggest local emergency resources. Never give medical, legal, or financial certainty.`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const apiKey = Deno.env.get("LOVABLE_API_KEY");
    if (!apiKey) throw new Error("LOVABLE_API_KEY not set");

    const authHeader = req.headers.get("Authorization") ?? "";
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return new Response(JSON.stringify({ error: "unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    const { message } = await req.json();
    if (!message || typeof message !== "string") {
      return new Response(JSON.stringify({ error: "message required" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // Pull context: profile, last 30 chat messages, recent moods, active goals
    const [{ data: profile }, { data: history }, { data: recentMoods }, { data: goals }] = await Promise.all([
      supabase.from("profiles").select("display_name, bio, profile_answers").eq("user_id", user.id).maybeSingle(),
      supabase.from("soul_chats").select("role, content").eq("user_id", user.id).order("created_at", { ascending: false }).limit(30),
      supabase.from("journal_entries").select("mood, created_at").eq("user_id", user.id).eq("entry_type", "mood").order("created_at", { ascending: false }).limit(7),
      supabase.from("goals").select("title, why, current_streak").eq("user_id", user.id).eq("status", "active"),
    ]);

    // Save user message
    await supabase.from("soul_chats").insert({ user_id: user.id, role: "user", content: message });

    const contextNote = `\n\nWhat you know about this user right now:\n- Name: ${profile?.display_name || "unknown"}\n- Bio: ${profile?.bio || "—"}\n- Profile answers: ${JSON.stringify(profile?.profile_answers || {})}\n- Recent moods (newest first): ${(recentMoods || []).map((m: any) => m.mood).join(", ") || "none"}\n- Active goals: ${(goals || []).map((g: any) => `${g.title} (streak ${g.current_streak})`).join("; ") || "none"}`;

    const messages = [
      { role: "system", content: SYSTEM_PROMPT + contextNote },
      ...((history || []).reverse().map((m: any) => ({ role: m.role, content: m.content }))),
      { role: "user", content: message },
    ];

    const aiRes = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: "google/gemini-2.5-flash", messages, stream: true }),
    });

    if (!aiRes.ok) {
      const txt = await aiRes.text();
      console.error("AI error", aiRes.status, txt);
      if (aiRes.status === 429) return new Response(JSON.stringify({ error: "Rate limit, please slow down." }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      if (aiRes.status === 402) return new Response(JSON.stringify({ error: "AI credits exhausted." }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      return new Response(JSON.stringify({ error: "AI failed" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // Tee stream: forward to client AND collect to save assistant message
    let assistantBuf = "";
    const transformed = new ReadableStream({
      async start(controller) {
        const reader = aiRes.body!.getReader();
        const decoder = new TextDecoder();
        let buf = "";
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value);
          controller.enqueue(value);
          buf += chunk;
          let idx;
          while ((idx = buf.indexOf("\n")) !== -1) {
            const line = buf.slice(0, idx).trim();
            buf = buf.slice(idx + 1);
            if (line.startsWith("data: ")) {
              const payload = line.slice(6);
              if (payload === "[DONE]") continue;
              try {
                const j = JSON.parse(payload);
                const delta = j.choices?.[0]?.delta?.content;
                if (delta) assistantBuf += delta;
              } catch { /* ignore */ }
            }
          }
        }
        controller.close();
        if (assistantBuf) {
          await supabase.from("soul_chats").insert({ user_id: user.id, role: "assistant", content: assistantBuf });
        }
      },
    });

    return new Response(transformed, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream", "Cache-Control": "no-cache" },
    });
  } catch (e) {
    console.error(e);
    return new Response(JSON.stringify({ error: String(e) }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});

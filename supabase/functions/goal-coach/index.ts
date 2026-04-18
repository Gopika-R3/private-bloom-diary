// Reflects on a goal check-in, detects milestones, awards XP/gems, updates streak.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const apiKey = Deno.env.get("LOVABLE_API_KEY")!;
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } } }
    );
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return new Response(JSON.stringify({ error: "unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    const { goal_id, content, media_url, mood } = await req.json();
    if (!goal_id || !content) return new Response(JSON.stringify({ error: "goal_id and content required" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    const { data: goal } = await supabase.from("goals").select("*").eq("id", goal_id).eq("user_id", user.id).maybeSingle();
    if (!goal) return new Response(JSON.stringify({ error: "goal not found" }), { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    // Streak math
    const today = new Date().toISOString().slice(0, 10);
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    let newStreak = 1;
    if (goal.last_checkin_date === today) newStreak = goal.current_streak;
    else if (goal.last_checkin_date === yesterday) newStreak = (goal.current_streak || 0) + 1;

    // Milestone detection
    let milestone: string | null = null;
    if (newStreak === 7) milestone = "week_one";
    else if (newStreak === 30) milestone = "month_one";
    else if (newStreak === 100) milestone = "century";
    else if (/breakthrough|finally|did it|huge step|proud/i.test(content)) milestone = "breakthrough";

    const baseXp = 15;
    const bonusXp = milestone ? 50 : 0;
    const totalXp = baseXp + bonusXp;
    const gems = milestone ? 5 : 1;

    // AI reflection
    const aiRes = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: "You are Soul — a warm coach reflecting on a single goal check-in. Reply in 2-3 sentences. Validate effort, name what you noticed, and give one tiny actionable nudge for tomorrow. No lists, no headers, just human warmth." },
          { role: "user", content: `Goal: ${goal.title}\nWhy: ${goal.why || "—"}\nCurrent streak: ${newStreak} day(s)\nMood today: ${mood || "—"}${milestone ? `\nMILESTONE: ${milestone}` : ""}\n\nToday's check-in:\n${content}` },
        ],
      }),
    });
    let reflection = "Proud of you for showing up today. 🌱";
    if (aiRes.ok) {
      const j = await aiRes.json();
      reflection = (j.choices?.[0]?.message?.content || reflection).trim();
    }

    // Insert check-in
    await supabase.from("goal_checkins").insert({
      goal_id, user_id: user.id, content, media_url, mood,
      ai_reflection: reflection, xp_awarded: totalXp, milestone,
    });

    // Update goal streak
    await supabase.from("goals").update({
      current_streak: newStreak,
      longest_streak: Math.max(goal.longest_streak || 0, newStreak),
      last_checkin_date: today,
    }).eq("id", goal_id);

    // Award XP
    await supabase.from("user_xp").upsert({
      user_id: user.id,
      xp: totalXp, gems, week_xp: totalXp,
    }, { onConflict: "user_id", ignoreDuplicates: false });
    // The trigger on entries handles xp incrementally; for goals do an explicit increment via rpc-like update:
    await supabase.rpc("noop_if_missing").catch(() => {});
    // Fallback: read then add
    const { data: cur } = await supabase.from("user_xp").select("xp, gems, week_xp").eq("user_id", user.id).maybeSingle();
    if (cur) {
      await supabase.from("user_xp").update({
        xp: (cur.xp || 0) + totalXp,
        gems: (cur.gems || 0) + gems,
        week_xp: (cur.week_xp || 0) + totalXp,
      }).eq("user_id", user.id);
    }

    return new Response(JSON.stringify({ reflection, xp: totalXp, gems, streak: newStreak, milestone }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});

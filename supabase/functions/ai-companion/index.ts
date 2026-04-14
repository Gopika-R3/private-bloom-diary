import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { content, entryType, mood } = await req.json();

    const systemPrompt = `You are a warm, empathetic companion inside a personal journal app called Soulspace. 
The user just wrote a journal entry. Respond with genuine warmth, understanding, and gentle insight.
Keep your response under 2-3 sentences. Use a soft, caring tone — like a best friend who truly listens.
Don't be preachy or give unsolicited advice. Just acknowledge their feelings and make them feel seen.
If the mood is sad or low, be extra gentle. If happy, celebrate with them.
Add one relevant emoji at the end. Never start with "I".`;

    const userMessage = `Entry type: ${entryType}${mood ? `, Mood: ${mood}` : ""}
Their entry: "${content}"`;

    const response = await fetch("https://tnziiraxtoftirnxswrf.supabase.co/functions/v1/ai-gateway", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": req.headers.get("Authorization") || "",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-lite",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userMessage },
        ],
      }),
    });

    const data = await response.json();
    const aiResponse = data.choices?.[0]?.message?.content || "Your words matter. Thank you for sharing. 💜";

    return new Response(JSON.stringify({ response: aiResponse }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(JSON.stringify({ response: "Your feelings are valid. Thank you for writing today. 🌸" }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export const useAiCompanion = () => {
  const [response, setResponse] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const getResponse = async (content: string, entryType: string, mood?: string) => {
    if (!content || content.length < 5) return;
    
    setLoading(true);
    setResponse(null);

    try {
      const { data, error } = await supabase.functions.invoke("ai-companion", {
        body: { content, entryType, mood },
      });

      if (error) throw error;
      setResponse(data.response);
      return data.response;
    } catch {
      const fallbacks = [
        "Your words carry so much meaning. Thank you for sharing this moment. 🌸",
        "Every entry is a step toward knowing yourself better. 💜",
        "This is your safe space, and you filled it beautifully today. ✨",
      ];
      const fallback = fallbacks[Math.floor(Math.random() * fallbacks.length)];
      setResponse(fallback);
      return fallback;
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setResponse(null);
    setLoading(false);
  };

  return { response, loading, getResponse, reset };
};

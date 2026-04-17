import { useState } from "react";
import { Sparkles, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface Props {
  content: string;
  mood?: string | null;
  entryType?: string;
  compact?: boolean;
}

const AICompanion = ({ content, mood, entryType, compact }: Props) => {
  const [reply, setReply] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const ask = async () => {
    if (!content?.trim()) return;
    setLoading(true);
    setReply(null);
    try {
      const { data, error } = await supabase.functions.invoke("ai-companion", {
        body: { content, mood, entryType },
      });
      if (error) throw error;
      if (data?.error) {
        toast.error(data.error);
        return;
      }
      setReply(data?.reply || "🌿");
    } catch (e: any) {
      toast.error("Soul couldn't reach you right now");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={ask}
        disabled={loading || !content?.trim()}
        className={`inline-flex items-center gap-1.5 rounded-full text-xs font-medium
          gradient-sunset text-primary-foreground shadow-soft hover:shadow-glow transition-all
          disabled:opacity-50 disabled:cursor-not-allowed
          ${compact ? "px-3 py-1" : "px-4 py-1.5"}`}
      >
        {loading ? (
          <Loader2 className="w-3 h-3 animate-spin" />
        ) : (
          <Sparkles className="w-3 h-3" />
        )}
        {loading ? "Soul is reflecting..." : reply ? "Ask Soul again" : "Ask Soul ✨"}
      </button>

      {reply && (
        <div className="glass border border-border/50 rounded-2xl p-4 shadow-soft animate-fade-in-up">
          <div className="flex items-start gap-2">
            <div className="w-7 h-7 rounded-full gradient-sunset flex items-center justify-center shrink-0">
              <Sparkles className="w-3.5 h-3.5 text-primary-foreground" />
            </div>
            <div className="flex-1">
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">Soul</p>
              <p className="text-sm text-foreground leading-relaxed italic">{reply}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AICompanion;

import { useState } from "react";
import { X, Send, Sparkles, Share2 } from "lucide-react";
import MoodSelector from "./MoodSelector";
import { useCreateEntry } from "@/hooks/useEntries";
import { toast } from "sonner";
import type { Database } from "@/integrations/supabase/types";

type EntryType = Database["public"]["Enums"]["entry_type"];

interface QuickEntryProps {
  isOpen: boolean;
  onClose: () => void;
  entryType: string;
}

const entryConfig: Record<string, { placeholder: string; icon: string; color: string }> = {
  stories: { placeholder: "Tell your story...", icon: "📖", color: "bg-blush" },
  thoughts: { placeholder: "What's on your mind...", icon: "💭", color: "bg-lavender" },
  mood: { placeholder: "How was your day...", icon: "🌈", color: "bg-warm-glow" },
  quotes: { placeholder: "A quote that touched your soul...", icon: "✨", color: "bg-sage" },
  dreams: { placeholder: "What did you dream about...", icon: "🌙", color: "bg-sky" },
  highlights: { placeholder: "The best part of today was...", icon: "☀️", color: "bg-warm-glow" },
  lows: { placeholder: "The hardest part was...", icon: "🌧️", color: "bg-muted" },
  posts: { placeholder: "Share something beautiful...", icon: "🦋", color: "bg-blush" },
};

const QuickEntry = ({ isOpen, onClose, entryType }: QuickEntryProps) => {
  const [text, setText] = useState("");
  const [mood, setMood] = useState<string | null>(null);
  const [isShared, setIsShared] = useState(false);
  const createEntry = useCreateEntry();
  const config = entryConfig[entryType] || entryConfig.thoughts;

  if (!isOpen) return null;

  const handleSave = async () => {
    if (!text.trim()) return;

    try {
      await createEntry.mutateAsync({
        entryType: entryType as EntryType,
        content: text,
        mood: mood || undefined,
        isShared,
      });
      toast.success("Saved to your sanctuary ✨");
      setText("");
      setMood(null);
      setIsShared(false);
      onClose();
    } catch (err: any) {
      toast.error(err.message || "Something went wrong");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-foreground/20 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-lg mx-4 mb-4 sm:mb-0 glass border border-border/50 rounded-3xl shadow-glow animate-fade-in-up overflow-hidden">
        <div className={`${config.color} px-6 py-4 flex items-center justify-between`}>
          <div className="flex items-center gap-3">
            <span className="text-2xl">{config.icon}</span>
            <h2 className="font-display text-lg font-semibold text-foreground capitalize">{entryType}</h2>
          </div>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-foreground/10 transition-colors">
            <X className="w-5 h-5 text-foreground" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {entryType === "mood" && <MoodSelector selectedMood={mood} onSelect={setMood} />}

          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={config.placeholder}
            className="w-full h-32 bg-transparent text-foreground placeholder:text-muted-foreground 
              resize-none outline-none font-body text-base leading-relaxed"
            autoFocus
          />

          <div className="flex items-center justify-between pt-2 border-t border-border/50">
            <div className="flex items-center gap-4">
              <button
                onClick={() => setIsShared(!isShared)}
                className={`flex items-center gap-1.5 text-xs font-medium transition-colors
                  ${isShared ? 'text-primary' : 'text-muted-foreground hover:text-foreground'}`}
              >
                <Share2 className="w-3.5 h-3.5" />
                {isShared ? 'Shared with circle' : 'Private'}
              </button>
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <Sparkles className="w-3.5 h-3.5" />
                <span className="text-xs">Your safe space</span>
              </div>
            </div>
            <button
              onClick={handleSave}
              disabled={!text.trim() || createEntry.isPending}
              className="flex items-center gap-2 px-5 py-2.5 rounded-full gradient-sunset 
                text-primary-foreground font-medium text-sm shadow-soft
                hover:shadow-glow transition-all duration-300 
                disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Send className="w-4 h-4" />
              {createEntry.isPending ? "Saving..." : "Save"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default QuickEntry;

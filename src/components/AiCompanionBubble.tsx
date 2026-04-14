import { useState, useEffect } from "react";
import { Sparkles } from "lucide-react";

interface AiCompanionBubbleProps {
  response: string | null;
  loading: boolean;
}

const AiCompanionBubble = ({ response, loading }: AiCompanionBubbleProps) => {
  const [visible, setVisible] = useState(false);
  const [displayText, setDisplayText] = useState("");

  useEffect(() => {
    if (response) {
      setVisible(true);
      // Typewriter effect
      let i = 0;
      setDisplayText("");
      const interval = setInterval(() => {
        if (i < response.length) {
          setDisplayText(response.slice(0, i + 1));
          i++;
        } else {
          clearInterval(interval);
        }
      }, 25);
      return () => clearInterval(interval);
    }
  }, [response]);

  if (!loading && !visible) return null;

  return (
    <div className="animate-fade-in-up">
      <div className="gradient-warm rounded-2xl p-4 space-y-2">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-full gradient-sunset flex items-center justify-center">
            <Sparkles className="w-3 h-3 text-primary-foreground" />
          </div>
          <span className="text-xs font-medium text-muted-foreground">Soulspace</span>
        </div>
        {loading ? (
          <div className="flex gap-1 py-2">
            <div className="w-2 h-2 rounded-full bg-primary/40 animate-pulse" style={{ animationDelay: "0ms" }} />
            <div className="w-2 h-2 rounded-full bg-primary/40 animate-pulse" style={{ animationDelay: "200ms" }} />
            <div className="w-2 h-2 rounded-full bg-primary/40 animate-pulse" style={{ animationDelay: "400ms" }} />
          </div>
        ) : (
          <p className="text-sm text-foreground leading-relaxed font-body italic">
            "{displayText}"
          </p>
        )}
      </div>
    </div>
  );
};

export default AiCompanionBubble;

import { useState, useEffect } from "react";
import { Sparkles, ChevronRight } from "lucide-react";

const prompts = [
  { text: "What made you smile today?", emoji: "😊" },
  { text: "Who are you grateful for right now?", emoji: "🙏" },
  { text: "What's one thing you're proud of this week?", emoji: "💪" },
  { text: "Describe your perfect evening", emoji: "🌅" },
  { text: "What's a small win you had today?", emoji: "🎯" },
  { text: "If you could tell your past self one thing...", emoji: "💌" },
  { text: "What sound makes you feel at peace?", emoji: "🎵" },
  { text: "Write about a place that feels like home", emoji: "🏡" },
  { text: "What are you looking forward to?", emoji: "✨" },
  { text: "Describe how your body feels right now", emoji: "🧘" },
  { text: "What would you do if no one was watching?", emoji: "🦋" },
  { text: "Write a letter to your future self", emoji: "📝" },
  { text: "What's a memory that always makes you warm?", emoji: "☀️" },
  { text: "What flavor describes your day?", emoji: "🍊" },
  { text: "If today was a color, what would it be?", emoji: "🎨" },
  { text: "What's one thing you want to let go of?", emoji: "🍃" },
  { text: "What song matches your mood right now?", emoji: "🎶" },
  { text: "Describe the last time you laughed hard", emoji: "😂" },
  { text: "What's something beautiful you noticed today?", emoji: "🌸" },
  { text: "Write about someone who changed your life", emoji: "💜" },
  { text: "What's your biggest dream right now?", emoji: "🌙" },
  { text: "If you could live anywhere for a month...", emoji: "🌍" },
  { text: "What makes you feel truly alive?", emoji: "⚡" },
  { text: "Describe your happy place in detail", emoji: "🏖️" },
  { text: "What are three things you love about yourself?", emoji: "💕" },
  { text: "What would you create if you had no limits?", emoji: "🚀" },
  { text: "Write about a stranger who left an impression", emoji: "👤" },
  { text: "What's the bravest thing you've done?", emoji: "🦁" },
  { text: "Describe your ideal morning routine", emoji: "🌄" },
  { text: "What lesson took you the longest to learn?", emoji: "📖" },
];

interface DailyPromptProps {
  onAnswer: (prompt: string) => void;
}

const DailyPrompt = ({ onAnswer }: DailyPromptProps) => {
  const [prompt, setPrompt] = useState(prompts[0]);

  useEffect(() => {
    // Use day of year as seed for consistent daily prompt
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 0);
    const diff = now.getTime() - start.getTime();
    const dayOfYear = Math.floor(diff / (1000 * 60 * 60 * 24));
    setPrompt(prompts[dayOfYear % prompts.length]);
  }, []);

  return (
    <button
      onClick={() => onAnswer(prompt.text)}
      className="w-full gradient-warm rounded-2xl p-5 shadow-soft text-left
        hover:shadow-glow hover:scale-[1.01] transition-all duration-300 group"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-primary" />
            <span className="text-xs font-medium text-muted-foreground">Today's Prompt</span>
          </div>
          <p className="font-display text-lg font-semibold text-foreground">
            {prompt.emoji} {prompt.text}
          </p>
          <p className="text-xs text-muted-foreground">Tap to write your answer</p>
        </div>
        <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-primary 
          group-hover:translate-x-1 transition-all mt-2 shrink-0" />
      </div>
    </button>
  );
};

export default DailyPrompt;

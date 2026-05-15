import { useEffect, useState } from "react";
import { Heart, Moon, Sun, Cloud, Flower2, Flame, TrendingUp, X } from "lucide-react";
import { useStreak, useMoodStats } from "@/hooks/useEntries";
import JournalComposer from "./JournalComposer";
import { burstConfetti } from "@/lib/confetti";

const affirmations = [
  "You are enough, exactly as you are 🌸",
  "Your feelings are valid and important 💜",
  "It's okay to take time for yourself 🌿",
  "You deserve peace and happiness ☀️",
  "Every small step counts 🦋",
  "Breathe in calm, breathe out tension 🍃",
  "You're doing better than you think ✨",
  "Today is a fresh page in your story 📖",
];

const breathingSteps = ["Breathe In...", "Hold...", "Breathe Out...", "Hold..."];

const SelfCareView = () => {
  const randomAffirmation = affirmations[Math.floor(Math.random() * affirmations.length)];
  const { data: streak } = useStreak();
  const { data: moodData } = useMoodStats();
  const [composerTemplate, setComposerTemplate] = useState<string | null>(null);
  const [breathingOpen, setBreathingOpen] = useState(false);
  const [breathIndex, setBreathIndex] = useState(0);

  useEffect(() => {
    if (!breathingOpen) return;
    const id = window.setInterval(() => setBreathIndex((i) => (i + 1) % breathingSteps.length), 4000);
    return () => window.clearInterval(id);
  }, [breathingOpen]);

  const topMoods = moodData?.moodCounts
    ? Object.entries(moodData.moodCounts)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 5)
    : [];

  return (
    <div className="space-y-5 animate-fade-in-up">
      <div className="space-y-2">
        <h2 className="font-display text-2xl font-bold text-foreground">Self Care</h2>
        <p className="text-muted-foreground text-sm">
          Take a moment for yourself
        </p>
      </div>

      {/* Streak */}
      <div className="glass border border-border/50 rounded-2xl p-5 shadow-soft flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-warm-glow flex items-center justify-center">
          <Flame className="w-7 h-7 text-foreground" />
        </div>
        <div>
          <p className="font-display text-2xl font-bold text-foreground">{streak || 0} day streak 🔥</p>
          <p className="text-xs text-muted-foreground">
            {streak && streak > 0 ? "Keep it going!" : "Write something today to start your streak!"}
          </p>
        </div>
      </div>

      {/* Affirmation */}
      <div className="gradient-warm rounded-2xl p-6 shadow-soft space-y-3">
        <Flower2 className="w-6 h-6 text-primary" />
        <p className="font-display text-lg font-semibold text-foreground italic">
          "{randomAffirmation}"
        </p>
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-2 gap-3">
        {[
          { icon: Sun, label: "Morning Check-in", color: "bg-warm-glow", emoji: "🌅", action: () => setComposerTemplate("reflection") },
          { icon: Moon, label: "Night Reflection", color: "bg-lavender", emoji: "🌙", action: () => setComposerTemplate("reflection") },
          { icon: Heart, label: "Gratitude", color: "bg-blush", emoji: "🙏", action: () => setComposerTemplate("gratitude") },
          { icon: Cloud, label: "Breathing", color: "bg-sky", emoji: "🌬️", action: () => { setBreathingOpen(true); setBreathIndex(0); } },
        ].map((item) => (
          <button
            key={item.label}
            onClick={item.action}
            className={`${item.color} p-5 rounded-2xl text-left 
              hover:shadow-soft hover:scale-[1.02] transition-all duration-300 space-y-2`}
          >
            <span className="text-2xl">{item.emoji}</span>
            <p className="text-sm font-medium text-foreground">{item.label}</p>
          </button>
        ))}
      </div>

      {/* Mood Analytics */}
      {topMoods.length > 0 && (
        <div className="glass border border-border/50 rounded-2xl p-5 shadow-soft space-y-3">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-primary" />
            <h3 className="font-display font-semibold text-foreground">Mood Trends (30 days)</h3>
          </div>
          <div className="space-y-2">
            {topMoods.map(([mood, count]) => {
              const total = Object.values(moodData!.moodCounts).reduce((a, b) => a + b, 0);
              const pct = Math.round((count / total) * 100);
              return (
                <div key={mood} className="flex items-center gap-3">
                  <span className="text-sm text-foreground w-20 truncate">{mood}</span>
                  <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full gradient-calm transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="text-xs text-muted-foreground w-10 text-right">{pct}%</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Today's Mood Journey */}
      <div className="glass border border-border/50 rounded-2xl p-6 shadow-soft">
        <h3 className="font-display font-semibold text-foreground mb-3">Today's Rhythm</h3>
        <div className="flex items-center justify-between">
          {["😴", "🌤️", "😊", "💪", "🌙"].map((emoji, i) => (
            <div key={i} className="flex flex-col items-center gap-1">
              <span className="text-2xl">{emoji}</span>
              <span className="text-[10px] text-muted-foreground">
                {["Morning", "Noon", "Afternoon", "Evening", "Night"][i]}
              </span>
            </div>
          ))}
        </div>
        <div className="mt-3 h-2 rounded-full bg-muted overflow-hidden">
          <div className="h-full w-3/5 rounded-full gradient-calm transition-all duration-1000" />
        </div>
      </div>

      <JournalComposer
        isOpen={composerTemplate !== null}
        onClose={() => { setComposerTemplate(null); burstConfetti(); }}
        initialTemplate={composerTemplate || undefined}
        variant="journal"
      />

      {breathingOpen && (
        <div className="fixed inset-0 z-50 bg-background/95 backdrop-blur-xl flex items-center justify-center p-6">
          <button onClick={() => setBreathingOpen(false)} className="absolute top-5 right-5 p-2 rounded-full hover:bg-muted">
            <X className="w-5 h-5 text-foreground" />
          </button>
          <div className="text-center space-y-8">
            <div className={`mx-auto w-44 h-44 rounded-full gradient-calm shadow-glow flex items-center justify-center transition-transform duration-[4000ms] ${breathIndex === 0 ? "scale-125" : breathIndex === 2 ? "scale-75" : "scale-100"}`}>
              <Cloud className="w-14 h-14 text-foreground" />
            </div>
            <div>
              <p className="font-display text-3xl font-bold text-foreground">{breathingSteps[breathIndex]}</p>
              <p className="text-sm text-muted-foreground mt-2">4 seconds each · tap close when you feel calmer</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SelfCareView;

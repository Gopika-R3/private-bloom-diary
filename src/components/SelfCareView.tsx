import { useState } from "react";
import { Heart, Moon, Sun, Cloud, Flower2, Flame, TrendingUp, Wind } from "lucide-react";
import { useStreak, useMoodStats } from "@/hooks/useEntries";
import AmbientPlayer from "./AmbientPlayer";
import RewardCenter from "./RewardCenter";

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

const SelfCareView = () => {
  const randomAffirmation = affirmations[Math.floor(Math.random() * affirmations.length)];
  const { data: streak } = useStreak();
  const { data: moodData } = useMoodStats();

  // Breathing exercise state
  const [breathing, setBreathing] = useState(false);
  const [breathPhase, setBreathPhase] = useState(0);
  const phases = ["Breathe In", "Hold", "Breathe Out", "Hold"];

  const startBreathing = () => {
    setBreathing(true);
    setBreathPhase(0);
    let phase = 0;
    const interval = setInterval(() => {
      phase = (phase + 1) % 4;
      setBreathPhase(phase);
    }, 4000);
    setTimeout(() => {
      clearInterval(interval);
      setBreathing(false);
    }, 60000); // 1 minute session
  };

  const topMoods = moodData?.moodCounts
    ? Object.entries(moodData.moodCounts)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 5)
    : [];

  return (
    <div className="space-y-5 animate-fade-in-up">
      <div className="space-y-2">
        <h2 className="font-display text-2xl font-bold text-foreground">Self Care</h2>
        <p className="text-muted-foreground text-sm">Take a moment for yourself</p>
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

      {/* Ambient Player */}
      <AmbientPlayer />

      {/* Breathing Exercise */}
      <div className="glass border border-border/50 rounded-2xl p-5 shadow-soft space-y-4">
        <div className="flex items-center gap-2">
          <Wind className="w-5 h-5 text-primary" />
          <h3 className="font-display font-semibold text-foreground">Breathing Exercise</h3>
        </div>
        
        {breathing ? (
          <div className="text-center py-6 space-y-4">
            <div className={`w-24 h-24 mx-auto rounded-full gradient-calm shadow-glow flex items-center justify-center
              transition-all duration-[4000ms] ease-in-out
              ${breathPhase === 0 ? "scale-125" : breathPhase === 2 ? "scale-75" : "scale-100"}`}>
              <span className="text-3xl">
                {breathPhase === 0 ? "🌬️" : breathPhase === 1 ? "✨" : breathPhase === 2 ? "🍃" : "💫"}
              </span>
            </div>
            <p className="font-display text-xl font-semibold text-foreground">{phases[breathPhase]}</p>
            <p className="text-xs text-muted-foreground">4-4-4-4 breathing pattern</p>
            <button onClick={() => setBreathing(false)}
              className="text-xs text-muted-foreground hover:text-foreground transition-colors">
              Stop
            </button>
          </div>
        ) : (
          <button onClick={startBreathing}
            className="w-full py-4 rounded-xl gradient-calm text-foreground font-medium
              hover:shadow-soft transition-all duration-300">
            Start 1-Minute Session 🧘
          </button>
        )}
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-2 gap-3">
        {[
          { icon: Sun, label: "Morning Check-in", color: "bg-warm-glow", emoji: "🌅" },
          { icon: Moon, label: "Night Reflection", color: "bg-lavender", emoji: "🌙" },
          { icon: Heart, label: "Gratitude", color: "bg-blush", emoji: "🙏" },
          { icon: Cloud, label: "Grounding", color: "bg-sky", emoji: "🌬️" },
        ].map((item) => (
          <button key={item.label}
            className={`${item.color} p-5 rounded-2xl text-left 
              hover:shadow-soft hover:scale-[1.02] transition-all duration-300 space-y-2`}>
            <span className="text-2xl">{item.emoji}</span>
            <p className="text-sm font-medium text-foreground">{item.label}</p>
          </button>
        ))}
      </div>

      {/* Rewards Center */}
      <RewardCenter />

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
                    <div className="h-full rounded-full gradient-calm transition-all duration-500" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="text-xs text-muted-foreground w-10 text-right">{pct}%</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default SelfCareView;

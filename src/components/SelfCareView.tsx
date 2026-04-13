import { Heart, Moon, Sun, Cloud, Flower2 } from "lucide-react";

const affirmations = [
  "You are enough, exactly as you are 🌸",
  "Your feelings are valid and important 💜",
  "It's okay to take time for yourself 🌿",
  "You deserve peace and happiness ☀️",
  "Every small step counts 🦋",
];

const SelfCareView = () => {
  const randomAffirmation = affirmations[Math.floor(Math.random() * affirmations.length)];

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="space-y-2">
        <h2 className="font-display text-2xl font-bold text-foreground">Self Care</h2>
        <p className="text-muted-foreground text-sm">
          A gentle reminder to take care of you
        </p>
      </div>

      <div className="gradient-warm rounded-2xl p-6 shadow-soft space-y-3">
        <Flower2 className="w-6 h-6 text-primary" />
        <p className="font-display text-lg font-semibold text-foreground italic">
          "{randomAffirmation}"
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {[
          { icon: Sun, label: "Morning Check-in", color: "bg-warm-glow", emoji: "🌅" },
          { icon: Moon, label: "Night Reflection", color: "bg-lavender", emoji: "🌙" },
          { icon: Heart, label: "Gratitude", color: "bg-blush", emoji: "🙏" },
          { icon: Cloud, label: "Breathing", color: "bg-sky", emoji: "🌬️" },
        ].map((item) => (
          <button
            key={item.label}
            className={`${item.color} p-5 rounded-2xl text-left 
              hover:shadow-soft hover:scale-[1.02] transition-all duration-300 space-y-2`}
          >
            <span className="text-2xl">{item.emoji}</span>
            <p className="text-sm font-medium text-foreground">{item.label}</p>
          </button>
        ))}
      </div>

      <div className="glass border border-border/50 rounded-2xl p-6 shadow-soft">
        <h3 className="font-display font-semibold text-foreground mb-3">Today's Mood Journey</h3>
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
    </div>
  );
};

export default SelfCareView;

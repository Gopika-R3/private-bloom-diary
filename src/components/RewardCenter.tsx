import { useState } from "react";
import { Gift, Play, Lock, Check, Palette, Volume2, Sticker } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

const rewards = [
  {
    id: "midnight-theme",
    type: "theme",
    name: "Midnight Garden",
    emoji: "🌑",
    description: "Dark aesthetic theme",
    icon: Palette,
    duration: "24 hours",
    durationMs: 24 * 60 * 60 * 1000,
  },
  {
    id: "aurora-theme",
    type: "theme",
    name: "Aurora Borealis",
    emoji: "🌌",
    description: "Northern lights colors",
    icon: Palette,
    duration: "24 hours",
    durationMs: 24 * 60 * 60 * 1000,
  },
  {
    id: "ocean-sounds",
    type: "sound",
    name: "Deep Ocean Mix",
    emoji: "🐋",
    description: "Premium ambient pack",
    icon: Volume2,
    duration: "48 hours",
    durationMs: 48 * 60 * 60 * 1000,
  },
  {
    id: "cute-stickers",
    type: "sticker",
    name: "Kawaii Stickers",
    emoji: "🌸",
    description: "Cute sticker pack",
    icon: Sticker,
    duration: "72 hours",
    durationMs: 72 * 60 * 60 * 1000,
  },
];

const RewardCenter = () => {
  const { user } = useAuth();
  const [unlocking, setUnlocking] = useState<string | null>(null);
  const [unlocked, setUnlocked] = useState<Set<string>>(new Set());

  const handleWatchAd = async (reward: typeof rewards[0]) => {
    setUnlocking(reward.id);
    
    // Simulate ad viewing (3 seconds) — in production, integrate AdMob
    await new Promise((resolve) => setTimeout(resolve, 3000));

    if (user) {
      const expiresAt = new Date(Date.now() + reward.durationMs);
      await supabase.from("user_rewards").insert({
        user_id: user.id,
        reward_type: reward.type,
        reward_id: reward.id,
        expires_at: expiresAt.toISOString(),
      });
    }

    setUnlocked((prev) => new Set([...prev, reward.id]));
    setUnlocking(null);
    toast.success(`${reward.name} unlocked for ${reward.duration}! 🎉`);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Gift className="w-5 h-5 text-primary" />
        <h3 className="font-display font-semibold text-foreground">Rewards</h3>
      </div>
      <p className="text-xs text-muted-foreground">
        Watch a short clip to unlock premium features temporarily
      </p>

      <div className="space-y-3">
        {rewards.map((reward) => {
          const isUnlocked = unlocked.has(reward.id);
          const isUnlocking = unlocking === reward.id;

          return (
            <div
              key={reward.id}
              className={`glass border rounded-2xl p-4 transition-all duration-300
                ${isUnlocked ? "border-primary/30 shadow-soft" : "border-border/50"}`}
            >
              <div className="flex items-center gap-3">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl
                  ${isUnlocked ? "gradient-sunset shadow-soft" : "bg-muted"}`}>
                  {reward.emoji}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-display font-semibold text-foreground text-sm">{reward.name}</p>
                  <p className="text-xs text-muted-foreground">{reward.description}</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    {isUnlocked ? "✨ Active" : `Unlocks for ${reward.duration}`}
                  </p>
                </div>
                <button
                  onClick={() => handleWatchAd(reward)}
                  disabled={isUnlocked || isUnlocking}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium transition-all
                    ${isUnlocked
                      ? "bg-sage text-secondary-foreground"
                      : isUnlocking
                        ? "bg-muted text-muted-foreground"
                        : "gradient-sunset text-primary-foreground shadow-soft hover:shadow-glow hover:scale-105"
                    } disabled:cursor-not-allowed`}
                >
                  {isUnlocked ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      Active
                    </>
                  ) : isUnlocking ? (
                    <>
                      <Play className="w-3.5 h-3.5 animate-pulse" />
                      Watching...
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" />
                      Watch
                    </>
                  )}
                </button>
              </div>

              {isUnlocking && (
                <div className="mt-3 h-1.5 rounded-full bg-muted overflow-hidden">
                  <div className="h-full rounded-full gradient-sunset animate-progress" />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default RewardCenter;

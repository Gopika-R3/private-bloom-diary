import { Trophy, Flame, Gem, Lock, Check, Crown, Snowflake } from "lucide-react";
import { useUserXp, useUserInventory, useClaimChest, useFriendLeaderboard } from "@/hooks/useRewards";
import { useStreak } from "@/hooks/useEntries";
import { LEAGUES, STREAK_CHESTS, getLeagueForXp, getNextChest, getUnlockedChests } from "@/lib/rewards";
import { toast } from "sonner";

const RewardsView = () => {
  const { data: streak = 0 } = useStreak();
  const { data: xp } = useUserXp();
  const { data: inventory } = useUserInventory();
  const { data: leaderboard } = useFriendLeaderboard();
  const claim = useClaimChest();

  const weekXp = xp?.week_xp || 0;
  const totalXp = xp?.xp || 0;
  const gems = xp?.gems || 0;
  const league = getLeagueForXp(weekXp);
  const leagueData = LEAGUES.find((l) => l.id === league)!;
  const nextLeague = LEAGUES[LEAGUES.findIndex((l) => l.id === league) + 1];
  const nextChest = getNextChest(streak);
  const unlocked = getUnlockedChests(streak);

  const owns = (itemType: string, itemId: string) =>
    inventory?.some((i) => i.item_type === itemType && i.item_id === itemId);

  const handleClaim = async (chest: typeof STREAK_CHESTS[number]) => {
    try {
      await claim.mutateAsync({ itemType: chest.itemType, itemId: chest.itemId });
      toast.success(`✨ ${chest.title} claimed!`);
    } catch {
      toast.error("Could not claim — try again");
    }
  };

  const freezeCount = inventory?.find((i) => i.item_type === "streak_freeze")?.quantity || 0;

  return (
    <div className="space-y-6 animate-fade-in-up pb-4">
      <div>
        <h2 className="font-display text-2xl font-bold text-foreground">Rewards</h2>
        <p className="text-muted-foreground text-sm">Soft wins for showing up 💫</p>
      </div>

      {/* Top stats */}
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-2xl p-4 bg-warm-glow text-center">
          <Flame className="w-5 h-5 mx-auto text-foreground mb-1" />
          <p className="font-display text-xl font-bold text-foreground">{streak}</p>
          <p className="text-[10px] text-muted-foreground mt-0.5">Day streak</p>
        </div>
        <div className="rounded-2xl p-4 bg-lavender text-center">
          <Trophy className="w-5 h-5 mx-auto text-foreground mb-1" />
          <p className="font-display text-xl font-bold text-foreground">{totalXp}</p>
          <p className="text-[10px] text-muted-foreground mt-0.5">Total XP</p>
        </div>
        <div className="rounded-2xl p-4 bg-sage text-center">
          <Gem className="w-5 h-5 mx-auto text-foreground mb-1" />
          <p className="font-display text-xl font-bold text-foreground">{gems}</p>
          <p className="text-[10px] text-muted-foreground mt-0.5">Gems</p>
        </div>
      </div>

      {/* Streak freeze inventory */}
      {freezeCount > 0 && (
        <div className="glass border border-border/50 rounded-2xl p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-sky flex items-center justify-center">
            <Snowflake className="w-5 h-5 text-foreground" />
          </div>
          <div className="flex-1">
            <p className="font-display font-semibold text-foreground">Streak Freeze ×{freezeCount}</p>
            <p className="text-xs text-muted-foreground">Auto-saves your streak if you miss a day</p>
          </div>
        </div>
      )}

      {/* League */}
      <div className="glass border border-border/50 rounded-2xl p-5 shadow-soft space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">This week's league</p>
            <p className="font-display text-xl font-bold text-foreground">
              {leagueData.emoji} {leagueData.name}
            </p>
          </div>
          <p className="font-display text-xl font-bold text-foreground">{weekXp} XP</p>
        </div>
        {nextLeague && (
          <>
            <div className="h-2 rounded-full bg-muted overflow-hidden">
              <div
                className="h-full rounded-full gradient-sunset transition-all duration-500"
                style={{ width: `${Math.min((weekXp / nextLeague.minXp) * 100, 100)}%` }}
              />
            </div>
            <p className="text-xs text-muted-foreground text-center">
              {nextLeague.minXp - weekXp} XP to {nextLeague.emoji} {nextLeague.name}
            </p>
          </>
        )}
      </div>

      {/* Friend leaderboard */}
      {leaderboard && leaderboard.length > 1 && (
        <div className="glass border border-border/50 rounded-2xl p-5 shadow-soft">
          <h3 className="font-display font-semibold text-foreground mb-3 flex items-center gap-2">
            <Crown className="w-4 h-4 text-warm-glow-foreground" /> Circle leaderboard
          </h3>
          <div className="space-y-2">
            {leaderboard.map((row, i) => (
              <div
                key={row.user_id}
                className={`flex items-center gap-3 px-3 py-2 rounded-xl ${
                  row.is_me ? "bg-blush" : "bg-background/40"
                }`}
              >
                <span className="font-display text-sm font-bold text-foreground w-5">{i + 1}</span>
                <div className="w-8 h-8 rounded-full gradient-sunset flex items-center justify-center text-foreground text-sm font-semibold">
                  {row.display_name[0]?.toUpperCase()}
                </div>
                <p className="flex-1 text-sm font-medium text-foreground truncate">{row.display_name}</p>
                <p className="text-sm font-display font-bold text-foreground">{row.week_xp} XP</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Next chest */}
      {nextChest && (
        <div className="gradient-warm rounded-2xl p-5 shadow-soft">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
            Next reward
          </p>
          <div className="flex items-center gap-4">
            <div className="text-5xl">{nextChest.emoji}</div>
            <div className="flex-1">
              <p className="font-display font-semibold text-foreground">{nextChest.title}</p>
              <p className="text-xs text-muted-foreground">{nextChest.reward}</p>
              <div className="mt-2 h-1.5 rounded-full bg-background/40 overflow-hidden">
                <div
                  className="h-full gradient-sunset"
                  style={{ width: `${Math.min((streak / nextChest.day) * 100, 100)}%` }}
                />
              </div>
              <p className="text-[11px] text-muted-foreground mt-1">
                {nextChest.day - streak} more days
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Chests */}
      <div>
        <h3 className="font-display font-semibold text-foreground mb-3">Streak milestones</h3>
        <div className="grid grid-cols-2 gap-3">
          {STREAK_CHESTS.map((chest) => {
            const isUnlocked = unlocked.includes(chest);
            const isClaimed = isUnlocked && owns(chest.itemType, chest.itemId);
            return (
              <div
                key={chest.day}
                className={`relative rounded-2xl p-4 border transition-all ${
                  isUnlocked
                    ? "glass border-border/50 shadow-soft"
                    : "border-border/30 bg-muted/30 opacity-70"
                }`}
              >
                <div className="text-3xl mb-2">{isUnlocked ? chest.emoji : "🔒"}</div>
                <p className="font-display font-semibold text-foreground text-sm">{chest.title}</p>
                <p className="text-[11px] text-muted-foreground mb-2">Day {chest.day}</p>
                <p className="text-[11px] text-muted-foreground">{chest.reward}</p>
                {isUnlocked && !isClaimed && (
                  <button
                    onClick={() => handleClaim(chest)}
                    className="mt-2 w-full py-1.5 rounded-full text-xs font-medium gradient-sunset text-primary-foreground"
                  >
                    Claim
                  </button>
                )}
                {isClaimed && (
                  <div className="mt-2 flex items-center justify-center gap-1 text-xs text-sage-foreground">
                    <Check className="w-3 h-3" /> Claimed
                  </div>
                )}
                {!isUnlocked && (
                  <Lock className="absolute top-3 right-3 w-3.5 h-3.5 text-muted-foreground" />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default RewardsView;

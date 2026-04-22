import { Check, Gift, Loader2 } from "lucide-react";
import { useDailyQuests } from "@/hooks/useDailyQuests";
import { toast } from "sonner";

const DailyQuests = () => {
  const { data: quests = [], isLoading, claim } = useDailyQuests();

  if (isLoading || quests.length === 0) return null;

  const allClaimed = quests.every((q) => q.claimed);
  const allCompleted = quests.every((q) => q.completed);

  return (
    <div className="glass border border-border/50 rounded-2xl p-5 shadow-soft animate-fade-in-up">
      <div className="flex items-center justify-between mb-3">
        <div>
          <p className="text-[10px] uppercase tracking-wider font-medium text-muted-foreground">Today's quests</p>
          <p className="font-display text-base font-semibold text-foreground">
            {allClaimed ? "All done — beautiful 🌟" : "Earn XP & gems"}
          </p>
        </div>
        {allCompleted && !allClaimed && (
          <Gift className="w-5 h-5 text-warm-glow-foreground animate-pulse" />
        )}
      </div>

      <div className="space-y-2">
        {quests.map((q) => {
          const done = q.completed;
          const claimed = q.claimed;
          return (
            <div
              key={q.id}
              className={`flex items-center gap-3 p-2.5 rounded-xl transition-all ${
                claimed ? "bg-sage/40 opacity-70" : done ? "bg-warm-glow/30" : "bg-muted/30"
              }`}
            >
              <div className="text-xl">{q.meta.emoji}</div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{q.meta.title}</p>
                <p className="text-[10px] text-muted-foreground">+{q.meta.xp} XP · +{q.meta.gems} 💎</p>
              </div>
              {claimed ? (
                <Check className="w-4 h-4 text-sage-foreground" />
              ) : done ? (
                <button
                  onClick={async () => {
                    try {
                      await claim.mutateAsync(q.id);
                      toast.success(`+${q.meta.xp} XP`);
                    } catch (e: any) {
                      toast.error(e?.message || "Could not claim");
                    }
                  }}
                  disabled={claim.isPending}
                  className="px-3 py-1 rounded-full text-xs font-medium gradient-sunset text-primary-foreground"
                >
                  {claim.isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : "Claim"}
                </button>
              ) : (
                <span className="text-[10px] text-muted-foreground">{q.progress}/{q.target}</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default DailyQuests;

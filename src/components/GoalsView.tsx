import { useState } from "react";
import { createPortal } from "react-dom";
import { Plus, Flame, Target, Trash2, Sparkles, X, Trophy, ChevronLeft } from "lucide-react";
import { useGoals, useCreateGoal, useDeleteGoal, useGoalCheckIn, useGoalCheckins, Goal } from "@/hooks/useGoals";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";

const GoalsView = () => {
  const { data: goals } = useGoals();
  const createGoal = useCreateGoal();
  const deleteGoal = useDeleteGoal();
  const [showNew, setShowNew] = useState(false);
  const [openGoal, setOpenGoal] = useState<Goal | null>(null);

  const [title, setTitle] = useState("");
  const [why, setWhy] = useState("");
  const [target, setTarget] = useState("");

  const handleCreate = async () => {
    if (!title.trim()) return;
    try {
      await createGoal.mutateAsync({ title: title.trim(), why: why.trim() || undefined, target_date: target || undefined });
      toast.success("Goal created — let's go ✨");
      setTitle(""); setWhy(""); setTarget("");
      setShowNew(false);
    } catch (e: any) {
      toast.error(e?.message || "Could not create");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this goal and all its check-ins?")) return;
    await deleteGoal.mutateAsync(id);
    toast.success("Deleted");
  };

  return (
    <div className="space-y-4 animate-fade-in-up pb-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold text-foreground">Transformation</h2>
          <p className="text-xs text-muted-foreground">Set a goal. Show up daily. Soul coaches you.</p>
        </div>
        <button
          onClick={() => setShowNew(true)}
          className="w-10 h-10 rounded-full gradient-sunset text-primary-foreground flex items-center justify-center shadow-soft hover:scale-105 active:scale-95 transition-transform"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      {showNew && (
        <div className="glass border border-border/50 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="font-display font-semibold text-foreground">New goal</p>
            <button onClick={() => setShowNew(false)}><X className="w-4 h-4 text-muted-foreground" /></button>
          </div>
          <input
            value={title} onChange={(e) => setTitle(e.target.value)}
            placeholder="What do you want to transform?"
            className="w-full bg-transparent border border-border/50 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-primary/50"
          />
          <textarea
            value={why} onChange={(e) => setWhy(e.target.value)}
            placeholder="Why does this matter to you?"
            rows={2}
            className="w-full bg-transparent border border-border/50 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-primary/50 resize-none"
          />
          <input
            type="date" value={target} onChange={(e) => setTarget(e.target.value)}
            className="w-full bg-transparent border border-border/50 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-primary/50"
          />
          <button
            onClick={handleCreate}
            disabled={!title.trim() || createGoal.isPending}
            className="w-full py-2 rounded-xl gradient-sunset text-primary-foreground text-sm font-medium shadow-soft disabled:opacity-60"
          >
            {createGoal.isPending ? "Creating…" : "Start journey"}
          </button>
        </div>
      )}

      {(!goals || goals.length === 0) && !showNew && (
        <div className="text-center py-12 px-6 glass border border-border/50 rounded-2xl">
          <Target className="w-10 h-10 mx-auto text-muted-foreground mb-2" />
          <p className="font-display font-semibold text-foreground">No goals yet</p>
          <p className="text-xs text-muted-foreground mt-1">Pick something — small or huge — you want to grow into.</p>
        </div>
      )}

      <div className="space-y-2">
        {(goals || []).map((g) => (
          <div key={g.id} className="glass border border-border/50 rounded-2xl p-4 hover:shadow-soft transition-all">
            <div className="flex items-start gap-3">
              <button onClick={() => setOpenGoal(g)} className="flex-1 text-left">
                <p className="font-display font-semibold text-foreground">{g.title}</p>
                {g.why && <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{g.why}</p>}
                <div className="flex items-center gap-3 mt-2 text-xs">
                  <span className="flex items-center gap-1 text-foreground">
                    <Flame className="w-3.5 h-3.5 text-primary" />
                    {g.current_streak} day{g.current_streak === 1 ? "" : "s"}
                  </span>
                  {g.longest_streak > 0 && (
                    <span className="flex items-center gap-1 text-muted-foreground">
                      <Trophy className="w-3 h-3" /> best {g.longest_streak}
                    </span>
                  )}
                  {g.target_date && (
                    <span className="text-muted-foreground">→ {new Date(g.target_date).toLocaleDateString()}</span>
                  )}
                </div>
              </button>
              <button onClick={() => handleDelete(g.id)} className="p-1.5 rounded-full hover:bg-muted text-muted-foreground">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {openGoal && <GoalDetail goalId={openGoal.id} onClose={() => setOpenGoal(null)} />}
    </div>
  );
};

const GoalDetail = ({ goalId, onClose }: { goalId: string; onClose: () => void }) => {
  const { data: goals } = useGoals();
  const goal = goals?.find((g) => g.id === goalId);
  const { data: checkins } = useGoalCheckins(goalId);
  const checkin = useGoalCheckIn();
  const [content, setContent] = useState("");
  const [mood, setMood] = useState("");

  const submit = async () => {
    if (!content.trim()) return;
    try {
      const result = await checkin.mutateAsync({ goal_id: goalId, content: content.trim(), mood: mood || undefined });
      setContent(""); setMood("");
      if (result.milestone) {
        toast.success(`🎉 Milestone! +${result.xp} XP, +${result.gems} 💎`);
      } else {
        toast.success(`+${result.xp} XP, +${result.gems} 💎`);
      }
    } catch (e: any) {
      toast.error(e?.message || "Could not check in");
    }
  };

  if (!goal) {
    return createPortal(
      <div className="fixed inset-0 z-[200] bg-background flex items-center justify-center">
        <button onClick={onClose} className="text-sm text-muted-foreground hover:text-foreground">Back to goals</button>
      </div>,
      document.body
    );
  }

  return createPortal(
    <div className="fixed inset-0 z-[200] bg-background overflow-y-auto">
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-xl border-b border-border/40">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center gap-3">
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-muted/60">
            <ChevronLeft className="w-5 h-5 text-foreground" />
          </button>
          <div className="min-w-0">
            <p className="font-display font-semibold text-foreground truncate">{goal.title}</p>
            <p className="text-[10px] text-muted-foreground">Full journey</p>
          </div>
        </div>
      </div>
      <div className="max-w-2xl mx-auto px-5 pt-5 pb-10 space-y-4">

        <div className="glass border border-border/50 rounded-2xl p-5">
          <h2 className="font-display text-2xl font-bold text-foreground">{goal.title}</h2>
          {goal.why && <p className="text-sm text-muted-foreground mt-1 italic">"{goal.why}"</p>}
          <div className="mt-3 flex items-center gap-4 text-sm">
            <span className="flex items-center gap-1.5 font-medium text-foreground">
              <Flame className="w-4 h-4 text-primary" /> {goal.current_streak} day streak
            </span>
            {goal.longest_streak > 0 && (
              <span className="text-xs text-muted-foreground">best: {goal.longest_streak}</span>
            )}
          </div>
        </div>

        <div className="glass border border-border/50 rounded-2xl p-4 space-y-2">
          <p className="font-display font-semibold text-foreground text-sm flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-primary" /> Today's check-in
          </p>
          <textarea
            value={content} onChange={(e) => setContent(e.target.value)}
            placeholder="What did you do today? How did it feel?"
            rows={3}
            className="w-full bg-transparent border border-border/50 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-primary/50 resize-none"
          />
          <div className="flex gap-2 justify-center">
            {["😊","💪","😌","😔","🔥","🤔"].map((e) => (
              <button key={e} onClick={() => setMood(e)} className={`text-xl transition-transform ${mood === e ? "scale-125" : "opacity-60 hover:opacity-100"}`}>{e}</button>
            ))}
          </div>
          <button
            onClick={submit}
            disabled={!content.trim() || checkin.isPending}
            className="w-full py-2 rounded-xl gradient-sunset text-primary-foreground text-sm font-medium shadow-soft disabled:opacity-60"
          >
            {checkin.isPending ? "Soul is reflecting…" : "Check in"}
          </button>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">History</p>
          {(checkins || []).length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-6">No check-ins yet — start today.</p>
          )}
          {(checkins || []).map((c) => (
            <div key={c.id} className="glass border border-border/50 rounded-2xl p-4 space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                  {formatDistanceToNow(new Date(c.created_at), { addSuffix: true })}
                </p>
                <div className="flex items-center gap-2 text-xs">
                  {c.milestone && <span className="px-2 py-0.5 rounded-full bg-warm-glow text-foreground font-medium">🏆 {c.milestone.replace("_", " ")}</span>}
                  <span className="text-muted-foreground">+{c.xp_awarded} XP</span>
                </div>
              </div>
              <p className="text-sm text-foreground whitespace-pre-wrap">{c.content}</p>
              {c.ai_reflection && (
                <div className="mt-2 p-3 rounded-xl bg-lavender/40 border border-border/30">
                  <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground mb-1 flex items-center gap-1">
                    <Sparkles className="w-3 h-3" /> Soul
                  </p>
                  <p className="text-sm text-foreground italic">{c.ai_reflection}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>,
    document.body
  );
};

export default GoalsView;

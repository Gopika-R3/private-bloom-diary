import { useEffect, useState } from "react";
import { Heart, Cloud, Flower2, Flame, TrendingUp, X, Droplets, Smile, Send, Plus, Minus } from "lucide-react";
import { useStreak, useMoodStats } from "@/hooks/useEntries";
import { burstConfetti } from "@/lib/confetti";
import { useCircleConnections } from "@/hooks/useCircle";
import { useSendMessage, useOpenDM } from "@/hooks/useMessaging";
import { toast } from "sonner";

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

const HYDRATION_GOAL = 8;
const moodOptions: { emoji: string; label: string }[] = [
  { emoji: "😊", label: "Happy" },
  { emoji: "🥰", label: "Loved" },
  { emoji: "😌", label: "Calm" },
  { emoji: "🤩", label: "Excited" },
  { emoji: "😴", label: "Tired" },
  { emoji: "😔", label: "Low" },
  { emoji: "😢", label: "Sad" },
  { emoji: "😤", label: "Frustrated" },
  { emoji: "🥺", label: "Soft" },
  { emoji: "🌧️", label: "Cloudy" },
  { emoji: "🔥", label: "Fired up" },
  { emoji: "🦋", label: "Free" },
];

const hydrationKey = () => `soulspace_hydration_${new Date().toISOString().slice(0, 10)}`;

const SelfCareView = () => {
  const randomAffirmation = affirmations[Math.floor(Math.random() * affirmations.length)];
  const { data: streak } = useStreak();
  const { data: moodData } = useMoodStats();
  const [breathingOpen, setBreathingOpen] = useState(false);
  const [breathIndex, setBreathIndex] = useState(0);
  const [moodOpen, setMoodOpen] = useState(false);
  const [hugOpen, setHugOpen] = useState(false);
  const [pickedMood, setPickedMood] = useState<{ emoji: string; label: string } | null>(null);
  const [selectedFriends, setSelectedFriends] = useState<string[]>([]);
  const [hydration, setHydration] = useState(() => {
    if (typeof window === "undefined") return 0;
    return parseInt(window.localStorage.getItem(hydrationKey()) || "0", 10) || 0;
  });

  const { data: connections } = useCircleConnections();
  const friends = connections?.mutual || [];
  const sendMessage = useSendMessage();
  const openDM = useOpenDM();

  useEffect(() => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(hydrationKey(), String(hydration));
    }
  }, [hydration]);

  const adjustHydration = (delta: number) => {
    setHydration((h) => {
      const next = Math.max(0, Math.min(20, h + delta));
      if (delta > 0 && next === HYDRATION_GOAL) {
        burstConfetti();
        toast.success("Hydration goal reached! 💧");
      }
      return next;
    });
  };

  const toggleFriend = (id: string) =>
    setSelectedFriends((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const sendMoodToFriends = async () => {
    if (!pickedMood || selectedFriends.length === 0) return;
    const content = `${pickedMood.emoji} Just a soft check-in — feeling ${pickedMood.label.toLowerCase()} right now. Thinking of you. 💜`;
    try {
      for (const friendId of selectedFriends) {
        const conversationId = await openDM.mutateAsync(friendId);
        await sendMessage.mutateAsync({ conversation_id: conversationId, content });
      }
      toast.success(`Mood sent to ${selectedFriends.length} friend${selectedFriends.length > 1 ? "s" : ""}`);
      burstConfetti();
      setMoodOpen(false);
      setPickedMood(null);
      setSelectedFriends([]);
    } catch (e: any) {
      toast.error(e.message || "Couldn't send");
    }
  };

  const sendHugTo = async (friendId: string, name: string) => {
    try {
      const conversationId = await openDM.mutateAsync(friendId);
      await sendMessage.mutateAsync({
        conversation_id: conversationId,
        content: "🫂✨ Sending you a warm virtual hug. You are loved.",
      });
      toast.success(`Hug sent to ${name}`);
      burstConfetti();
      setHugOpen(false);
    } catch (e: any) {
      toast.error(e.message || "Couldn't send");
    }
  };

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
        <button
          onClick={() => { setBreathingOpen(true); setBreathIndex(0); }}
          className="bg-sky p-5 rounded-2xl text-left hover:shadow-soft hover:scale-[1.02] transition-all duration-300 space-y-2"
        >
          <span className="text-2xl">🌬️</span>
          <p className="text-sm font-medium text-foreground">Breathe</p>
          <p className="text-[11px] text-muted-foreground">4-step calm cycle</p>
        </button>
        <button
          onClick={() => setMoodOpen(true)}
          className="bg-blush p-5 rounded-2xl text-left hover:shadow-soft hover:scale-[1.02] transition-all duration-300 space-y-2"
        >
          <span className="text-2xl">💌</span>
          <p className="text-sm font-medium text-foreground">Share a Mood</p>
          <p className="text-[11px] text-muted-foreground">Send how you feel to a friend</p>
        </button>
        <button
          onClick={() => setHugOpen(true)}
          className="bg-lavender p-5 rounded-2xl text-left hover:shadow-soft hover:scale-[1.02] transition-all duration-300 space-y-2"
        >
          <span className="text-2xl">🫂</span>
          <p className="text-sm font-medium text-foreground">Send a Hug</p>
          <p className="text-[11px] text-muted-foreground">A little warmth, instantly</p>
        </button>
        <div className="bg-warm-glow p-5 rounded-2xl space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-2xl">💧</span>
            <div className="flex items-center gap-1">
              <button onClick={() => adjustHydration(-1)} className="w-7 h-7 rounded-full bg-background/50 hover:bg-background/80 flex items-center justify-center">
                <Minus className="w-3.5 h-3.5 text-foreground" />
              </button>
              <button onClick={() => adjustHydration(1)} className="w-7 h-7 rounded-full bg-background/50 hover:bg-background/80 flex items-center justify-center">
                <Plus className="w-3.5 h-3.5 text-foreground" />
              </button>
            </div>
          </div>
          <p className="text-sm font-medium text-foreground">Hydration · {hydration}/{HYDRATION_GOAL}</p>
          <div className="flex gap-1">
            {Array.from({ length: HYDRATION_GOAL }).map((_, i) => (
              <div
                key={i}
                className={`flex-1 h-2 rounded-full transition-colors ${
                  i < hydration ? "bg-sky-500" : "bg-background/40"
                }`}
              />
            ))}
          </div>
        </div>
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

      {moodOpen && (
        <div className="fixed inset-0 z-50 bg-background/95 backdrop-blur-xl flex items-end sm:items-center justify-center p-4 animate-fade-in">
          <div className="w-full max-w-md bg-card border border-border/50 rounded-3xl p-5 shadow-soft space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-xl font-bold text-foreground flex items-center gap-2">
                  <Smile className="w-5 h-5 text-primary" /> Share a mood
                </h3>
                <p className="text-xs text-muted-foreground">Pick how you feel, then choose who to send it to.</p>
              </div>
              <button onClick={() => { setMoodOpen(false); setPickedMood(null); setSelectedFriends([]); }} className="p-2 rounded-full hover:bg-muted">
                <X className="w-4 h-4 text-foreground" />
              </button>
            </div>

            <div>
              <p className="text-xs font-medium text-muted-foreground mb-2">How are you feeling?</p>
              <div className="grid grid-cols-6 gap-2">
                {moodOptions.map((m) => (
                  <button
                    key={m.label}
                    onClick={() => setPickedMood(m)}
                    className={`aspect-square rounded-2xl text-2xl flex items-center justify-center transition-all ${
                      pickedMood?.label === m.label
                        ? "bg-primary/20 ring-2 ring-primary scale-105"
                        : "bg-muted hover:bg-muted/70"
                    }`}
                    title={m.label}
                  >
                    {m.emoji}
                  </button>
                ))}
              </div>
              {pickedMood && (
                <p className="text-xs text-muted-foreground mt-2 text-center">
                  Feeling <span className="font-medium text-foreground">{pickedMood.label}</span> {pickedMood.emoji}
                </p>
              )}
            </div>

            <div>
              <p className="text-xs font-medium text-muted-foreground mb-2">Send to</p>
              {friends.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-6 bg-muted/40 rounded-2xl">
                  Add friends to your circle to share moods.
                </p>
              ) : (
                <div className="space-y-1 max-h-48 overflow-y-auto">
                  {friends.map((f) => (
                    <button
                      key={f.user_id}
                      onClick={() => toggleFriend(f.user_id)}
                      className={`w-full flex items-center gap-3 p-2.5 rounded-xl transition-colors text-left ${
                        selectedFriends.includes(f.user_id) ? "bg-primary/15" : "hover:bg-muted"
                      }`}
                    >
                      <div className="w-9 h-9 rounded-full gradient-calm flex items-center justify-center text-sm font-semibold text-foreground">
                        {(f.display_name || "?").slice(0, 1).toUpperCase()}
                      </div>
                      <span className="flex-1 text-sm text-foreground">{f.display_name}</span>
                      <div className={`w-5 h-5 rounded-full border-2 ${selectedFriends.includes(f.user_id) ? "bg-primary border-primary" : "border-border"}`} />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              onClick={sendMoodToFriends}
              disabled={!pickedMood || selectedFriends.length === 0 || sendMessage.isPending}
              className="w-full gradient-sunset text-primary-foreground rounded-2xl py-3 font-medium flex items-center justify-center gap-2 shadow-soft disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Send className="w-4 h-4" />
              {sendMessage.isPending ? "Sending..." : "Send mood"}
            </button>
          </div>
        </div>
      )}

      {hugOpen && (
        <div className="fixed inset-0 z-50 bg-background/95 backdrop-blur-xl flex items-end sm:items-center justify-center p-4 animate-fade-in">
          <div className="w-full max-w-md bg-card border border-border/50 rounded-3xl p-5 shadow-soft space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-xl font-bold text-foreground flex items-center gap-2">
                  🫂 Send a hug
                </h3>
                <p className="text-xs text-muted-foreground">A warm note straight to their chat.</p>
              </div>
              <button onClick={() => setHugOpen(false)} className="p-2 rounded-full hover:bg-muted">
                <X className="w-4 h-4 text-foreground" />
              </button>
            </div>
            {friends.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6 bg-muted/40 rounded-2xl">
                Add friends to your circle to send hugs.
              </p>
            ) : (
              <div className="space-y-1 max-h-72 overflow-y-auto">
                {friends.map((f) => (
                  <button
                    key={f.user_id}
                    onClick={() => sendHugTo(f.user_id, f.display_name)}
                    disabled={sendMessage.isPending}
                    className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-muted text-left disabled:opacity-50"
                  >
                    <div className="w-10 h-10 rounded-full gradient-calm flex items-center justify-center text-base font-semibold text-foreground">
                      {(f.display_name || "?").slice(0, 1).toUpperCase()}
                    </div>
                    <span className="flex-1 text-sm text-foreground">{f.display_name}</span>
                    <span className="text-lg">🫂</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default SelfCareView;

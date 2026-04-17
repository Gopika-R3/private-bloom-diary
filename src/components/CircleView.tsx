import { useState } from "react";
import { Copy, Check, UserPlus, Users, Clock, X, Flame, Heart } from "lucide-react";
import {
  useMyInviteCode,
  useCircleConnections,
  useRedeemInvite,
  useRespondInvite,
  useRemoveFriend,
  useFriendStreaks,
} from "@/hooks/useCircle";
import { toast } from "sonner";

const CircleView = () => {
  const { data: myCode } = useMyInviteCode();
  const { data: connections, isLoading } = useCircleConnections();
  const { data: friendStreaks } = useFriendStreaks();
  const redeem = useRedeemInvite();
  const respond = useRespondInvite();
  const removeFriend = useRemoveFriend();
  const [copied, setCopied] = useState(false);
  const [code, setCode] = useState("");
  const [tab, setTab] = useState<"friends" | "received" | "sent">("friends");

  const copyCode = () => {
    if (!myCode) return;
    navigator.clipboard.writeText(myCode);
    setCopied(true);
    toast.success("Code copied — share it with someone you trust 💌");
    setTimeout(() => setCopied(false), 2000);
  };

  const shareCode = async () => {
    if (!myCode) return;
    const text = `Join me on Soulspace 🌸 — use my invite code: ${myCode}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: "Soulspace", text });
      } catch {}
    } else {
      navigator.clipboard.writeText(text);
      toast.success("Invite text copied");
    }
  };

  const handleRedeem = async () => {
    try {
      const name = await redeem.mutateAsync(code);
      toast.success(`Request sent to ${name} 💫`);
      setCode("");
    } catch (err: any) {
      toast.error(err.message || "Could not send request");
    }
  };

  const counts = {
    friends: connections?.mutual.length || 0,
    received: connections?.pendingReceived.length || 0,
    sent: connections?.pendingSent.length || 0,
  };

  return (
    <div className="space-y-6 animate-fade-in-up pb-4">
      <div>
        <h2 className="font-display text-2xl font-bold text-foreground">Your Circle</h2>
        <p className="text-muted-foreground text-sm">
          Tiny, mutual, sacred. Only the souls who deserve it.
        </p>
      </div>

      {/* My invite code */}
      <div className="gradient-warm rounded-3xl p-5 shadow-soft space-y-3">
        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
          Your invite code
        </p>
        <div className="flex items-center gap-3">
          <div className="flex-1 font-display text-3xl font-bold tracking-[0.3em] text-foreground bg-background/40 rounded-xl py-3 text-center">
            {myCode || "------"}
          </div>
          <button
            onClick={copyCode}
            className="p-3 rounded-xl bg-background/60 hover:bg-background/80 transition-all"
            title="Copy"
          >
            {copied ? <Check className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
          </button>
        </div>
        <button
          onClick={shareCode}
          className="w-full py-2 rounded-xl bg-background/40 hover:bg-background/60 text-foreground text-sm font-medium transition-all"
        >
          Share invite
        </button>
        <p className="text-[11px] text-muted-foreground text-center">
          Both of you must accept. No one else can find you here.
        </p>
      </div>

      {/* Redeem code */}
      <div className="glass border border-border/50 rounded-2xl p-4 space-y-2">
        <p className="text-xs font-medium text-muted-foreground">Got a friend's code?</p>
        <div className="flex gap-2">
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase().slice(0, 6))}
            placeholder="ENTER CODE"
            maxLength={6}
            className="flex-1 bg-transparent border border-border/50 rounded-xl px-3 py-2.5 text-center font-display tracking-[0.3em] text-foreground outline-none focus:border-primary"
          />
          <button
            onClick={handleRedeem}
            disabled={code.length !== 6 || redeem.isPending}
            className="flex items-center gap-1.5 px-4 rounded-xl gradient-sunset text-primary-foreground text-sm font-medium shadow-soft disabled:opacity-40 transition-all"
          >
            <UserPlus className="w-4 h-4" />
            Send
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2">
        {([
          { id: "friends" as const, label: "Friends", icon: Users },
          { id: "received" as const, label: "Requests", icon: Heart },
          { id: "sent" as const, label: "Sent", icon: Clock },
        ]).map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all
              ${tab === t.id
                ? "gradient-sunset text-primary-foreground shadow-soft"
                : "glass border border-border/50 text-muted-foreground"}`}
          >
            <t.icon className="w-3.5 h-3.5" />
            {t.label}
            <span className="ml-1 opacity-70">{counts[t.id]}</span>
          </button>
        ))}
      </div>

      {/* Lists */}
      {isLoading ? (
        <p className="text-center text-sm text-muted-foreground py-8">Loading…</p>
      ) : tab === "friends" ? (
        connections?.mutual.length ? (
          <div className="space-y-2">
            {connections.mutual.map((f) => (
              <div key={f.user_id} className="glass border border-border/50 rounded-2xl p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full gradient-sunset flex items-center justify-center text-foreground font-display font-semibold">
                  {f.display_name[0]?.toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-display font-semibold text-foreground truncate">{f.display_name}</p>
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <Flame className="w-3 h-3" />
                    {friendStreaks?.[f.user_id] || 0} day streak
                  </p>
                </div>
                <button
                  onClick={() => {
                    if (confirm(`Remove ${f.display_name} from your circle?`)) {
                      removeFriend.mutate(f.user_id);
                    }
                  }}
                  className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-center text-sm text-muted-foreground py-8">
            Your circle is empty. Share your code with someone you trust 💫
          </p>
        )
      ) : tab === "received" ? (
        connections?.pendingReceived.length ? (
          <div className="space-y-2">
            {connections.pendingReceived.map((p) => (
              <div key={p.row_id} className="glass border border-border/50 rounded-2xl p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-lavender flex items-center justify-center text-foreground font-display font-semibold">
                  {p.display_name[0]?.toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-display font-semibold text-foreground truncate">{p.display_name}</p>
                  <p className="text-xs text-muted-foreground">wants to join your circle</p>
                </div>
                <button
                  onClick={() => respond.mutate({ rowId: p.row_id, accept: true, otherUserId: p.user_id })}
                  className="px-3 py-1.5 rounded-full text-xs font-medium gradient-sunset text-primary-foreground"
                >
                  Accept
                </button>
                <button
                  onClick={() => respond.mutate({ rowId: p.row_id, accept: false, otherUserId: p.user_id })}
                  className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive transition-all"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-center text-sm text-muted-foreground py-8">No pending requests</p>
        )
      ) : connections?.pendingSent.length ? (
        <div className="space-y-2">
          {connections.pendingSent.map((p) => (
            <div key={p.row_id} className="glass border border-border/50 rounded-2xl p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center text-foreground font-display font-semibold">
                {p.display_name[0]?.toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-display font-semibold text-foreground truncate">{p.display_name}</p>
                <p className="text-xs text-muted-foreground">waiting for them to accept…</p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-center text-sm text-muted-foreground py-8">No outgoing requests</p>
      )}
    </div>
  );
};

export default CircleView;

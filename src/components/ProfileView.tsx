import { useState, useEffect } from "react";
import { Save, LogOut, Flame, BookOpen, Image, Heart, Moon, Sun, Sparkles, ChevronRight, Share2, X } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useTheme } from "@/hooks/useTheme";
import { useStreak, useEntryCounts, useMediaEntries, useFavoriteEntries } from "@/hooks/useEntries";
import { supabase } from "@/integrations/supabase/client";
import { calcProfileCompletion } from "@/lib/profileQuestions";
import ProfileBuilder from "./ProfileBuilder";
import AccountSwitcher from "./AccountSwitcher";
import { useCircleConnections } from "@/hooks/useCircle";
import { useShareAboutToFriend } from "@/hooks/useMessaging";
import { toast } from "sonner";

const ProfileView = () => {
  const { user, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { data: streak } = useStreak();
  const { data: counts } = useEntryCounts();
  const { data: media } = useMediaEntries();
  const { data: favorites } = useFavoriteEntries();
  const { data: circle } = useCircleConnections();
  const shareAbout = useShareAboutToFriend();
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [profileAnswers, setProfileAnswers] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [showBuilder, setShowBuilder] = useState(false);
  const [showShare, setShowShare] = useState(false);

  const totalEntries = counts ? Object.values(counts).reduce((a, b) => a + b, 0) : 0;
  const completion = calcProfileCompletion(profileAnswers);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("profiles")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data) {
          setDisplayName(data.display_name || "");
          setBio(data.bio || "");
          setProfileAnswers((data.profile_answers as Record<string, string>) || {});
        }
      });
  }, [user, showBuilder]);

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update({ display_name: displayName, bio })
      .eq("user_id", user.id);
    setSaving(false);
    if (error) toast.error("Could not save");
    else toast.success("Profile updated ✨");
  };

  if (showBuilder) {
    return (
      <div className="space-y-4">
        <button
          onClick={() => setShowBuilder(false)}
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          ← Back
        </button>
        <ProfileBuilder />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in-up pb-4">
      <div className="text-center space-y-4">
        <div className="relative inline-block">
          <div className="w-24 h-24 rounded-full gradient-sunset shadow-glow flex items-center justify-center text-4xl">
            {displayName ? displayName[0].toUpperCase() : "✨"}
          </div>
        </div>
        <div>
          <input
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Your name"
            className="font-display text-2xl font-bold text-foreground text-center bg-transparent outline-none w-full"
          />
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Write a little about yourself..."
            className="text-sm text-muted-foreground text-center bg-transparent outline-none w-full resize-none mt-1"
            rows={2}
          />
          <button
            onClick={handleSave}
            disabled={saving}
            className="mt-2 flex items-center gap-2 mx-auto px-4 py-1.5 rounded-full text-xs font-medium
              gradient-sunset text-primary-foreground shadow-soft hover:shadow-glow transition-all
              disabled:opacity-50"
          >
            <Save className="w-3 h-3" />
            {saving ? "Saving..." : "Save Profile"}
          </button>
          <button
            onClick={() => setShowShare(true)}
            className="mt-2 flex items-center gap-2 mx-auto px-4 py-1.5 rounded-full text-xs font-medium glass border border-border/50 text-foreground hover:shadow-soft transition-all"
          >
            <Share2 className="w-3 h-3" />
            Share About
          </button>
        </div>
      </div>

      {/* Profile completion banner */}
      <button
        onClick={() => setShowBuilder(true)}
        className="w-full glass border border-border/50 rounded-2xl p-4 flex items-center gap-3 hover:shadow-soft transition-all text-left"
      >
        <div className="w-10 h-10 rounded-full gradient-warm flex items-center justify-center shrink-0">
          <Sparkles className="w-5 h-5 text-foreground" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-display font-semibold text-foreground">About You</p>
          <p className="text-xs text-muted-foreground">
            {completion === 0
              ? "Tell Soulspace about you ✨"
              : completion === 100
              ? "Your profile is complete!"
              : `${completion}% complete — keep going`}
          </p>
          <div className="mt-1 h-1.5 rounded-full bg-muted overflow-hidden">
            <div className="h-full gradient-sunset transition-all" style={{ width: `${completion}%` }} />
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
      </button>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-2">
        {[
          { icon: Flame, label: "Streak", value: `${streak || 0}🔥`, color: "bg-warm-glow" },
          { icon: BookOpen, label: "Entries", value: totalEntries, color: "bg-lavender" },
          { icon: Image, label: "Media", value: media?.length || 0, color: "bg-sky" },
          { icon: Heart, label: "Favorites", value: favorites?.length || 0, color: "bg-blush" },
        ].map((stat) => (
          <div key={stat.label} className={`${stat.color} rounded-2xl p-4 text-center`}>
            <p className="font-display text-xl font-bold text-foreground">{stat.value}</p>
            <p className="text-[10px] text-muted-foreground mt-1">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Mood Breakdown - Top moods */}
      <div className="glass border border-border/50 rounded-2xl p-5 shadow-soft">
        <h3 className="font-display font-semibold text-foreground mb-3">Your Spaces</h3>
        <div className="space-y-2">
          {Object.entries(counts || {})
            .sort(([, a], [, b]) => b - a)
            .slice(0, 5)
            .map(([type, count]) => (
              <div key={type} className="flex items-center gap-3">
                <span className="text-sm capitalize text-foreground w-20">{type}</span>
                <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full rounded-full gradient-sunset transition-all duration-500"
                    style={{ width: `${Math.min((count / totalEntries) * 100, 100)}%` }}
                  />
                </div>
                <span className="text-xs text-muted-foreground w-8 text-right">{count}</span>
              </div>
            ))}
        </div>
      </div>

      {/* Theme toggle */}
      <button
        onClick={toggleTheme}
        className="w-full flex items-center justify-between p-4 rounded-2xl glass border border-border/50 
          hover:shadow-soft transition-all"
      >
        <div className="flex items-center gap-3">
          {theme === "dark" ? (
            <Moon className="w-4 h-4 text-foreground" />
          ) : (
            <Sun className="w-4 h-4 text-foreground" />
          )}
          <div className="text-left">
            <p className="text-sm font-medium text-foreground">Theme</p>
            <p className="text-xs text-muted-foreground capitalize">{theme} mode</p>
          </div>
        </div>
        <div className={`w-11 h-6 rounded-full p-0.5 transition-colors ${theme === "dark" ? "bg-primary" : "bg-muted"}`}>
          <div className={`w-5 h-5 rounded-full bg-background shadow-sm transition-transform ${theme === "dark" ? "translate-x-5" : "translate-x-0"}`} />
        </div>
      </button>

      <AccountSwitcher />

      {showShare && (
        <div className="fixed inset-0 z-50 bg-background/90 backdrop-blur-xl p-5 overflow-y-auto">
          <div className="max-w-md mx-auto glass border border-border/50 rounded-2xl p-4 space-y-3 shadow-glow">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-display font-semibold text-foreground">Share your About</p>
                <p className="text-xs text-muted-foreground">Choose one friend from your circle</p>
              </div>
              <button onClick={() => setShowShare(false)} className="p-1.5 rounded-full hover:bg-muted/60">
                <X className="w-4 h-4 text-muted-foreground" />
              </button>
            </div>
            {circle?.mutual.length ? circle.mutual.map((friend) => (
              <button
                key={friend.user_id}
                onClick={async () => {
                  await shareAbout.mutateAsync(friend.user_id);
                  toast.success(`Shared with ${friend.display_name} 💌`);
                  setShowShare(false);
                }}
                disabled={shareAbout.isPending}
                className="w-full flex items-center gap-3 p-3 rounded-xl bg-muted/40 hover:bg-muted text-left disabled:opacity-50"
              >
                <span className="w-9 h-9 rounded-full gradient-sunset text-primary-foreground flex items-center justify-center font-semibold">
                  {friend.display_name[0]?.toUpperCase()}
                </span>
                <span className="text-sm font-medium text-foreground">{friend.display_name}</span>
              </button>
            )) : (
              <p className="text-sm text-muted-foreground text-center py-6">Add mutual friends in Circle first.</p>
            )}
          </div>
        </div>
      )}

      <button
        onClick={signOut}
        className="w-full flex items-center justify-center gap-2 py-3 rounded-xl 
          border border-border/50 text-muted-foreground hover:text-destructive 
          hover:border-destructive/30 transition-all"
      >
        <LogOut className="w-4 h-4" />
        <span className="text-sm font-medium">Sign Out</span>
      </button>
    </div>
  );
};

export default ProfileView;

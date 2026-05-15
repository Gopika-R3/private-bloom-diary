import { useState } from "react";
import { BookOpen, Search, Heart, User, Users, Trophy, Image as ImageIcon, X, Mail } from "lucide-react";
import heroBg from "@/assets/hero-bg.jpg";
import Greeting from "@/components/Greeting";
import BottomNav from "@/components/BottomNav";
import JournalView from "@/components/JournalView";
import GalleryView from "@/components/GalleryView";
import SelfCareView from "@/components/SelfCareView";
import ProfileView from "@/components/ProfileView";
import SearchView from "@/components/SearchView";
import CircleView from "@/components/CircleView";
import RewardsView from "@/components/RewardsView";
import DailyQuote from "@/components/DailyQuote";
import GoalsView from "@/components/GoalsView";
import MessagesView from "@/components/MessagesView";
import JournalComposer from "@/components/JournalComposer";
import DailyQuests from "@/components/DailyQuests";
import { useOnThisDay } from "@/hooks/useEntries";
import { usePresenceHeartbeat } from "@/hooks/usePresence";
import { useCircleMessageNotifier } from "@/hooks/useMessaging";
import StoriesBar from "@/components/StoriesBar";
import MoodPlaylistWidget from "@/components/MoodPlaylistWidget";
import LettersView from "@/components/LettersView";

const Index = () => {
  const [activeTab, setActiveTab] = useState("home");
  const [showSearch, setShowSearch] = useState(false);
  const [composer, setComposer] = useState<null | "journal" | "letter">(null);
  const [moreView, setMoreView] = useState<null | "circle" | "rewards" | "gallery" | "self-care" | "profile" | "letters">(null);
  const { data: onThisDay } = useOnThisDay();
  usePresenceHeartbeat();
  useCircleMessageNotifier({ activeConversationId: activeTab === "messages" ? "any" : null });

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    window.scrollTo(0, 0);
  };

  return (
    <div className="min-h-screen bg-background relative">
      <div
        className="fixed inset-0 opacity-30 pointer-events-none"
        style={{
          backgroundImage: `url(${heroBg})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />

      <div className="relative z-10 max-w-lg mx-auto px-5 pt-8 pb-28">
        <div key={activeTab} className="animate-tab-in">
        {activeTab === "home" && (
          <>
            <div className="flex items-start justify-between">
              <Greeting />
              <button
                onClick={() => setShowSearch(true)}
                className="p-2 rounded-xl glass border border-border/50 hover:shadow-soft transition-all mt-1"
                title="Search"
              >
                <Search className="w-4 h-4 text-muted-foreground" />
              </button>
            </div>

            {/* Stories — friends' 24h moments */}
            <div className="mt-5">
              <StoriesBar />
            </div>

            <div className="mt-5">
              <DailyQuote />
            </div>

            <div className="mt-5">
              <MoodPlaylistWidget />
            </div>

            <div className="mt-5">
              <DailyQuests />
            </div>

            {onThisDay && onThisDay.length > 0 && (
              <div
                className="mt-5 gradient-warm rounded-2xl p-5 shadow-soft animate-fade-in-up"
                style={{ animationDelay: "150ms" }}
              >
                <p className="text-xs font-medium text-muted-foreground mb-2">📅 On This Day</p>
                <p className="text-sm text-foreground line-clamp-2 italic">"{onThisDay[0].content}"</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {new Date(onThisDay[0].created_at).getFullYear()}
                </p>
              </div>
            )}

            {/* Spaces — Journal · Posts · Memory Capsules */}
            <div className="mt-7 space-y-3">
              <h2 className="font-display text-xl font-semibold text-foreground">Your Spaces</h2>
              <div className="grid grid-cols-3 gap-3">
                <button
                  onClick={() => setComposer("journal")}
                  className="aspect-square rounded-2xl bg-blush p-4 flex flex-col items-start justify-between shadow-soft hover:scale-[1.03] active:scale-95 transition-all"
                >
                  <BookOpen className="w-5 h-5 text-foreground" />
                  <div>
                    <p className="font-display font-semibold text-foreground text-sm">Journal</p>
                    <p className="text-[10px] text-muted-foreground">Creative writing</p>
                  </div>
                </button>
                <button
                  onClick={() => setMoreView("gallery")}
                  className="aspect-square rounded-2xl bg-sage p-4 flex flex-col items-start justify-between shadow-soft hover:scale-[1.03] active:scale-95 transition-all"
                >
                  <ImageIcon className="w-5 h-5 text-foreground" />
                  <div>
                    <p className="font-display font-semibold text-foreground text-sm">Posts</p>
                    <p className="text-[10px] text-muted-foreground">Photo gallery</p>
                  </div>
                </button>
                <button
                  onClick={() => setMoreView("letters")}
                  className="aspect-square rounded-2xl bg-lavender p-4 flex flex-col items-start justify-between shadow-soft hover:scale-[1.03] active:scale-95 transition-all"
                >
                  <Mail className="w-5 h-5 text-foreground" />
                  <div>
                    <p className="font-display font-semibold text-foreground text-sm">Letters</p>
                    <p className="text-[10px] text-muted-foreground">Folders & saved</p>
                  </div>
                </button>
              </div>
            </div>

            {/* Quick links */}
            <div className="mt-6 grid grid-cols-3 gap-2">
              <button
                onClick={() => setMoreView("circle")}
                className="glass border border-border/50 rounded-2xl p-3 flex flex-col items-center gap-1 hover:shadow-soft transition-all"
              >
                <Users className="w-4 h-4 text-foreground" />
                <span className="text-[11px] font-medium text-foreground">Circle</span>
              </button>
              <button
                onClick={() => setMoreView("rewards")}
                className="glass border border-border/50 rounded-2xl p-3 flex flex-col items-center gap-1 hover:shadow-soft transition-all"
              >
                <Trophy className="w-4 h-4 text-foreground" />
                <span className="text-[11px] font-medium text-foreground">Rewards</span>
              </button>
              <button
                onClick={() => setMoreView("self-care")}
                className="glass border border-border/50 rounded-2xl p-3 flex flex-col items-center gap-1 hover:shadow-soft transition-all"
              >
                <Heart className="w-4 h-4 text-foreground" />
                <span className="text-[11px] font-medium text-foreground">Self Care</span>
              </button>
              <button
                onClick={() => setMoreView("profile")}
                className="glass border border-border/50 rounded-2xl p-3 flex flex-col items-center gap-1 hover:shadow-soft transition-all col-span-3"
              >
                <User className="w-4 h-4 text-foreground" />
                <span className="text-[11px] font-medium text-foreground">You</span>
              </button>
            </div>
          </>
        )}

        {activeTab === "journal" && <JournalView />}
        {activeTab === "goals" && <GoalsView />}
        {activeTab === "messages" && <MessagesView />}
        </div>
      </div>

      <BottomNav activeTab={activeTab} onTabChange={handleTabChange} onAdd={() => setComposer("journal")} />

      <JournalComposer
        isOpen={composer !== null}
        onClose={() => setComposer(null)}
        variant={composer === "letter" ? "letter" : "journal"}
      />

      {showSearch && <SearchView onClose={() => setShowSearch(false)} />}

      {moreView === "letters" && <LettersView onClose={() => setMoreView(null)} />}

      {moreView && moreView !== "letters" && (
        <div className="fixed inset-0 z-40 bg-background overflow-y-auto">
          <div className="max-w-lg mx-auto px-5 pt-6 pb-28">
            <button
              onClick={() => setMoreView(null)}
              className="mb-4 flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
            >
              <X className="w-4 h-4" /> Close
            </button>
            {moreView === "circle" && <CircleView />}
            {moreView === "rewards" && <RewardsView />}
            {moreView === "gallery" && <GalleryView />}
            {moreView === "self-care" && <SelfCareView />}
            {moreView === "profile" && <ProfileView />}
          </div>
        </div>
      )}
    </div>
  );
};

export default Index;

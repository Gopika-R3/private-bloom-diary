import { useState } from "react";
import { BookOpen, Lightbulb, Palette, Quote, Sun, CloudRain, Feather, Search, Heart, User, Sparkles, Users, Trophy, Image as ImageIcon, X } from "lucide-react";
import heroBg from "@/assets/hero-bg.jpg";
import Greeting from "@/components/Greeting";
import SpaceCard from "@/components/SpaceCard";
import QuickEntry from "@/components/QuickEntry";
import BottomNav from "@/components/BottomNav";
import JournalView from "@/components/JournalView";
import GalleryView from "@/components/GalleryView";
import SelfCareView from "@/components/SelfCareView";
import ProfileView from "@/components/ProfileView";
import SearchView from "@/components/SearchView";
import CircleView from "@/components/CircleView";
import RewardsView from "@/components/RewardsView";
import DailyQuote from "@/components/DailyQuote";
import StoryRing from "@/components/StoryRing";
import StoryCreator from "@/components/StoryCreator";
import StoryViewer from "@/components/StoryViewer";
import SoulChatView from "@/components/SoulChatView";
import GoalsView from "@/components/GoalsView";
import MessagesView from "@/components/MessagesView";
import { useEntryCounts, useOnThisDay } from "@/hooks/useEntries";

const spaces = [
  { id: "stories", icon: <Sparkles className="w-5 h-5 text-foreground" />, title: "Stories", subtitle: "24h moments", color: "bg-blush" },
  { id: "thoughts", icon: <Lightbulb className="w-5 h-5 text-foreground" />, title: "Thoughts", subtitle: "Mind whispers", color: "bg-lavender" },
  { id: "mood", icon: <Palette className="w-5 h-5 text-foreground" />, title: "Mood", subtitle: "Color your feelings", color: "bg-warm-glow" },
  { id: "quotes", icon: <Quote className="w-5 h-5 text-foreground" />, title: "Quotes", subtitle: "Words that heal", color: "bg-sage" },
  { id: "highlights", icon: <Sun className="w-5 h-5 text-foreground" />, title: "Highlights", subtitle: "Best moments", color: "bg-warm-glow" },
  { id: "lows", icon: <CloudRain className="w-5 h-5 text-foreground" />, title: "Lows", subtitle: "It's okay to feel", color: "bg-muted" },
  { id: "posts", icon: <Feather className="w-5 h-5 text-foreground" />, title: "Posts", subtitle: "Share beautifully", color: "bg-blush" },
  { id: "journal", icon: <BookOpen className="w-5 h-5 text-foreground" />, title: "Journal", subtitle: "Your timeline", color: "bg-sky", isView: true },
];

const Index = () => {
  const [activeTab, setActiveTab] = useState("home");
  const [entryType, setEntryType] = useState<string | null>(null);
  const [showSearch, setShowSearch] = useState(false);
  const [showStoryCreator, setShowStoryCreator] = useState(false);
  const [viewingStoryUserId, setViewingStoryUserId] = useState<string | null>(null);
  const [showJournal, setShowJournal] = useState(false);
  const [moreView, setMoreView] = useState<null | "circle" | "rewards" | "gallery" | "self-care" | "profile">(null);
  const { data: counts } = useEntryCounts();
  const { data: onThisDay } = useOnThisDay();

  const openSpace = (space: typeof spaces[number]) => {
    if (space.id === "stories") setShowStoryCreator(true);
    else if (space.isView) setShowJournal(true);
    else setEntryType(space.id);
  };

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
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />

      <div className="relative z-10 max-w-lg mx-auto px-5 pt-8 pb-28">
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

            {/* Daily quote (top) */}
            <div className="mt-5">
              <DailyQuote />
            </div>

            {/* Stories ring */}
            <div className="mt-5">
              <StoryRing
                onAdd={() => setShowStoryCreator(true)}
                onView={(uid) => setViewingStoryUserId(uid)}
              />
            </div>

            {/* On This Day */}
            {onThisDay && onThisDay.length > 0 && (
              <div className="mt-5 gradient-warm rounded-2xl p-5 shadow-soft animate-fade-in-up"
                style={{ animationDelay: '150ms' }}>
                <p className="text-xs font-medium text-muted-foreground mb-2">📅 On This Day</p>
                <p className="text-sm text-foreground line-clamp-2 italic">
                  "{onThisDay[0].content}"
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {new Date(onThisDay[0].created_at).getFullYear()}
                </p>
              </div>
            )}

            <div className="mt-5 glass border border-border/50 rounded-2xl p-5 shadow-soft animate-fade-in-up"
              style={{ animationDelay: '200ms' }}>
              <p className="text-sm text-muted-foreground mb-3">How are you feeling?</p>
              <div className="flex gap-3 justify-center">
                {["😊", "🥰", "😌", "😔", "😤", "🤔"].map((emoji) => (
                  <button
                    key={emoji}
                    onClick={() => setEntryType("mood")}
                    className="text-2xl hover:scale-125 active:scale-95 transition-transform duration-200"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-8 space-y-3">
              <h2 className="font-display text-xl font-semibold text-foreground animate-fade-in-up"
                style={{ animationDelay: '300ms' }}>
                Your Spaces
              </h2>
              <div className="grid grid-cols-2 gap-3">
                {spaces.map((space, i) => (
                  <SpaceCard
                    key={space.id}
                    icon={space.icon}
                    title={space.title}
                    subtitle={space.subtitle}
                    count={space.id === "stories" ? 0 : (counts?.[space.id] || 0)}
                    colorClass={space.color}
                    onClick={() => openSpace(space)}
                    delay={400 + i * 80}
                  />
                ))}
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
                onClick={() => setMoreView("gallery")}
                className="glass border border-border/50 rounded-2xl p-3 flex flex-col items-center gap-1 hover:shadow-soft transition-all"
              >
                <ImageIcon className="w-4 h-4 text-foreground" />
                <span className="text-[11px] font-medium text-foreground">Gallery</span>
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
                className="glass border border-border/50 rounded-2xl p-3 flex flex-col items-center gap-1 hover:shadow-soft transition-all col-span-2"
              >
                <User className="w-4 h-4 text-foreground" />
                <span className="text-[11px] font-medium text-foreground">You</span>
              </button>
            </div>
          </>
        )}

        {activeTab === "soul" && <SoulChatView />}
        {activeTab === "goals" && <GoalsView />}
        {activeTab === "messages" && <MessagesView />}
      </div>

      <BottomNav activeTab={activeTab} onTabChange={handleTabChange} onAdd={() => setEntryType("thoughts")} />
      <QuickEntry isOpen={!!entryType} onClose={() => setEntryType(null)} entryType={entryType || "thoughts"} />
      <StoryCreator isOpen={showStoryCreator} onClose={() => setShowStoryCreator(false)} />
      {viewingStoryUserId && (
        <StoryViewer startUserId={viewingStoryUserId} onClose={() => setViewingStoryUserId(null)} />
      )}
      {showSearch && <SearchView onClose={() => setShowSearch(false)} />}
      {showJournal && (
        <div className="fixed inset-0 z-40 bg-background overflow-y-auto">
          <div className="max-w-lg mx-auto px-5 pt-6 pb-10">
            <button
              onClick={() => setShowJournal(false)}
              className="mb-4 text-sm text-muted-foreground hover:text-foreground"
            >
              ← Back
            </button>
            <JournalView />
          </div>
        </div>
      )}
      {moreView && (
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

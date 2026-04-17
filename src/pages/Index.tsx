import { useState } from "react";
import { BookOpen, Lightbulb, Palette, Quote, Sun, CloudRain, Feather, Search, Heart, User, Sparkles } from "lucide-react";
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
  const { data: counts } = useEntryCounts();
  const { data: onThisDay } = useOnThisDay();

  const openSpace = (space: typeof spaces[number]) => {
    if (space.id === "stories") {
      setShowStoryCreator(true);
    } else if (space.isView) {
      setShowJournal(true);
    } else {
      setEntryType(space.id);
    }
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

            {/* On This Day */}
            {onThisDay && onThisDay.length > 0 && (
              <div className="mt-6 gradient-warm rounded-2xl p-5 shadow-soft animate-fade-in-up"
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

            <div className="mt-6 glass border border-border/50 rounded-2xl p-5 shadow-soft animate-fade-in-up"
              style={{ animationDelay: '200ms' }}>
              <p className="text-sm text-muted-foreground mb-3">How are you feeling?</p>
              <div className="flex gap-3 justify-center">
                {["😊", "🥰", "😌", "😔", "😤", "🤔"].map((emoji) => (
                  <button
                    key={emoji}
                    onClick={() => openEntry("mood")}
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
                    count={counts?.[space.id] || 0}
                    colorClass={space.color}
                    onClick={() => openEntry(space.id)}
                    delay={400 + i * 80}
                  />
                ))}
              </div>
            </div>

            <div className="mt-8 gradient-warm rounded-2xl p-6 shadow-soft animate-fade-in-up"
              style={{ animationDelay: '900ms' }}>
              <p className="text-xs font-medium text-muted-foreground mb-2">✨ Daily Inspiration</p>
              <p className="font-display text-lg font-semibold text-foreground italic">
                "In the garden of your mind, plant flowers of kindness and watch them bloom."
              </p>
            </div>
          </>
        )}

        {activeTab === "journal" && <JournalView />}
        {activeTab === "gallery" && <GalleryView />}
        {activeTab === "self-care" && <SelfCareView />}
        {activeTab === "profile" && <ProfileView />}
      </div>

      <BottomNav activeTab={activeTab} onTabChange={handleTabChange} onAdd={() => openEntry("thoughts")} />
      <QuickEntry isOpen={!!entryType} onClose={() => setEntryType(null)} entryType={entryType || "thoughts"} />
      {showSearch && <SearchView onClose={() => setShowSearch(false)} />}
    </div>
  );
};

export default Index;

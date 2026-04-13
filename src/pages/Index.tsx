import { useState } from "react";
import { BookOpen, Lightbulb, Palette, Quote, Moon, Sun, CloudRain, Feather } from "lucide-react";
import heroBg from "@/assets/hero-bg.jpg";
import Greeting from "@/components/Greeting";
import SpaceCard from "@/components/SpaceCard";
import QuickEntry from "@/components/QuickEntry";
import BottomNav from "@/components/BottomNav";
import JournalView from "@/components/JournalView";
import CircleView from "@/components/CircleView";
import SelfCareView from "@/components/SelfCareView";

const spaces = [
  { id: "stories", icon: <BookOpen className="w-5 h-5 text-foreground" />, title: "Stories", subtitle: "Your life chapters", count: 0, color: "bg-blush" },
  { id: "thoughts", icon: <Lightbulb className="w-5 h-5 text-foreground" />, title: "Thoughts", subtitle: "Mind whispers", count: 0, color: "bg-lavender" },
  { id: "mood", icon: <Palette className="w-5 h-5 text-foreground" />, title: "Mood", subtitle: "Color your feelings", count: 0, color: "bg-warm-glow" },
  { id: "quotes", icon: <Quote className="w-5 h-5 text-foreground" />, title: "Quotes", subtitle: "Words that heal", count: 0, color: "bg-sage" },
  { id: "dreams", icon: <Moon className="w-5 h-5 text-foreground" />, title: "Dreams", subtitle: "Night visions", count: 0, color: "bg-sky" },
  { id: "highlights", icon: <Sun className="w-5 h-5 text-foreground" />, title: "Highlights", subtitle: "Best moments", count: 0, color: "bg-warm-glow" },
  { id: "lows", icon: <CloudRain className="w-5 h-5 text-foreground" />, title: "Lows", subtitle: "It's okay to feel", count: 0, color: "bg-muted" },
  { id: "posts", icon: <Feather className="w-5 h-5 text-foreground" />, title: "Posts", subtitle: "Share beautifully", count: 0, color: "bg-blush" },
];

const Index = () => {
  const [activeTab, setActiveTab] = useState("home");
  const [entryType, setEntryType] = useState<string | null>(null);

  const openEntry = (type: string) => setEntryType(type);

  return (
    <div className="min-h-screen bg-background relative">
      {/* Subtle background */}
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
            <Greeting />

            {/* Quick mood */}
            <div className="mt-8 glass border border-border/50 rounded-2xl p-5 shadow-soft animate-fade-in-up"
              style={{ animationDelay: '200ms' }}>
              <p className="text-sm text-muted-foreground mb-3">Quick mood check</p>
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

            {/* Spaces grid */}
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
                    count={space.count}
                    colorClass={space.color}
                    onClick={() => openEntry(space.id)}
                    delay={400 + i * 80}
                  />
                ))}
              </div>
            </div>

            {/* Daily inspiration */}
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
        {activeTab === "circle" && <CircleView />}
        {activeTab === "self-care" && <SelfCareView />}
      </div>

      <BottomNav activeTab={activeTab} onTabChange={setActiveTab} onAdd={() => openEntry("thoughts")} />
      <QuickEntry isOpen={!!entryType} onClose={() => setEntryType(null)} entryType={entryType || "thoughts"} />
    </div>
  );
};

export default Index;

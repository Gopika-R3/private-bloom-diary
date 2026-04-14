import { useState } from "react";
import { BookOpen, Calendar, Trash2, Star, Image as ImageIcon, Sparkles, Lock } from "lucide-react";
import { useEntries, useDeleteEntry, useToggleFavorite } from "@/hooks/useEntries";
import { formatDistanceToNow } from "date-fns";
import type { Database } from "@/integrations/supabase/types";

type EntryType = Database["public"]["Enums"]["entry_type"];

const typeConfig: Record<string, { emoji: string; color: string }> = {
  stories: { emoji: "📖", color: "bg-blush" },
  thoughts: { emoji: "💭", color: "bg-lavender" },
  mood: { emoji: "🌈", color: "bg-warm-glow" },
  quotes: { emoji: "✨", color: "bg-sage" },
  dreams: { emoji: "🌙", color: "bg-sky" },
  highlights: { emoji: "☀️", color: "bg-warm-glow" },
  lows: { emoji: "🌧️", color: "bg-muted" },
  posts: { emoji: "🦋", color: "bg-blush" },
};

const filters = [
  { key: "all", label: "All" },
  { key: "stories", label: "📖" },
  { key: "thoughts", label: "💭" },
  { key: "mood", label: "🌈" },
  { key: "quotes", label: "✨" },
  { key: "dreams", label: "🌙" },
  { key: "highlights", label: "☀️" },
  { key: "lows", label: "🌧️" },
  { key: "posts", label: "🦋" },
];

const JournalView = () => {
  const [activeFilter, setActiveFilter] = useState<string>("all");
  const { data: entries, isLoading } = useEntries(
    activeFilter === "all" ? undefined : (activeFilter as EntryType)
  );
  const deleteEntry = useDeleteEntry();
  const toggleFavorite = useToggleFavorite();

  return (
    <div className="space-y-5 animate-fade-in-up">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h2 className="font-display text-2xl font-bold text-foreground">Journal</h2>
          <p className="text-muted-foreground text-sm">Your beautiful timeline</p>
        </div>
      </div>

      {/* Category Filters */}
      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
        {filters.map((f) => (
          <button
            key={f.key}
            onClick={() => setActiveFilter(f.key)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all
              ${activeFilter === f.key
                ? "gradient-sunset text-primary-foreground shadow-soft"
                : "glass border border-border/50 text-muted-foreground hover:text-foreground"
              }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="glass border border-border/50 rounded-2xl p-5 animate-pulse">
              <div className="flex gap-4">
                <div className="w-10 h-10 rounded-xl bg-muted" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-muted rounded w-3/4" />
                  <div className="h-3 bg-muted rounded w-1/4" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : entries && entries.length > 0 ? (
        <div className="space-y-3">
          {entries.map((entry, i) => {
            const config = typeConfig[entry.entry_type] || typeConfig.thoughts;
            return (
              <div
                key={entry.id}
                className="glass border border-border/50 rounded-2xl overflow-hidden shadow-soft 
                  hover:shadow-glow transition-all duration-300 group animate-fade-in-up"
                style={{ animationDelay: `${i * 60}ms` }}
              >
                {/* Media thumbnail */}
                {entry.media_url && (
                  <div className="relative">
                    {entry.media_type === "video" ? (
                      <video src={entry.media_url} className="w-full h-40 object-cover" />
                    ) : (
                      <img src={entry.media_url} alt="" className="w-full h-40 object-cover" />
                    )}
                    {entry.media_type === "video" && (
                      <div className="absolute inset-0 flex items-center justify-center bg-foreground/10">
                        <div className="w-10 h-10 rounded-full bg-background/80 flex items-center justify-center">
                          ▶
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="p-5">
                  <div className="flex items-start gap-4">
                    <div className={`${config.color} w-10 h-10 rounded-xl flex items-center justify-center shrink-0`}>
                      <span className="text-lg">{config.emoji}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      {entry.title && (
                        <h3 className="font-display font-semibold text-foreground mb-1">{entry.title}</h3>
                      )}
                      <p className="text-sm text-foreground leading-relaxed">{entry.content}</p>
                      <div className="flex items-center gap-2 mt-2 flex-wrap">
                        <span className="text-xs text-muted-foreground">
                          {formatDistanceToNow(new Date(entry.created_at), { addSuffix: true })}
                        </span>
                        {entry.mood && (
                          <span className="text-xs px-2 py-0.5 rounded-full bg-blush text-foreground">
                            {entry.mood}
                          </span>
                        )}
                        {entry.is_shared && (
                          <span className="text-xs px-2 py-0.5 rounded-full bg-sage text-secondary-foreground">
                            shared
                          </span>
                        )}
                      </div>

                      {/* AI Response */}
                      {entry.ai_response && (
                        <div className="mt-3 gradient-warm rounded-xl p-3 flex items-start gap-2">
                          <Sparkles className="w-3.5 h-3.5 text-primary mt-0.5 shrink-0" />
                          <p className="text-xs text-foreground italic leading-relaxed">{entry.ai_response}</p>
                        </div>
                      )}

                      {/* Capsule indicator */}
                      {entry.unlock_at && new Date(entry.unlock_at) > new Date() && (
                        <div className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Lock className="w-3 h-3" />
                          <span>Opens {formatDistanceToNow(new Date(entry.unlock_at), { addSuffix: true })}</span>
                        </div>
                      )}
                    </div>
                    <div className="flex flex-col gap-1 shrink-0">
                      <button
                        onClick={() => toggleFavorite.mutate({ id: entry.id, isFavorite: !entry.is_favorite })}
                        className="p-1.5 rounded-lg hover:bg-muted/50 transition-all"
                      >
                        <Star className={`w-3.5 h-3.5 ${entry.is_favorite ? "text-golden fill-golden" : "text-muted-foreground"}`} />
                      </button>
                      <button
                        onClick={() => deleteEntry.mutate(entry.id)}
                        className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg 
                          hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-all"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-12">
          <BookOpen className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
          <p className="text-muted-foreground font-display text-lg">Your journal is waiting</p>
          <p className="text-sm text-muted-foreground mt-1">Tap + to write your first entry ✨</p>
        </div>
      )}
    </div>
  );
};

export default JournalView;

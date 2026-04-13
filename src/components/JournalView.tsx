import { BookOpen, Calendar, Filter, Trash2 } from "lucide-react";
import { useEntries, useDeleteEntry } from "@/hooks/useEntries";
import { formatDistanceToNow } from "date-fns";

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

const JournalView = () => {
  const { data: entries, isLoading } = useEntries();
  const deleteEntry = useDeleteEntry();

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h2 className="font-display text-2xl font-bold text-foreground">Journal</h2>
          <p className="text-muted-foreground text-sm">Your beautiful timeline</p>
        </div>
        <div className="flex gap-2">
          <button className="p-2 rounded-xl glass border border-border/50 hover:shadow-soft transition-all">
            <Calendar className="w-4 h-4 text-muted-foreground" />
          </button>
          <button className="p-2 rounded-xl glass border border-border/50 hover:shadow-soft transition-all">
            <Filter className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>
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
                className="glass border border-border/50 rounded-2xl p-5 shadow-soft 
                  hover:shadow-glow transition-all duration-300 group animate-fade-in-up"
                style={{ animationDelay: `${i * 80}ms` }}
              >
                <div className="flex items-start gap-4">
                  <div className={`${config.color} w-10 h-10 rounded-xl flex items-center justify-center shrink-0`}>
                    <span className="text-lg">{config.emoji}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-foreground leading-relaxed">{entry.content}</p>
                    <div className="flex items-center gap-2 mt-2">
                      <span className="text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(entry.created_at), { addSuffix: true })}
                      </span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground capitalize">
                        {entry.entry_type}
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
                  </div>
                  <button
                    onClick={() => deleteEntry.mutate(entry.id)}
                    className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg 
                      hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-all"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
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
